"""
NanoAI Data Engine
─────────────────────────────────────────────────────────────────
Production-only extraction, normalisation and persistence pipeline.
Pulls REAL data from connected APIs (Meta, Google, TikTok, etc.),
normalizes to canonical schema, writes to SQLite, and serves to UI.

Demo mode: handled exclusively by the frontend WorkspaceContext injector.
The engine never simulates or randomizes data. If an integration token
starts with '0000v' it is a demo placeholder and will be skipped here.
─────────────────────────────────────────────────────────────────
"""
import httpx
import datetime
import json
from typing import Dict, Any, List, Optional
from .vault import DNALedger, IntegrationVault, Metric, Campaign, Project, Asset

# ─── Platform normalisation ───────────────────────────────────────────────────

def _normalize_meta_insights(raw: dict) -> dict:
    """Convert Meta Insights API response to unified metric dict."""
    try:
        data = raw.get("data", [{}])[0]
        return {
            "impressions": int(data.get("impressions", 0)),
            "clicks":      int(data.get("clicks", 0)),
            "spend":       float(data.get("spend", 0)),
            "conversions": int(data.get("conversions", 0)),
            "reach":       int(data.get("reach", 0)),
            "roas":        float(data.get("purchase_roas", [{"value": 0}])[0].get("value", 0)),
        }
    except Exception:
        return {"impressions": 0, "clicks": 0, "spend": 0, "conversions": 0, "reach": 0, "roas": 0}

def _normalize_google_ads(raw: dict) -> dict:
    """Convert Google Ads report to unified metric dict."""
    try:
        result = raw.get("results", [{}])[0]
        m = result.get("metrics", {})
        return {
            "impressions": int(m.get("impressions", 0)),
            "clicks":      int(m.get("clicks", 0)),
            "spend":       float(m.get("costMicros", 0)) / 1_000_000,
            "conversions": int(m.get("conversions", 0)),
            "reach":       0,
            "roas":        float(m.get("roas", 0)),
        }
    except Exception:
        return {"impressions": 0, "clicks": 0, "spend": 0, "conversions": 0, "reach": 0, "roas": 0}

def _normalize_tiktok(raw: dict) -> dict:
    """Convert TikTok for Business report to unified dict."""
    try:
        m = raw.get("data", {}).get("list", [{}])[0].get("metrics", {})
        return {
            "impressions": int(m.get("impressions", 0)),
            "clicks":      int(m.get("clicks", 0)),
            "spend":       float(m.get("spend", 0)),
            "conversions": int(m.get("conversions", 0)),
            "reach":       int(m.get("reach", 0)),
            "roas":        float(m.get("roas", 0)),
        }
    except Exception:
        return {"impressions": 0, "clicks": 0, "spend": 0, "conversions": 0, "reach": 0, "roas": 0}

# Platform normaliser map
NORMALIZERS = {
    "meta":      _normalize_meta_insights,
    "facebook":  _normalize_meta_insights,
    "instagram": _normalize_meta_insights,
    "google":    _normalize_google_ads,
    "tiktok":    _normalize_tiktok,
}

# ─── Data Engine ──────────────────────────────────────────────────────────────

class DataEngine:
    """
    Unified extraction engine for Sovereign OS.
    
    Usage:
        from kernel.data_engine import engine
        await engine.sync_project(db, project_id=1)
        stats = engine.get_project_stats(db, project_id=1)
    """

    async def sync_project(self, db_session, project_id: int) -> Dict[str, Any]:
        """
        Main sync loop. Pulls all connected integrations for a project,
        extracts REAL API data, normalizes and writes to DB.
        Returns a summary of what was synced.
        
        Demo integrations (token starts with '0000v') are skipped —
        their data is injected by the frontend WorkspaceContext.
        """
        integrations = db_session.query(IntegrationVault).filter_by(project_id=project_id).all()
        summary = {"project_id": project_id, "synced": [], "skipped_demo": [], "errors": []}

        for integration in integrations:
            # Demo placeholder token — skip, data is frontend-injected
            if integration.access_token and integration.access_token.startswith("0000v"):
                summary["skipped_demo"].append(integration.platform)
                print(f"[ENGINE] ◊ Demo token — skipping {integration.platform} (frontend-injected)")
                continue

            try:
                raw = await self._extract_real(integration)
                if raw:
                    normalized = NORMALIZERS.get(integration.platform, lambda r: {})(raw)
                    self._write_metric(db_session, integration, normalized, raw)
                    integration.last_synced = datetime.datetime.utcnow()
                    db_session.commit()
                    summary["synced"].append(integration.platform)
                    print(f"[ENGINE] ✓ Synced {integration.platform} → project {project_id}")
                else:
                    summary["errors"].append({"platform": integration.platform, "error": "No data returned from API"})
            except Exception as e:
                summary["errors"].append({"platform": integration.platform, "error": str(e)})
                print(f"[ENGINE] ✗ Error syncing {integration.platform}: {e}")

        return summary

    async def _extract_real(self, integration: IntegrationVault) -> Optional[dict]:
        """
        Real extraction from platform APIs.
        Delegates to the appropriate integration module.
        """
        from . import ads_integration
        platform = integration.platform

        try:
            async with httpx.AsyncClient(timeout=30) as client:
                if platform in ("meta", "facebook", "instagram"):
                    resp = await client.get(
                        f"https://graph.facebook.com/v19.0/me/adaccounts",
                        params={"access_token": integration.access_token, "fields": "insights"}
                    )
                    return resp.json() if resp.status_code == 200 else None

                elif platform == "google":
                    # Google Ads queries handled by ads_integration module
                    return await ads_integration.pull_google_data(integration)

                elif platform == "tiktok":
                    resp = await client.get(
                        "https://business-api.tiktok.com/open_api/v1.3/report/integrated/get/",
                        headers={"Access-Token": integration.access_token},
                        params={"advertiser_id": integration.account_id}
                    )
                    return resp.json() if resp.status_code == 200 else None

                # Other platforms: return None for now (future implementations)
                return None
        except Exception as e:
            print(f"[ENGINE] HTTP error extracting {platform}: {e}")
            return None

    def _write_metric(self, db, integration: IntegrationVault, normalized: dict, raw: dict):
        """Persist normalized metric + raw response to DB."""
        campaign = (
            db.query(Campaign)
            .filter_by(project_id=integration.project_id, platform=integration.platform)
            .first()
        )
        metric = Metric(
            campaign_id=campaign.id if campaign else None,
            impressions=normalized.get("impressions", 0),
            clicks=normalized.get("clicks", 0),
            spend=normalized.get("spend", 0.0),
            conversions=normalized.get("conversions", 0),
            revenue=normalized.get("spend", 0) * normalized.get("roas", 0),
            roas=normalized.get("roas", 0.0),
            raw_response=raw,
        )
        db.add(metric)

    # ── Read helpers ──────────────────────────────────────────────────────────

    def get_project_stats(self, db_session, project_id: int) -> Dict[str, Any]:
        """
        Aggregate all metrics for a project into a dashboard-ready summary.
        """
        campaigns = db_session.query(Campaign).filter_by(project_id=project_id).all()
        camp_ids = [c.id for c in campaigns]

        metrics = db_session.query(Metric).filter(Metric.campaign_id.in_(camp_ids)).all()

        if not metrics:
            return {"project_id": project_id, "no_data": True}

        total_spend   = sum(m.spend       or 0 for m in metrics)
        total_revenue = sum(m.revenue      or 0 for m in metrics)
        total_impr    = sum(m.impressions  or 0 for m in metrics)
        total_clicks  = sum(m.clicks       or 0 for m in metrics)
        total_conv    = sum(m.conversions  or 0 for m in metrics)

        roas = total_revenue / total_spend if total_spend > 0 else 0
        ctr  = (total_clicks / total_impr * 100) if total_impr > 0 else 0
        cpa  = (total_spend / total_conv) if total_conv > 0 else 0

        return {
            "project_id":  project_id,
            "campaigns":   len(campaigns),
            "spend":       round(total_spend, 2),
            "revenue":     round(total_revenue, 2),
            "impressions": total_impr,
            "clicks":      total_clicks,
            "conversions": total_conv,
            "roas":        round(roas, 2),
            "ctr":         round(ctr, 2),
            "cpa":         round(cpa, 2),
            "last_updated": datetime.datetime.utcnow().isoformat(),
        }

    def get_integration_status(self, db_session, project_id: int) -> List[Dict[str, Any]]:
        """Return connection status for all integrations of a project."""
        integrations = db_session.query(IntegrationVault).filter_by(project_id=project_id).all()
        return [
            {
                "platform":    i.platform,
                "account_id":  i.account_id,
                "status":      i.status,
                "last_synced": i.last_synced.isoformat() if i.last_synced else None,
                "demo":        bool(i.access_token and i.access_token.startswith("0000v")),
            }
            for i in integrations
        ]


# Singleton
engine = DataEngine()
