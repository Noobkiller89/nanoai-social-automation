import os
import json
import asyncio
from datetime import datetime
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from . import ads_integration
from .vault import DNALedger
from .ads_integration import enforce_business_hours

class SyncScheduler:
    def __init__(self):
        self.scheduler = AsyncIOScheduler()
        self.data_dir = os.path.join(os.path.dirname(__file__), ".data")
        self.workspaces_path = os.path.join(self.data_dir, "workspaces.json")
        
    def _get_workspaces(self):
        if os.path.exists(self.workspaces_path):
            with open(self.workspaces_path, "r", encoding="utf-8") as f:
                return json.load(f)
        return []

    @enforce_business_hours
    async def run_sync_job(self, workspace_id: str, client_id: str, token: str, account_ids: list, bypass_gate: bool = False):
        print(f"[SCHEDULER] Starting automated sync for Client {client_id} in {workspace_id}")
        results = await ads_integration.meta_sync_accounts_batch(
            access_token=token,
            account_ids=account_ids,
            days=30
        )
        # Store results or trigger Performance Guard (to be implemented)
        from .performance_guard import guard
        await guard.analyze_results(workspace_id, client_id, results)
        print(f"[SCHEDULER] Sync finished for {client_id}")

    def start(self):
        if not self.scheduler.running:
            self.scheduler.start()
            self.reload_jobs()

    def reload_jobs(self):
        """Clean all jobs and reschedule based on current workspaces.json"""
        self.scheduler.remove_all_jobs()
        workspaces = self._get_workspaces()
        
        for ws in workspaces:
            for client in ws.get("clients", []):
                # Look for Meta connection
                meta_conn = next((c for c in client.get("apiConnections", []) if c["service"] == "meta" and c["connected"]), None)
                if meta_conn:
                    token = "DEMO_TOKEN" # In a real app we'd get this from vault/secure storage
                    # Using token from client if possible (simulated here)
                    
                    freq = client.get("kpiConfig", {}).get("syncFrequency", "8h")
                    
                    # Map freq to cron or interval
                    # V10 NEW: Business Hours Enforcement (8 AM - 6 PM)
                    # We use CronTrigger to ensure it only runs in the commercial window.
                    # hour='8-17' covers 08:00, 09:00, ..., 17:00. 18:00 is the hard stop.
                    
                    self.scheduler.add_job(
                        self.run_sync_job,
                        CronTrigger(hour='8-18', minute=0, timezone='America/Guayaquil'),
                        args=[ws["id"], client["id"], token, [meta_conn["accountId"]]],
                        id=f"sync_{ws['id']}_{client['id']}",
                        replace_existing=True
                    )
        print(f"[V10 SCHEDULER] Rescheduled {len(self.scheduler.get_jobs())} jobs within Commercial Window (08:00-18:00).")

scheduler = SyncScheduler()
