import asyncio
import os
import json
import time
import httpx
from typing import Dict, Any, List, Optional
from datetime import datetime

class MetaAPI:
    """Sovereign Meta API V10 - Real Integration"""
    
    def __init__(self):
        self.app_id = os.getenv('META_APP_ID')
        self.app_secret = os.getenv('META_APP_SECRET')
        # Actualizado a Marzo 2026: Graph API v25.0 es la recomendada.
        self.base_url = "https://graph.facebook.com/v25.0"
        self.redirect_uri = os.getenv('META_REDIRECT_URI', 'http://localhost:3000/api/integrations/meta/callback')
        # V10 SHIELD: Anti-Ban config (Centralized)
        from ..config_manager import config
        self.is_paused = False
        self.resume_after: float = 0.0
        self.usage_threshold = config.meta_usage_threshold
        self.naming_config_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".data", "agency_config.json")
        
    async def _check_rate_limits(self, headers: httpx.Headers):
        """Interprets Meta response headers to protect the account."""
        usage_raw = headers.get("x-app-usage") or headers.get("x-business-use-case-usage")
        if not usage_raw: return

        try:
            usage_data = json.loads(usage_raw)
            # Simplificamos: buscamos el valor máximo de uso reportado
            usage_vals = []
            if isinstance(usage_data, dict):
                usage_vals = [v for v in usage_data.values() if isinstance(v, (int, float))]
            
            usage_pct = max(usage_vals) / 100.0 if usage_vals else 0
            
            if usage_pct >= self.usage_threshold:
                print(f"[META SHIELD] Emergency Pause: Usage at {usage_pct*100}%.")
                self.is_paused = True
                retry_after = int(headers.get("retry-after", 600))
                self.resume_after = time.time() + retry_after
        except: pass

    async def _wait_if_paused(self):
        if self.is_paused:
            wait = self.resume_after - time.time()
            if wait > 0:
                print(f"[META SHIELD] Sleeping for {int(wait)}s...")
                await asyncio.sleep(wait)
            self.is_paused = False
        
    def get_oauth_url(self, state: str = "random_state") -> str:
        """Generates the URL for the user to authorize the app via Meta."""
        scopes = [
            'instagram_basic',
            'instagram_content_publish',
            'pages_show_list',
            'pages_read_engagement',
            'instagram_manage_insights',
        ]
        params = {
            'client_id': self.app_id,
            'redirect_uri': self.redirect_uri,
            'scope': ','.join(scopes),
            'state': state,
            'response_type': 'code'
        }
        query = '&'.join([f"{k}={v}" for k, v in params.items()])
        return f"https://www.facebook.com/v25.0/dialog/oauth?{query}"
    
    async def exchange_code_for_token(self, code: str) -> Dict[str, Any]:
        """Exchanges authorization code for an access token."""
        await self._wait_if_paused()
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/oauth/access_token",
                    params={
                        'client_id': self.app_id,
                        'client_secret': self.app_secret,
                        'redirect_uri': self.redirect_uri,
                        'code': code
                    }
                )
                response.raise_for_status()
                await self._check_rate_limits(response.headers)
                return response.json()
        except Exception as e:
            print(f"[META API ERROR] OAuth exchange failed: {e}")
            return {"error": str(e)}
    
    async def publish_to_instagram(self, account_id: str, access_token: str, image_url: str, caption: str) -> Dict[str, Any]:
        """Publishes a post to Instagram (Annex F). Supports simulation mode."""
        if access_token.startswith("0000v"):
            print(f"[SIMULATOR] Mocking Instagram post for {account_id}")
            return {"id": "mock_post_123456789", "status": "simulated"}

        await self._wait_if_paused()
        try:
            async with httpx.AsyncClient() as client:
                # 1. Create Media Container
                container_resp = await client.post(
                    f"{self.base_url}/{account_id}/media",
                    params={
                        'image_url': image_url,
                        'caption': caption,
                        'access_token': access_token
                    }
                )
                container_resp.raise_for_status()
                await self._check_rate_limits(container_resp.headers)
                creation_id = container_resp.json()['id']
                
                # 2. Publish Container
                publish_resp = await client.post(
                    f"{self.base_url}/{account_id}/media_publish",
                    params={
                        'creation_id': creation_id,
                        'access_token': access_token
                    }
                )
                publish_resp.raise_for_status()
                await self._check_rate_limits(publish_resp.headers)
                return publish_resp.json()
        except Exception as e:
            print(f"[META API ERROR] Instagram publishing failed: {e}")
            return {"error": str(e)}

    async def sync_ad_account(self, account_id: str, access_token: str) -> Dict[str, Any]:
        """
        Descarga la estructura completa de una cuenta de anuncios (Campañas > AdSets > Ads).
        account_id debe tener el formato 'act_XXXXXXXX'
        """
        if access_token.startswith("DEMO") or access_token.startswith("0000v"):
            from ..simulator_engine import simulator
            return simulator.simulate_meta_account_sync(account_id)

        await self._wait_if_paused()
        async with httpx.AsyncClient() as client:
            try:
                # Query Campaigns, Adsets and Ads in a single nested call or sequential calls
                # Para robustez en 2026, usamos expansión de campos (field expansion)
                fields = "id,name,objective,status,daily_budget,lifetime_spend,adsets{id,name,status,billing_event,bid_amount,ads{id,name,status,creative{id,image_url,body,title}}}"
                response = await client.get(
                    f"{self.base_url}/{account_id}/campaigns",
                    params={
                        'fields': fields,
                        'access_token': access_token,
                        'limit': 50
                    }
                )
                
                if response.status_code != 200:
                    error_data = response.json().get('error', {})
                    return {"error": error_data.get('message', 'Unknown Meta Error'), "code": error_data.get('code')}
                
                await self._check_rate_limits(response.headers)
                return {"campaigns": response.json().get('data', []), "synced_at": datetime.now().isoformat()}
            except Exception as e:
                print(f"[META API ERROR] Sync failed: {e}")
                return {"error": str(e)}

    async def update_status(self, object_id: str, access_token: str, status: str) -> Dict[str, Any]:
        """
        Cambia el estado de cualquier objeto de Meta (Campaign, AdSet, Ad).
        status: ACTIVE, PAUSED
        """
        if access_token.startswith("DEMO") or access_token.startswith("0000v"):
            print(f"[SIMULATOR] Object {object_id} updated to {status}")
            return {"success": True, "id": object_id, "status": status}

        await self._wait_if_paused()
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(
                    f"{self.base_url}/{object_id}",
                    params={
                        'status': status,
                        'access_token': access_token
                    }
                )
                response.raise_for_status()
                await self._check_rate_limits(response.headers)
                return response.json()
            except Exception as e:
                print(f"[META API ERROR] Update failed for {object_id}: {e}")
                return {"error": str(e)}

    async def _apply_naming_template(self, base_name: str, client_name: str = "Client") -> str:
        """Applies agency naming conventions from config."""
        template = "[{{DATE}}] {{CLIENT}} | {{NAME}} | V10"
        if os.path.exists(self.naming_config_path):
            try:
                with open(self.naming_config_path, "r", encoding="utf-8") as f:
                    config = json.load(f)
                    template = config.get("naming_template", template)
            except: pass
            
        now = datetime.now().strftime("%Y-%m-%d")
        name = template.replace("{{DATE}}", now)\
                       .replace("{{CLIENT}}", client_name)\
                       .replace("{{NAME}}", base_name)\
                       .replace("{{VERSION}}", "V10Pro")
        return name

    async def create_campaign(self, account_id: str, access_token: str, name: str, objective: str = "OUTCOMES") -> Dict[str, Any]:
        """Creates a campaign with automatic naming convention."""
        await self._wait_if_paused()
        final_name = await self._apply_naming_template(name)
        
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(
                    f"{self.base_url}/{account_id}/campaigns",
                    params={
                        'name': final_name,
                        'objective': objective,
                        'status': 'PAUSED',
                        'access_token': access_token
                    }
                )
                response.raise_for_status()
                await self._check_rate_limits(response.headers)
                return response.json()
            except Exception as e:
                return {"error": str(e)}

    async def create_ad_set(self, campaign_id: str, access_token: str, name: str, billing_event: str = "IMPRESSIONS", optimization_goal: str = "REACH") -> Dict[str, Any]:
        """Creates an AdSet with automatic naming convention."""
        await self._wait_if_paused()
        final_name = await self._apply_naming_template(name)
        
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(
                    f"{self.base_url}/{campaign_id}/adsets",
                    params={
                        'name': final_name,
                        'billing_event': billing_event,
                        'optimization_goal': optimization_goal,
                        'status': 'PAUSED',
                        'access_token': access_token
                    }
                )
                response.raise_for_status()
                await self._check_rate_limits(response.headers)
                return response.json()
            except Exception as e:
                return {"error": str(e)}

    async def create_ad(self, adset_id: str, access_token: str, name: str, creative_id: str) -> Dict[str, Any]:
        """Creates an Ad with automatic naming convention."""
        await self._wait_if_paused()
        final_name = await self._apply_naming_template(name)
        
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(
                    f"{self.base_url}/{adset_id}/ads",
                    params={
                        'name': final_name,
                        'creative': json.dumps({'creative_id': creative_id}),
                        'status': 'PAUSED',
                        'access_token': access_token
                    }
                )
                response.raise_for_status()
                await self._check_rate_limits(response.headers)
                return response.json()
            except Exception as e:
                return {"error": str(e)}

    async def update_campaign_budget(
        self,
        campaign_id: str,
        access_token: str,
        daily_budget: Optional[float] = None,
        lifetime_budget: Optional[float] = None,
    ) -> Dict[str, Any]:
        """
        Updates a campaign's budget via Meta Graph API v25.0 PATCH.
        Meta stores budgets in cents (USD × 100).
        Demo tokens return simulated success without a real call.
        """
        if not campaign_id or access_token.startswith("DEMO"):
            return {"success": True, "simulated": True, "campaign_id": campaign_id}

        await self._wait_if_paused()
        params: Dict[str, Any] = {"access_token": access_token}
        if daily_budget is not None:
            params["daily_budget"] = int(daily_budget * 100)  # dollars → cents
        if lifetime_budget is not None:
            params["lifetime_budget"] = int(lifetime_budget * 100)

        try:
            async with httpx.AsyncClient(timeout=15) as client:
                response = await client.post(
                    f"{self.base_url}/{campaign_id}",
                    params=params
                )
                await self._check_rate_limits(response.headers)
                if response.status_code == 200:
                    return {"success": True, "campaign_id": campaign_id, "data": response.json()}
                return {"success": False, "error": response.json().get("error", {}).get("message", "Unknown error")}
        except Exception as e:
            print(f"[META API] update_campaign_budget failed: {e}")
            return {"success": False, "error": str(e)}

    async def update_adset_budget_and_bid(
        self,
        adset_id: str,
        access_token: str,
        daily_budget: Optional[float] = None,
        bid_amount: Optional[float] = None,
        bid_strategy: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Updates an AdSet's daily budget and/or bid via Meta Graph API v25.0 PATCH.
        bid_amount in dollars (stored as cents internally).
        bid_strategy: LOWEST_COST_WITHOUT_CAP | LOWEST_COST_WITH_BID_CAP | COST_CAP | MINIMUM_ROAS
        Demo tokens return simulated success.
        """
        if not adset_id or access_token.startswith("DEMO"):
            return {"success": True, "simulated": True, "adset_id": adset_id}

        await self._wait_if_paused()
        params: Dict[str, Any] = {"access_token": access_token}
        if daily_budget is not None:
            params["daily_budget"] = int(daily_budget * 100)
        if bid_amount is not None:
            params["bid_amount"] = int(bid_amount * 100)
        if bid_strategy is not None:
            params["bid_strategy"] = bid_strategy

        try:
            async with httpx.AsyncClient(timeout=15) as client:
                response = await client.post(
                    f"{self.base_url}/{adset_id}",
                    params=params
                )
                await self._check_rate_limits(response.headers)
                if response.status_code == 200:
                    return {"success": True, "adset_id": adset_id, "data": response.json()}
                return {"success": False, "error": response.json().get("error", {}).get("message", "Unknown error")}
        except Exception as e:
            print(f"[META API] update_adset_budget_and_bid failed: {e}")
            return {"success": False, "error": str(e)}

meta_api = MetaAPI()
