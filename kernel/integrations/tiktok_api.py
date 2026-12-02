import httpx
import os
import json
from typing import Dict, Any, List, Optional
from datetime import datetime

class TikTokAPI:
    """Sovereign TikTok Ads API V10 - Actualizado a Marzo 2026"""
    
    def __init__(self):
        self.app_id = os.getenv('TIKTOK_APP_ID')
        self.secret = os.getenv('TIKTOK_SECRET')
        # TikTok Marketing API v1.3 es la estándar en 2026 para Business Center
        self.base_url = "https://business-api.tiktok.com/open_api/v1.3"
        
    def get_oauth_url(self, state: str = "sovereign_state") -> str:
        """Genera la URL de autorización para TikTok Business Center."""
        params = {
            'app_id': self.app_id,
            'state': state,
            'redirect_uri': os.getenv('TIKTOK_REDIRECT_URI', 'http://localhost:3000/api/integrations/tiktok/callback'),
            'response_type': 'code'
        }
        query = '&'.join([f"{k}={v}" for k, v in params.items()])
        return f"https://business-api.tiktok.com/portal/auth?{query}"

    async def get_metrics(self, advertiser_id: str, access_token: str) -> Dict[str, Any]:
        """Obtiene métricas reales de TikTok Ads. Soporta modo simulación."""
        if access_token.startswith("DEMO") or access_token.startswith("0000v"):
            # Si el token es de demo, usamos el motor de simulación para no romper la UI
            from ..simulator_engine import simulator
            return simulator.simulate_tiktok_report(advertiser_id)

        # LÓGICA REAL API MARZO 2026
        async with httpx.AsyncClient() as client:
            try:
                response = await client.get(
                    f"{self.base_url}/report/integrated/get/",
                    headers={'Access-Token': access_token},
                    params={
                        'advertiser_id': advertiser_id,
                        'report_type': 'BASIC',
                        'data_level': 'AUCTION_CAMPAIGN',
                        'dimensions': json.dumps(['campaign_id']),
                        'metrics': json.dumps(['spend', 'impressions', 'clicks', 'conversion', 'complete_play']),
                        'start_date': datetime.now().strftime('%Y-%m-%d'),
                        'end_date': datetime.now().strftime('%Y-%m-%d')
                    }
                )
                response.raise_for_status()
                return response.json()
            except Exception as e:
                print(f"[TIKTOK ERROR] Fallo en la API real: {e}")
                return {"error": str(e), "status": "failed"}

tiktok_api = TikTokAPI()
