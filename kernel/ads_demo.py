"""
ads_demo.py — NanoAI Demo Data Engine

This module contains ALL demo data and injection logic.
ads_integration.py imports from here when a demo token or known account_id is detected.

The orchestrator and dashboard NEVER call this module directly — they go through ads_integration.
"""

import datetime
import random
import os
import time
from typing import Any, Dict, List, Optional

def _r2(v: Any, ndigits: int = 2) -> float:
    """Helper to round to decimal places and avoid linting issues."""
    try:
        if v is None:
            return 0.0
        num = float(v)
        multiplier = 10 ** ndigits
        return int(num * multiplier + 0.5) / multiplier
    except (ValueError, TypeError):
        return 0.0

# ═══════════════════════════════════════════════════════════════════════════════
# CLIENT PROFILES REGISTRY
# Each key is the "prefix" that an account_id starts with.
# The values represent the realistic performance data per platform.
# ═══════════════════════════════════════════════════════════════════════════════

CLIENT_PROFILES: Dict[str, Dict[str, Any]] = {
    # ── Agencia 1 ─────────────────────────────────────────────────────────────
    "ecostyle": {
        "name": "EcoStyle Fashion",
        "industry": "fashion",
        "currency": "USD",
        "timezone": "America/New_York",
        "meta":    {"spend": 28400.0, "roas": 5.2, "conversions": 620},
        "google":  {"spend": 18300.0, "roas": 4.6, "conversions": 380},
        "tiktok":  {"spend": 9800.0,  "roas": 4.2, "conversions": 290},
        "youtube": {"views": 420000, "watchMinutes": 2100000, "revenue": 4200.0, "subscribersGained": 2800},
    },
    "techpro": {
        "name": "TechPro Solutions",
        "industry": "tech",
        "currency": "USD",
        "timezone": "America/Los_Angeles",
        "meta":    {"spend": 42000.0, "roas": 5.1, "conversions": 850},
        "google":  {"spend": 38000.0, "roas": 4.8, "conversions": 720},
        "tiktok":  {"spend": 25000.0, "roas": 5.4, "conversions": 610},
        "youtube": {"views": 850000, "watchMinutes": 4200000, "revenue": 8200.0, "subscribersGained": 5400},
    },
    "luxehomes": {
        "name": "Luxe Homes Realty",
        "industry": "realestate",
        "currency": "USD",
        "timezone": "America/Mexico_City",
        "meta":    {"spend": 15000.0, "roas": 0.0, "conversions": 450}, # Conversions here are Leads
        "google":  {"spend": 12000.0, "roas": 0.0, "conversions": 220},
        "tiktok":  {"spend": 5000.0,  "roas": 0.0, "conversions": 110},
        "youtube": {"views": 80000, "watchMinutes": 400000, "revenue": 0.0, "subscribersGained": 450},
    },
    "gourmet": {
        "name": "Gourmet Garden",
        "industry": "gourmet",
        "currency": "USD",
        "timezone": "America/New_York",
        "meta":    {"spend": 12000.0, "roas": 3.8, "conversions": 310},
        "google":  {"spend": 8500.0,  "roas": 3.5, "conversions": 140},
        "tiktok":  {"spend": 5500.0,  "roas": 4.1, "conversions": 220},
        "youtube": {"views": 150000, "watchMinutes": 600000, "revenue": 1800.0, "subscribersGained": 950},
    },
    "beauty": {
        "name": "Glow Essence Skincare",
        "industry": "beauty",
        "currency": "USD",
        "timezone": "Europe/Paris",
        "meta":    {"spend": 45000.0, "roas": 6.2, "conversions": 1200},
        "google":  {"spend": 15000.0, "roas": 3.4, "conversions": 450},
        "tiktok":  {"spend": 32000.0, "roas": 5.8, "conversions": 2100},
        "youtube": {"views": 900000, "watchMinutes": 4500000, "revenue": 12000.0, "subscribersGained": 8500},
    },
    "fitcore": {
        "name": "FitCore Supplements",
        "industry": "fitness",
        "currency": "USD",
        "timezone": "America/Chicago",
        "meta":    {"spend": 18000.0, "roas": 4.2, "conversions": 550},
        "google":  {"spend": 22000.0, "roas": 5.1, "conversions": 890},
        "tiktok":  {"spend": 12000.0, "roas": 3.8, "conversions": 410},
        "youtube": {"views": 350000, "watchMinutes": 2800000, "revenue": 5600.0, "subscribersGained": 3200},
    },
}


def get_profile(account_id: str) -> Optional[Dict[str, Any]]:
    """
    Finds a client profile by searching for profile keys or short-codes 
    within the account_id.
    """
    id_lower = account_id.lower()
    
    # Precise map for demo account_id shortcuts used in UI
    shortcuts = {
        "eco": "ecostyle",
        "tp":  "techpro",
        "lh":  "luxehomes",
        "gg":  "gourmet",
        "glow": "beauty",
        "fit":  "fitcore"
    }
    
    # 1. Check for shortcuts like 'act_eco_99' -> 'ecostyle'
    for short, full in shortcuts.items():
        if f"_{short}_" in id_lower or id_lower.startswith(f"{short}_"):
            return CLIENT_PROFILES[full]

    # 2. Check for full name matches
    for k, v in CLIENT_PROFILES.items():
        if k in id_lower:
            return v
    
    # Fallback for generic demo accounts
    if "demo" in id_lower:
        return CLIENT_PROFILES["techpro"]
        
    return None


def get_all_mock_accounts(platform: str) -> List[Dict[str, str]]:
    """Returns all accounts that exist for a given platform."""
    return [
        {
            "id":     f"{prefix}_99",
            "name":   profile["name"],
            "status": "active",
        }
        for prefix, profile in CLIENT_PROFILES.items()
        if platform in profile
    ]


def is_demo_token(token: str) -> bool:
    """True if token is a known demo credential or follows the V10 demo pattern."""
    if not token: return False
    t_up = token.upper()
    predefined = [
        "DEMO_TOKEN", "NANO_DEMO_2024", "SOVEREIGN_DEMO",
        "YOUTUBE_DEMO_TOKEN", "YT_DEMO", "GOOGLE_DEMO_TOKEN",
        "META_DEMO_TOKEN", "TIKTOK_DEMO_TOKEN",
    ]
    return (
        t_up in predefined
        or "_DEMO_TOKEN_" in t_up
        or t_up.startswith("DEMO_")
        or t_up.endswith("_DEMO")
    )



def all_demo_accounts(platform: str) -> List[Dict[str, Any]]:
    """Backward compatibility for old orchestrator calls."""
    return get_all_mock_accounts(platform)


# ═══════════════════════════════════════════════════════════════════════════════
# SHARED GENERATION UTILITIES
# ═══════════════════════════════════════════════════════════════════════════════

def _daily_chart(days: int, spend: float, revenue: float, conversions: int, impressions: int, clicks: int, seed: float = 0.0) -> List[Dict[str, Any]]:
    """Deterministic daily chart computing rich metrics."""
    today = datetime.date.today()
    rng   = random.Random(int(seed * 100) % (2**31 - 1) or 42)
    chart = []
    
    avg_sp: float = spend / days if days > 0 else 0.0
    avg_rv: float = revenue / days if days > 0 else 0.0
    avg_cv: float = float(conversions) / days if days > 0 else 0.0
    avg_im: float = float(impressions) / days if days > 0 else 0.0
    avg_cl: float = float(clicks) / days if days > 0 else 0.0

    for i in range(days):
        day   = today - datetime.timedelta(days=days - 1 - i)
        boost: float = 1.18 if day.weekday() in (4, 5) else 1.0
        
        # Independent volatility streams per metric axis
        n_sp: float = float(rng.uniform(0.75, 1.25))
        n_rv: float = float(rng.uniform(0.65, 1.45))
        n_cv: float = float(rng.uniform(0.80, 1.20))
        n_im: float = float(rng.uniform(0.85, 1.15))
        n_cl: float = float(rng.uniform(0.70, 1.30))
        
        d_sp = _r2(avg_sp * n_sp * boost, 2)
        d_rv = _r2(avg_rv * n_rv * boost, 2)
        d_cv = max(0, int(avg_cv * n_cv * boost))
        d_im = max(0, int(avg_im * n_im * boost))
        d_cl = max(0, int(avg_cl * n_cl * boost))

        chart.append({
            "day":         day.isoformat(),
            "spend":       d_sp,
            "revenue":     d_rv,
            "roas":        _r2(float(d_rv / d_sp), 2) if d_sp > 0 else 0.0,
            "conversions": d_cv,
            "impressions": d_im,
            "clicks":      d_cl,
            "ctr":         _r2(float(d_cl / d_im * 100), 2) if d_im > 0 else 0.0,
            "cpm":         _r2(float(d_sp / d_im * 1000), 2) if d_im > 0 else 0.0,
            "cpa":         _r2(float(d_sp / d_cv), 2) if d_cv > 0 else d_sp,
        })
    return chart


def _metrics_block(
    spend: float, revenue: float, conversions: int,
    impressions: int, clicks: int, days: int, seed: float = 0.0,
) -> Dict[str, Any]:
    """Unified metrics block — identical schema for all platforms."""
    rng = random.Random(int(seed * 100) % (2**31 - 1) or 42)
    return {
        "spend":       spend,
        "revenue":     revenue,
        "impressions": impressions,
        "clicks":      clicks,
        "conversions": conversions,
        "roas":        _r2(float(revenue / spend), 2) if spend > 0 else 0.0,
        "cpa":         _r2(spend / max(conversions, 1), 2),
        "ctr":         _r2(float(clicks / impressions * 100), 2) if impressions > 0 else 0.0,
        "cpm":         _r2(float(spend / impressions * 1000), 2) if impressions > 0 else 0.0,
        "cpc":         _r2(spend / max(clicks, 1), 2),
        "reach":       int(impressions * rng.uniform(0.60, 0.85)),
        "frequency":   _r2(rng.uniform(1.4, 3.8), 2),
        "dailySpend":  _r2(float(spend / days), 2),
        "outbound_clicks": int(clicks * 0.75),
        "link_clicks":     int(clicks * 0.90),
        "thruplays":       int(impressions * 0.15),
        "weeklyChange": {
            "roas":  _r2(rng.uniform(-5,  18), 2),
            "cpa":   _r2(rng.uniform(-12,  4), 2),
            "ctr":   _r2(rng.uniform(-2,   7), 2),
            "spend": _r2(rng.uniform(-8,  22), 2),
        },
        "chartData": _daily_chart(days, spend, revenue, conversions, impressions, clicks, spend),
    }


def _build_campaigns(
    platform_name: str, account_id: str, industry: str,
    total_spend: float, total_revenue: float, total_conv: int, days: int,
) -> List[Dict[str, Any]]:
    """Build a realistic campaign/adset/creative tree with rich API metadata."""
    asset_dirs = {
        "fashion":    "/assets/ecostyle/",
        "realestate": "/assets/luxehomes/",
        "fitness":    "/assets/fitcore/",
        "gourmet":    "/assets/gourmet/",
        "tech":       "/assets/techpro/",
        "saas":       "/assets/techpro/",
        "digital":    "/assets/techpro/",
        "beauty":     "/assets/ecostyle/",  # Fallback to best visual assets
    }
    prefix = asset_dirs.get(industry.lower(), "/assets/techpro/")
    
    # Auto-detect available images in the source directory
    imgs = []
    try:
        abs_prefix = os.path.join(os.path.dirname(os.path.dirname(__file__)), "ui", "public", prefix.lstrip("/"))
        if os.path.exists(abs_prefix):
            valid_exts = [".jpg", ".jpeg", ".png", ".webp"]
            imgs = [f for f in os.listdir(abs_prefix) if f.startswith("ad_") and any(f.endswith(ext) for ext in valid_exts)]
    except Exception:
        pass
    
    if not imgs:
        imgs = [f"ad_{i:02d}.jpg" for i in range(1, 5)] # Ultra-fallback
    
    rng    = random.Random(hash(account_id + platform_name + industry) % (2**31))

    # Expanded industry copy and naming
    industry_data = {
        "fashion": {
            "p": ["EcoStyle", "Fashion", "Bio"],
            "c": ["Descubre la nueva colección orgánica. 👗", "Moda consciente para un futuro mejor.", "Sostenibilidad hecha tendencia."],
            "h": ["Eco-Fashion Sale", "Nueva Colección", "Envío Gratis"]
        },
        "beauty": {
            "p": ["Glow", "Radiance", "Serum"],
            "c": ["Piel radiante en 7 días. Garantizado. ✨", "El secreto mejor guardado de tu piel.", "Rutina completa de skincare orgánico."],
            "h": ["Glow Starter Kit", "Piel Perfecta", "Oferta Lanzamiento"]
        },
        "tech": {
            "p": ["Cloud", "Node", "Systems"],
            "c": ["La automatización con IA que tu equipo merece. 🚀", "Escala tus resultados con TechPro.", "Inteligencia real en tiempo real."],
            "h": ["TechPro AI", "Empieza Gratis", "Escalado Inteligente"]
        },
        "saas": {
            "p": ["SaaS", "Hub", "Workflow"],
            "c": ["Optimiza tu flujo de trabajo en segundos. ⚡", "La plataforma todo-en-uno que tu empresa necesita.", "Control total sobre tus datos y procesos."],
            "h": ["SaaS Pro", "Demo Gratuita", "Prueba 14 Días"]
        },
        "fitness": {
            "p": ["Strength", "Power", "Fuel"],
            "c": ["Lleva tu entrenamiento al siguiente nivel. 💪", "Suplementos puros, resultados reales.", "El combustible para tu mejor versión."],
            "h": ["Focus & Energy", "Pack Musculación", "Suscríbete y Ahorra"]
        },
        "gourmet": {
            "p": ["Flavor", "Tavern", "Chef"],
            "c": ["Del campo a tu mesa. Sabor moderno. 🍷", "Experiencia gastronómica única.", "Ingredientes frescos, recetas ancestrales."],
            "h": ["Menú de Degustación", "Reserva Especial", "Vinos Premium"]
        },
        "realestate": {
            "p": ["Home", "Living", "Estate"],
            "c": ["Tu próximo hogar te espera. 🏠", "Inversiones seguras en las mejores zonas.", "Lujo y comodidad en cada detalle."],
            "h": ["Luxe Homes", "Agenda tu Visita", "Inversión Inteligente"]
        }
    }
    
    ind_cfg = industry_data.get(industry.lower(), industry_data["tech"])
    rng     = random.Random(hash(account_id + platform_name + industry) % (2**31))

    # Display URL map per industry
    display_urls = {
        "fashion":   "ecostyle.com",
        "beauty":    "glowessence.com",
        "tech":      "techpro.ai",
        "saas":      "techpro.ai",
        "fitness":   "fitcore.com",
        "gourmet":   "gourmetgarden.com",
        "realestate":"luxehomes.com",
    }
    base_domain = display_urls.get(industry.lower(), "nanoai.app")

    objectives = ["SALES", "OUTBOUND_TRAFFIC", "LEAD_GENERATION", "AWARENESS"]
    weights    = [0.45, 0.25, 0.20, 0.10]
    # Real-world: SALES campaigns typically have high ROAS; AWARENESS barely any.
    # These multipliers produce realistic varied scores across the 4 pillars.
    roas_multipliers = {
        "SALES":            1.00,   # Full ROAS — this IS the revenue objective
        "OUTBOUND_TRAFFIC": 0.55,   # Some downstream sales but mostly traffic
        "LEAD_GENERATION":  0.25,   # Low ROAS (leads take time to close)
        "AWARENESS":        0.05,   # Almost no direct ROAS (brand play)
    }
    campaigns  = []

    for idx, (obj, w) in enumerate(zip(objectives, weights)):
        c_name = f"{platform_name} — {random.choice(ind_cfg['p'])} {obj.replace('_', ' ')} v{rng.randint(1,9)}"
        c_sp  = _r2(float(total_spend * w * rng.uniform(0.9, 1.1)), 2)
        # Realistic revenue per objective type + per-campaign variance (-25% / +15%)
        roas_mult  = roas_multipliers.get(obj, 0.5) * rng.uniform(0.75, 1.15)
        c_rv  = _r2(total_revenue * w * roas_mult, 2)
        c_conv = max(1, int(total_conv * w))
        c_roas = _r2(float(c_rv / c_sp), 2) if c_sp > 0 else 0.0
        c_daily = _daily_chart(min(days, 14), c_sp, c_rv, c_conv, int(total_spend * w * rng.uniform(25, 60)), int(c_sp * rng.uniform(1.5, 4.5)), c_sp)
        
        # Temporal Signature Generator
        c_start = (datetime.datetime.now() - datetime.timedelta(days=int(rng.randint(30, 120)))).isoformat()
        c_upd = (datetime.datetime.now() - datetime.timedelta(hours=int(rng.randint(1, 48)))).isoformat()
        
        # Zero slicing to appease the strictest of linters
        p_trim = str(platform_name).replace(" ", "").lower()
        a_trim = str(account_id).replace(" ", "").lower()
        
        h_opts = ind_cfg.get("h", ["Ad"])
        c_opts = ind_cfg.get("c", ["Copy"])
        base_interests = ["Digital Marketing", "Fashion & Style", "Technology"]

        adsets = []
        # 3 audiences: Lookalike tight, Interest Broad, Retargeting
        audiences = ["Lookalike_1pct", "Interest_Broad", "Retargeting_30d"]
        aud_weights = [0.45, 0.35, 0.20]
        for j, (audience, aw) in enumerate(zip(audiences, aud_weights)):
            as_sp  = _r2(float(c_sp * aw), 2)
            as_rv  = _r2(c_rv * aw * rng.uniform(0.92, 1.10), 2)
            
            # Varied creative count per adset: 2-5 for natural spread in the badge
            n_creatives = rng.randint(2, 5)
            creatives = []
            for k in range(n_creatives):
                img    = rng.choice(imgs) # Full random instead of deterministic sequence
                cr_sp  = _r2(float(as_sp * rng.uniform(0.4, 0.6)), 2)
                cr_roas = _r2(c_roas * rng.uniform(0.5, 1.8), 2) # Higher spread for more varied status
                cr_ctr  = _r2(rng.uniform(0.3, 7.5), 2)
                
                # Determine status based on performance (Dynamic Thresholds)
                status = "approved"
                if cr_roas < 1.1 or cr_ctr < 0.6: status = "retired"
                elif cr_roas > 4.2 and cr_ctr > 2.5: status = "winner"
                else: status = "testing" if rng.random() > 0.4 else "approved"

                # Safe indexing for linter
                fmt_idx = int(idx + int(j) + int(k)) % 6
                formats = ["Video", "UGC", "Image", "Carousel", "Reel", "Story"]
                cta_idx = int(idx + int(k)) % 5
                ctas = ["SHOP_NOW", "LEARN_MORE", "SIGN_UP", "BOOK_NOW", "ORDER_NOW"]

                # Is this a Google Search creative? → Full RSA expansion
                is_search = "Search" in platform_name or "search" in platform_name

                # Rich RSA headline pool (up to 15)
                rsa_h_pool = [
                    rng.choice(h_opts),
                    rng.choice(h_opts),
                    "Envío Gratis en 24h",
                    "Empieza Hoy Sin Riesgo",
                    "Resultados Garantizados",
                    "Prueba Gratis 14 Días",
                    "Oferta Limitada",
                    "Top Valorado en 2026",
                    "Sin Contrato Permanente",
                    "Soporte 24/7 Incluido",
                    rng.choice(h_opts),
                    "Descuento Exclusivo Online",
                    "Más de 10.000 Clientes",
                    "Entrega Rápida Garantizada",
                    "Consulta Gratuita Ahora",
                ]
                rsa_d_pool = [
                    rng.choice(c_opts),
                    rng.choice(c_opts),
                    "Descubre por qué miles de clientes confían en nosotros. Solicita tu demostración gratis hoy.",
                    "Resultados medibles desde el primer mes. Sin permanencia. Cancela cuando quieras.",
                ]

                headline_count = 15 if is_search else min(5, len(h_opts) * 2)
                desc_count = 4 if is_search else 2

                creatives.append({
                    "id":          f"CR_{p_trim}_{a_trim}_{idx}{j}{k}",
                    "name":        f"{platform_name} — {rng.choice(h_opts)} {k+1}",
                    "image":       f"{prefix}{img}" if not is_search else "",
                    "headline":    rng.choice(h_opts),
                    "headlines":   list(rsa_h_pool)[:headline_count],  # type: ignore[misc]
                    "bodyCopy":    rng.choice(c_opts),
                    "descriptions":list(rsa_d_pool)[:desc_count],  # type: ignore[misc]
                    "display_url": f"www.{base_domain}" + (" › Ofertas Special" if is_search else ""),
                    "cta":         ctas[cta_idx],
                    "message":     rng.choice(c_opts),
                    "format":      "Text Ad" if is_search else formats[fmt_idx],
                    "status":      status,
                    "roas":        cr_roas,
                    "ctr":         cr_ctr,
                    "spend":       cr_sp,
                    "impressions": int(cr_sp * rng.uniform(30, 80)),
                    "clicks":      int(cr_sp * rng.uniform(1.5, 5.0)),
                    "conversions": max(1, int(c_conv * aw * (0.60 if k == 0 else 0.40))),
                    "platform":    platform_name,
                    "socialProof": {
                        "likes":    0 if is_search else rng.randint(50, 45000),
                        "comments": 0 if is_search else rng.randint(5, 2500),
                        "shares":   0 if is_search else rng.randint(2, 1200),
                        "saves":    0 if is_search else rng.randint(10, 8000),
                    },
                    "startDate": c_start,
                    "updatedAt": c_upd,
                })

            b_ints = ["Digital Marketing"]
            if int(j) > 0: b_ints.append("Fashion & Style")
            if int(j) > 1: b_ints.append("Technology")

            _as_conv = max(1, int(c_conv * aw))
            _as_imp  = int(as_sp * rng.uniform(25, 60))
            _as_clk  = int(as_sp * rng.uniform(1.5, 4.5))
            adsets.append({
                "id":          f"AS_{p_trim}_{a_trim}_{idx}{j}",
                "name":        f"{platform_name} — {audience.replace('_', ' ')}",
                "status":      "active",
                "effective_status": "ACTIVE",
                "billing_event": "IMPRESSIONS",
                "optimization_goal": "OFFSITE_CONVERSIONS" if obj == "SALES" else "LINK_CLICKS",
                "pacing_type": ["standard"],
                "objective":   obj,
                "budget":      _r2(float(as_sp * 1.25), 2),
                "daily_budget": _r2(float(as_sp / max(days, 1)), 2),   # daily rate: spend / period
                "spend":       as_sp,
                "roas":        _r2(float(as_rv / as_sp), 2) if as_sp > 0 else 0.0,
                "cpa":         _r2(float(as_sp / _as_conv), 2),
                "ctr":         _r2(float(_as_clk / _as_imp * 100), 2) if _as_imp > 0 else 0.0,
                "conversions": _as_conv,
                "impressions": _as_imp,
                "clicks":      _as_clk,
                "targeting": {
                    "age_min": 18, "age_max": 65,
                    "gender": "ALL",
                    "interests": b_ints,
                    "location": "Global / Tier 1"
                },
                "platforms": [{"platform": platform_name, "status": "active", "spend": as_sp, "budget": _r2(float(as_sp * 1.25), 2), "daily_budget": _r2(float(as_sp / max(days, 1)), 2), "creatives": creatives}],
                "startDate": c_start,
                "updatedAt": c_upd,
            })

        campaigns.append({
            "id":          f"CAM_{p_trim}_{a_trim}_{idx}",
            "name":        c_name,
            "platform":    platform_name,
            "status":      "active",
            "effective_status": "ACTIVE",
            "buying_type": "AUCTION",
            "objective":   obj,
            "budget":      _r2(float(c_sp * 1.2), 2),
            "daily_budget": _r2(float(c_sp / max(days, 1)), 2),    # daily rate: total spend / period
            "spend":       c_sp,
            "revenue":     c_rv,
            "roas":        c_roas,
            "cpa":         _r2(c_sp / max(c_conv, 1), 2),
            "ctr":         _r2(rng.uniform(1.5, 4.5), 2),
            "impressions": int(total_spend * w * rng.uniform(25, 60)),
            "conversions": c_conv,
            "dailyData":   c_daily,
            "adSets":      adsets,
            "startDate":   c_start,
            "updatedAt":   c_upd,
        })
    return campaigns


def _extract_top_assets(campaigns: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    all_cr = [
        cr
        for c  in campaigns
        for ad in c.get("adSets", [])
        for p  in ad.get("platforms", [])
        for cr in p.get("creatives", [])
    ]
    # Prioritize a healthy mix of all statuses so tabs populate correctly
    winners = [cr for cr in all_cr if cr.get("status") == "winner"]
    retired = [cr for cr in all_cr if cr.get("status") == "retired"]
    testing = [cr for cr in all_cr if cr.get("status") not in ("winner", "retired")]
    
    # Sort testing by highest ROAS, retired by lowest ROAS (worst offenders)
    testing.sort(key=lambda x: x.get("roas", 0), reverse=True)
    retired.sort(key=lambda x: x.get("roas", 0))
    
    final_list: List[Any] = list(winners)[:8] + list(testing)[:8] + list(retired)[:8]  # type: ignore[operator]

    # Explicit loop with typed variable so Pyre2 doesn't over-constrain from dict-spread
    result: List[Dict[str, Any]] = []
    for raw in final_list:
        cr: Dict[str, Any] = raw
        sp: Dict[str, Any] = cr.get("socialProof") or {}
        result.append({
            **cr,
            "label":    cr.get("name", ""),
            "url":      cr.get("image", ""),
            "platform": cr.get("platform", "Meta"),
            "likes":    sp.get("likes", 0),
            "comments": sp.get("comments", 0),
            "shares":   sp.get("shares", 0),
            "saves":    sp.get("saves", 0),
        })
    return result


# ═══════════════════════════════════════════════════════════════════════════════
# INJECTION FUNCTIONS — one per platform
# ═══════════════════════════════════════════════════════════════════════════════

def inject_meta(account_id: str, industry: str, cfg: Dict[str, Any], days: int) -> Dict[str, Any]:
    """Meta = Facebook + Instagram on ONE token. Split spend 60/40."""
    h_seed = int(hash(account_id)) % (2**31 - 1)
    base_rng = random.Random(h_seed)
    
    spend = _r2(float(cfg.get("spend", base_rng.uniform(8000, 60000))), 2)
    roas  = float(cfg.get("roas",  base_rng.uniform(3.8, 6.5)))
    rev   = _r2(float(spend * roas), 2)
    conv  = int(cfg.get("conversions", base_rng.randint(120, 800)))
    imp   = int(spend * base_rng.uniform(22, 55))
    clicks = int(spend * base_rng.uniform(1.2, 3.5))

    fb = _build_campaigns("Facebook",  account_id, industry, spend * 0.60, rev * 0.62, int(conv * 0.60), days)
    ig = _build_campaigns("Instagram", account_id, industry, spend * 0.40, rev * 0.38, int(conv * 0.40), days)
    all_camps = fb + ig

    return {
        "account_id": account_id,
        "platform":   "facebook_instagram",
        "metrics":    _metrics_block(spend, rev, conv, imp, clicks, days, spend),
        "campaigns":  all_camps,
        "topAssets":  _extract_top_assets(all_camps),
        "synced_at":  datetime.datetime.utcnow().isoformat(),
    }


def inject_google(account_id: str, industry: str, cfg: Dict[str, Any], days: int) -> Dict[str, Any]:
    """Google Ads = Search 50% + Display 30% + PMax 20%."""
    h_seed = int(hash(account_id)) % (2**31 - 1)
    base_rng = random.Random(h_seed)
    
    spend = _r2(float(cfg.get("spend", base_rng.uniform(12000, 80000))), 2)
    roas  = float(cfg.get("roas",  base_rng.uniform(3.2, 5.8)))
    rev   = _r2(float(spend * roas), 2)
    conv  = int(cfg.get("conversions", base_rng.randint(80, 500)))
    imp   = int(spend * base_rng.uniform(15, 40))
    clicks = int(spend * base_rng.uniform(0.8, 2.5))

    search  = _build_campaigns("Google_Search",  account_id, industry, spend * 0.50, rev * 0.52, int(conv * 0.50), days)
    display = _build_campaigns("Google_Display", account_id, industry, spend * 0.30, rev * 0.28, int(conv * 0.30), days)
    pmax    = _build_campaigns("Google_PMax",    account_id, industry, spend * 0.20, rev * 0.20, int(conv * 0.20), days)
    all_camps = search + display + pmax

    return {
        "account_id": account_id,
        "platform":   "google",
        "metrics":    _metrics_block(spend, rev, conv, imp, clicks, days, spend),
        "campaigns":  all_camps,
        "topAssets":  _extract_top_assets(all_camps),
        "synced_at":  datetime.datetime.utcnow().isoformat(),
    }


def inject_tiktok(account_id: str, industry: str, cfg: Dict[str, Any], days: int) -> Dict[str, Any]:
    """TikTok Ads — massive reach, high video engagement."""
    h_seed = int(hash(account_id)) % (2**31 - 1)
    base_rng = random.Random(h_seed)
    
    spend = _r2(float(cfg.get("spend", base_rng.uniform(3000, 25000))), 2)
    roas  = float(cfg.get("roas",  base_rng.uniform(2.8, 5.5)))
    rev   = _r2(float(spend * roas), 2)
    conv  = int(cfg.get("conversions", base_rng.randint(60, 400)))
    imp   = int(spend * base_rng.uniform(80, 200))
    clicks = int(spend * base_rng.uniform(2.0, 6.0))
    camps  = _build_campaigns("TikTok", account_id, industry, spend, rev, conv, days)

    return {
        "account_id": account_id,
        "platform":   "tiktok",
        "metrics":    _metrics_block(spend, rev, conv, imp, clicks, days, spend),
        "campaigns":  camps,
        "topAssets":  _extract_top_assets(camps),
        "synced_at":  datetime.datetime.utcnow().isoformat(),
    }


def inject_youtube(account_id: str, industry: str, cfg: Dict[str, Any], days: int) -> Dict[str, Any]:
    """YouTube Analytics — views/watch time focused, no ad spend."""
    views  = int(cfg.get("views",             random.randint(50000, 800000)))
    watch  = int(cfg.get("watchMinutes",      views * random.uniform(3, 8)))
    yt_rev = _r2(float(cfg.get("revenue",   random.uniform(500, 8000))), 2)
    subs   = int(cfg.get("subscribersGained", random.randint(200, 5000)))
    daily  = _daily_chart(days, 0, yt_rev, 0, views, 0, float(views))

    return {
        "account_id": account_id,
        "platform":   "youtube",
        "metrics": {
            "spend": 0, "revenue": yt_rev,
            "impressions": views, "clicks": 0,
            "views": views, "watchMinutes": watch,
            "subscribersGained": subs,
            "likes": random.randint(2000, 40000),
            "conversions": 0, "roas": 0, "cpa": 0,
            "ctr": 0, "cpm": 0, "cpc": 0,
            "reach": views, "frequency": 1.0, "dailySpend": 0,
            "weeklyChange": {"roas": 0, "cpa": 0, "ctr": _r2(random.uniform(-2, 8), 2), "spend": 0},
            "chartData": daily,
        },
        "campaigns":  [],
        "topAssets":  [],
        "top_videos": [
            {
                "id":        f"vid_{account_id}_{i}",
                "title":     f"Top Video #{i+1} — {industry.title()}",
                "thumbnail": f"/assets/{industry}/ad_0{(i % 4)+1}.jpg",
                "views":     random.randint(5000, max(5001, views // max(i + 1, 1))),
            }
            for i in range(5)
        ],
        "synced_at": datetime.datetime.utcnow().isoformat(),
    }


# ─── Inject cache — prevents regenerating all data on every 10s ping ───────────
_INJECT_CACHE: Dict[str, Any] = {}
_CACHE_TTL = 300  # seconds — 5 min


def inject(account_id: str, platform: str, days: int = 30, industry: str = "tech") -> Dict[str, Any]:
    """
    Main entry point for ads_integration.py.
    Resolves client profile and dispatches to the correct inject_* function.
    Results are cached for _CACHE_TTL seconds to avoid regenerating on every sync ping.
    """
    cache_key = f"{account_id}::{platform}::{days}::{industry}"
    now = time.time()
    if cache_key in _INJECT_CACHE:
        cached_data, cached_ts = _INJECT_CACHE[cache_key]
        if now - cached_ts < _CACHE_TTL:
            return cached_data

    profile      = get_profile(account_id)
    
    # If no profile by ID, try matching by industry hint
    if not profile:
        for k, v in CLIENT_PROFILES.items():
            if v.get("industry", "").lower() == industry.lower():
                profile = v
                break
                
    # Absolute fallback
    if not profile:
        profile = CLIENT_PROFILES["techpro"]

    ind          = profile.get("industry", industry)
    platform_cfg = profile.get(platform, {})

    if platform == "meta":
        result = inject_meta(account_id, ind, platform_cfg, days)
    elif platform == "google":
        result = inject_google(account_id, ind, platform_cfg, days)
    elif platform == "tiktok":
        result = inject_tiktok(account_id, ind, platform_cfg, days)
    elif platform == "youtube":
        result = inject_youtube(account_id, ind, platform_cfg, days)
    else:
        return {}

    _INJECT_CACHE[cache_key] = (result, now)
    return result


def invalidate_cache(account_id: str = "", platform: str = "") -> None:
    """Call this after a real API mutation to force fresh data on next sync."""
    global _INJECT_CACHE
    if account_id and platform:
        key = f"{account_id}::{platform}::"
        _INJECT_CACHE = {k: v for k, v in _INJECT_CACHE.items() if not k.startswith(key)}
    else:
        _INJECT_CACHE = {}
