import httpx
import os
import json
import time
import asyncio
from typing import Dict, Any, List, Optional

class GoogleAdsAPI:
    """Sovereign Google Ads API V10 - Real Integration"""
    
    def __init__(self):
        self.client_id = os.getenv('GOOGLE_ADS_CLIENT_ID')
        self.client_secret = os.getenv('GOOGLE_ADS_CLIENT_SECRET')
        self.developer_token = os.getenv('GOOGLE_ADS_DEVELOPER_TOKEN')
        # Mar 2026: Google Ads API v23 (23.1) is the latest stable.
        self.api_version = "v23"
        self.base_url = f"https://googleads.googleapis.com/{self.api_version}"
        self.redirect_uri = os.getenv('GOOGLE_ADS_REDIRECT_URI', 'http://localhost:3000/api/integrations/google/callback')
        
        # V10 SHIELD: Google Ads context (Centralized)
        from ..config_manager import config
        self.is_paused = False
        self.resume_after: float = 0.0

    async def _handle_error(self, response: httpx.Response):
        """Interprets Google Ads errors for rate limiting."""
        if response.status_code == 429:
            print("[GOOGLE SHIELD] Resource Exhausted. Emergency Pause triggered.")
            self.is_paused = True
            # Google often suggests waiting 30-60s for 429
            retry_after = int(response.headers.get("retry-after", 60))
            self.resume_after = time.time() + retry_after

    async def _wait_if_paused(self):
        if self.is_paused:
            wait = self.resume_after - time.time()
            if wait > 0:
                print(f"[GOOGLE SHIELD] Sleeping for {int(wait)}s...")
                await asyncio.sleep(wait)
            self.is_paused = False
        
    def get_oauth_url(self, state: str = "random_state") -> str:
        """Generates Google OAuth URL."""
        scopes = ['https://www.googleapis.com/auth/adwords']
        params = {
            'client_id': self.client_id,
            'redirect_uri': self.redirect_uri,
            'scope': ' '.join(scopes),
            'state': state,
            'response_type': 'code',
            'access_type': 'offline',
            'prompt': 'consent'
        }
        query = '&'.join([f"{k}={v}" for k, v in params.items()])
        return f"https://accounts.google.com/o/oauth2/v2/auth?{query}"
    
    async def exchange_code_for_token(self, code: str) -> Dict[str, Any]:
        """Exchanges code for tokens."""
        await self._wait_if_paused()
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    "https://oauth2.googleapis.com/token",
                    data={
                        'code': code,
                        'client_id': self.client_id,
                        'client_secret': self.client_secret,
                        'redirect_uri': self.redirect_uri,
                        'grant_type': 'authorization_code'
                    }
                )
                if response.status_code != 200:
                    await self._handle_error(response)
                    response.raise_for_status()
                return response.json()
        except Exception as e:
            print(f"[GOOGLE OAUTH ERROR] Exchange failed: {e}")
            return {"error": str(e)}
        return {"error": "Unknown error during token exchange"}

    async def update_status(self, customer_id: str, resource_name: str, status: str, access_token: str) -> Dict[str, Any]:
        """
        Cambia el estado de cualquier recurso de Google Ads (Campaign, AdGroup, Ad).
        resource_name: Formato 'customers/{cid}/campaigns/{id}'
        status: ENABLED, PAUSED
        """
        if access_token.startswith("DEMO") or access_token.startswith("0000v"):
            print(f"[SIMULATOR] Google Resource {resource_name} updated to {status}")
            return {"success": True, "resourceName": resource_name, "status": status}

        # Google Ads Mutate Request - V23
        # Decidimos qué tipo de operación es basándonos en el resource_name
        operation = {}
        if "campaigns" in resource_name:
            operation = {"update": {"resource_name": resource_name, "status": status}, "update_mask": "status"}
            endpoint = f"{self.base_url}/customers/{customer_id}/campaigns:mutate"
        elif "adGroups" in resource_name:
            operation = {"update": {"resource_name": resource_name, "status": status}, "update_mask": "status"}
            endpoint = f"{self.base_url}/customers/{customer_id}/adGroups:mutate"
        else:
            return {"error": "Unsupported resource type for status update"}

        await self._wait_if_paused()
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(
                    endpoint,
                    headers={
                        'Authorization': f'Bearer {access_token}',
                        'developer-token': self.developer_token
                    },
                    json={"operations": [operation]}
                )
                if response.status_code != 200:
                    await self._handle_error(response)
                    response.raise_for_status()
                return response.json()
            except Exception as e:
                print(f"[GOOGLE ADS ERROR] Update failed: {e}")
                return {"error": str(e)}
        return {"error": "Unknown terminal error in update_status"}

    async def get_metrics(self, customer_id: str, access_token: str) -> List[Dict[str, Any]]:
        """
        Fetches real-time campaign performance using GAQL (Google Ads Query Language).
        """
        if access_token.startswith("DEMO") or access_token.startswith("0000v"):
            try:
                from ..simulator_engine import simulator
            except ImportError:
                try:
                    from simulator_engine import simulator
                except ImportError:
                    from kernel.simulator_engine import simulator
            return [simulator.simulate_google_ads_report(customer_id)]

        # REAL GAQL QUERY - MARZO 2026
        gaql = """
            SELECT 
                campaign.id, 
                campaign.name, 
                metrics.cost_micros, 
                metrics.impressions, 
                metrics.clicks, 
                metrics.conversions 
            FROM campaign 
            WHERE segments.date DURING LAST_30_DAYS
        """
        
        await self._wait_if_paused()
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(
                    f"{self.base_url}/customers/{customer_id}/googleAds:search",
                    headers={
                        'Authorization': f'Bearer {access_token}',
                        'developer-token': self.developer_token
                    },
                    json={"query": gaql}
                )
                if response.status_code != 200:
                    await self._handle_error(response)
                    response.raise_for_status()
                data = response.json()
                return data.get('results', [])
            except Exception as e:
                print(f"[GOOGLE ADS ERROR] Real API failed: {e}")
                return [{"error": str(e), "status": "failed"}]
        return [{"error": "Unknown terminal error in get_metrics", "status": "failed"}]

    async def update_campaign_budget(
        self,
        customer_id: str,
        campaign_id: str,
        access_token: str,
        daily_budget_micros: int,
    ) -> Dict[str, Any]:
        """
        Updates a Google Ads campaign's daily budget via API v23.
        Google Ads stores budgets in micros (1 USD = 1,000,000 micros).
        Requires the campaignBudget resource name: customers/{cid}/campaignBudgets/{bid}
        Demo tokens simulate success without a real call.
        """
        if access_token.startswith("DEMO") or access_token.startswith("0000v"):
            return {"success": True, "simulated": True, "campaign_id": campaign_id,
                    "daily_budget_micros": daily_budget_micros}

        await self._wait_if_paused()
        # In Google Ads, budget is a separate resource linked to the campaign.
        # We mutate the campaignBudget resource directly.
        budget_resource = f"customers/{customer_id}/campaignBudgets/{campaign_id}"
        operation = {
            "update": {
                "resource_name": budget_resource,
                "amount_micros": str(daily_budget_micros),
            },
            "update_mask": "amount_micros"
        }
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                response = await client.post(
                    f"{self.base_url}/customers/{customer_id}/campaignBudgets:mutate",
                    headers={
                        "Authorization": f"Bearer {access_token}",
                        "developer-token": self.developer_token,
                    },
                    json={"operations": [operation]},
                )
                if response.status_code != 200:
                    await self._handle_error(response)
                    return {"success": False, "error": response.text}
                return {"success": True, "campaign_id": campaign_id,
                        "daily_budget_micros": daily_budget_micros, "data": response.json()}
        except Exception as e:
            print(f"[GOOGLE ADS] update_campaign_budget failed: {e}")
            return {"success": False, "error": str(e)}

    async def update_adgroup_bid(
        self,
        customer_id: str,
        adgroup_id: str,
        access_token: str,
        cpc_bid_micros: Optional[int] = None,
        target_cpa_micros: Optional[int] = None,
        target_roas: Optional[float] = None,
    ) -> Dict[str, Any]:
        """
        Updates an AdGroup's bid settings via Google Ads API v23.
        cpc_bid_micros: Manual CPC bid in micros
        target_cpa_micros: Target CPA in micros (for Target CPA strategy)
        target_roas: Target ROAS as a decimal (e.g., 4.5 for 450%)
        Demo tokens simulate success.
        """
        if access_token.startswith("DEMO") or access_token.startswith("0000v"):
            return {"success": True, "simulated": True, "adgroup_id": adgroup_id}

        await self._wait_if_paused()
        adgroup_resource = f"customers/{customer_id}/adGroups/{adgroup_id}"
        update_fields: Dict[str, Any] = {"resource_name": adgroup_resource}
        mask_fields = []

        if cpc_bid_micros is not None:
            update_fields["cpc_bid_micros"] = str(cpc_bid_micros)
            mask_fields.append("cpc_bid_micros")
        if target_cpa_micros is not None:
            update_fields["target_cpa_micros"] = str(target_cpa_micros)
            mask_fields.append("target_cpa_micros")
        if target_roas is not None:
            update_fields["target_roas"] = target_roas
            mask_fields.append("target_roas")

        if not mask_fields:
            return {"success": False, "error": "No bid fields specified"}

        operation = {"update": update_fields, "update_mask": ",".join(mask_fields)}
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                response = await client.post(
                    f"{self.base_url}/customers/{customer_id}/adGroups:mutate",
                    headers={
                        "Authorization": f"Bearer {access_token}",
                        "developer-token": self.developer_token,
                    },
                    json={"operations": [operation]},
                )
                if response.status_code != 200:
                    await self._handle_error(response)
                    return {"success": False, "error": response.text}
                return {"success": True, "adgroup_id": adgroup_id, "data": response.json()}
        except Exception as e:
            print(f"[GOOGLE ADS] update_adgroup_bid failed: {e}")
            return {"success": False, "error": str(e)}

google_ads_api = GoogleAdsAPI()
