import os
import json
from datetime import datetime
from typing import List, Dict, Any
from . import ads_integration
from .creative_brief_generator import creative_director

class PerformanceGuard:
    def __init__(self):
        self.data_dir = os.path.join(os.path.dirname(__file__), ".data")
        self.alerts_path = os.path.join(self.data_dir, "alerts.json")
        
    def _save_alert(self, alert: Dict[str, Any]):
        alerts = []
        if os.path.exists(self.alerts_path):
            with open(self.alerts_path, "r", encoding="utf-8") as f:
                try: alerts = json.load(f)
                except: alerts = []
                
        alerts.insert(0, alert)
        # Keep only last 50 alerts
        alerts = alerts[:50]
        
        with open(self.alerts_path, "w", encoding="utf-8") as f:
            json.dump(alerts, f, ensure_ascii=False, indent=2)

    def _log_action(self, action: Dict[str, Any]):
        audit_path = os.path.join(self.data_dir, "actions_audit.json")
        audit = []
        if os.path.exists(audit_path):
            with open(audit_path, "r", encoding="utf-8") as f:
                try: audit = json.load(f)
                except: audit = []
        
        audit.insert(0, action)
        with open(audit_path, "w", encoding="utf-8") as f:
            json.dump(audit[:100], f, ensure_ascii=False, indent=2)

    async def analyze_results(self, workspace_id: str, client_id: str, results: List[Dict[str, Any]]):
        """
        Analiza los resultados de sincronización y genera alertas de bajo rendimiento.
        """
        # Load targets
        workspaces_path = os.path.join(self.data_dir, "workspaces.json")
        with open(workspaces_path, "r", encoding="utf-8") as f:
            workspaces = json.load(f)
            
        workspace = next((w for w in workspaces if w["id"] == workspace_id), None)
        if not workspace: return
        client = next((c for c in workspace.get("clients", []) if str(c["id"]) == str(client_id)), None)
        if not client: return
        
        # KPI Config
        kpi = client.get("kpiConfig", {})
        target_roas = kpi.get("targetRoas", 4.0)
        target_cpa = kpi.get("targetCpa", 50.0)
        sensitivity = kpi.get("alertSensitivity", "high")
        
        # Sensitivity factor (how much margin before alerting)
        # High: 0.9 (alert if roas < 0.9 * target)
        # Medium: 0.7
        # Low: 0.5
        factor = {"high": 0.95, "medium": 0.8, "low": 0.6}.get(sensitivity, 0.8)
        
        for res in results:
            if "error" in res: continue
            
            # Check Campaigns
            for campaign in res.get("campaigns", []):
                roas = campaign.get("roas", 0)
                cpa = campaign.get("cpa", 0)
                
                # We only alert if there is significant spend to avoid noise
                spend = campaign.get("spend", 0)
                if spend < 10: continue 
                
                if roas < (target_roas * factor):
                    severity = "critical" if roas < target_roas * 0.5 else "warning"
                    alert_id = f"alert_{int(datetime.now().timestamp())}_{campaign['id']}"
                    
                    # V10 NEW: Generate IA Recommendation & Brief
                    suggestion = creative_director.generate_brief(campaign, f"ROAS de {roas:.2f}x vs Meta de {target_roas}x")

                    obj = campaign.get("objective", "SALES").upper()
                    self._save_alert({
                        "id": alert_id,
                        "workspaceId": workspace_id,
                        "clientId": client_id,
                        "timestamp": datetime.now().isoformat(),
                        "type": "low_roas",
                        "severity": severity,
                        "icon": "AlertCircle",
                        "color": "text-rose-400",
                        "title": f"ROAS Bajo Target: {campaign['name'][:30]}",
                        "text": f"ROAS {roas:.2f}x vs target {target_roas}x en campaña de {obj.replace('_',' ')}. {suggestion or 'Evaluar rotar creativos o ajustar segmentación.'}",
                        "time": "Ahora",
                        "tab": "kpi",
                        "platform": campaign.get("platform", "meta").lower(),
                        "campaignId": campaign["id"],
                        "recommendation": "SUGGEST_PAUSE" if severity == "critical" else None,
                        "suggested_brief": suggestion
                    })

                    if severity == "critical":
                        print(f"[AUTO-PILOT] Pausing campaign {campaign['id']} due to ROAS {roas}")
                        # In a real scenario we'd need the client token. 
                        # We assume the scheduler passes it or we get it from valid source.
                        # For demo/mock:
                        token = os.getenv("META_ACCESS_TOKEN", "DEMO_TOKEN")
                        await ads_integration.update_status(token, "meta", campaign["id"], "PAUSED")
                        self._log_action({
                            "timestamp": datetime.now().isoformat(),
                            "type": "AUTO_PAUSE",
                            "reason": f"ROAS {roas} < {target_roas*0.5}",
                            "object_id": campaign["id"],
                            "workspace_id": workspace_id
                        })
                
                if cpa > (target_cpa / factor): # Lower factor means higher tolerance for high CPA
                   self._save_alert({
                        "id": f"alert_{int(datetime.now().timestamp())}",
                        "workspaceId": workspace_id,
                        "clientId": client_id,
                        "timestamp": datetime.now().isoformat(),
                        "type": "high_cpa",
                        "severity": "critical" if cpa > target_cpa * 1.5 else "warning",
                        "icon": "AlertTriangle",
                        "color": "text-amber-400",
                        "title": f"CPA Elevado: {campaign['name'][:30]}",
                        "text": f"CPA ${cpa:.0f} supera el target ${target_cpa:.0f}. Revisar calidad del tráfico o ajustar puja para reducir costo por conversión.",
                        "time": "Ahora",
                        "tab": "kpi",
                        "platform": campaign.get("platform", "meta").lower(),
                        "campaignId": campaign["id"]
                    })

guard = PerformanceGuard()
