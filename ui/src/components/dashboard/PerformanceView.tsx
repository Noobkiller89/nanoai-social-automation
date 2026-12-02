"use client";
import { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAIAlerts, AIAlert } from "@/lib/useAIAlerts";
import AssetModal from "./AssetModal";
import {
    ShoppingCart, Users, MousePointer2, Megaphone,
    TrendingUp, TrendingDown, Minus, Brain,
    CheckCircle, AlertCircle, Sparkles, Zap,
    ChevronDown, ChevronRight, ArrowUpRight, Activity,
    Target, Shield, Globe, Palette, RefreshCw
} from "lucide-react";

// ── Icon map shared with alert cards ─────────────────────────────────────────
const ICON_MAP: Record<string, any> = {
    AlertCircle, TrendingUp, TrendingDown, CheckCircle2: CheckCircle,
    MousePointer2, Target, Activity, Globe, Shield, Zap,
};

// ── Platform → network mapping ────────────────────────────────────────────────
const NET_MAP: Record<string, string[]> = {
    meta: ["facebook", "instagram"], google: ["google"], tiktok: ["tiktok"],
};

// ── Pillars ───────────────────────────────────────────────────────────────────
const PILLARS = [
    { key: "SALES",            label: "Performance (Ventas)", icon: ShoppingCart,  border: "border-emerald-500/20", bg: "bg-emerald-500/5", text: "text-emerald-400" },
    { key: "LEAD_GENERATION",  label: "Prospectos",           icon: Users,         border: "border-purple-500/20",  bg: "bg-purple-500/5",  text: "text-purple-400" },
    { key: "OUTBOUND_TRAFFIC", label: "Tráfico",              icon: MousePointer2, border: "border-sky-500/20",     bg: "bg-sky-500/5",     text: "text-sky-400" },
    { key: "AWARENESS",        label: "Branding",             icon: Megaphone,     border: "border-amber-500/20",   bg: "bg-amber-500/5",   text: "text-amber-400" },
];

// ── KPI bar ───────────────────────────────────────────────────────────────────
function KpiBar({ label, actual, target, unit = "", inverted = false }: { label: string; actual: number; target: number; unit?: string; inverted?: boolean }) {
    const score = inverted
        ? (target > 0 && actual > 0 ? Math.min(1, target / actual) : 0)
        : (target > 0 ? Math.min(1, actual / target) : 0);
    const pct = Math.round(score * 100);
    const good = pct >= 85;
    const warn = pct >= 60;
    const colorBar  = good ? "bg-emerald-500"  : warn ? "bg-amber-500"  : "bg-rose-500";
    const colorText = good ? "text-emerald-400" : warn ? "text-amber-400" : "text-rose-400";
    const fmt = (v: number) =>
        unit === "$" ? `$${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}` :
        unit === "x" ? `${v.toFixed(1)}x` :
        unit === "%" ? `${v.toFixed(2)}%` : `${v.toFixed(1)}${unit}`;

    // Plain-language interpretation
    const explain =
        label.includes("ROAS") ? (good ? "Retorno por encima del objetivo ✓" : warn ? "Retorno cercano al objetivo" : "Retorno insuficiente — revisar estrategia")
        : label.includes("CPA") ? (good ? "Costo de adquisición controlado ✓" : warn ? "Costo cercano al límite" : "Costo excede el límite — optimizar audiencia")
        : label.includes("CTR") ? (good ? "Tasa de clic saludable ✓" : warn ? "CTR por debajo del mínimo" : "CTR crítico — revisar creativos")
        : (good ? "Dentro de objetivo ✓" : "Fuera de objetivo");

    return (
        <div className="space-y-0.5">
            <div className="flex justify-between items-center">
                <span className="text-[8px] font-black uppercase tracking-widest text-zinc-500">{label}</span>
                <span className={`text-[8px] font-black ${colorText}`}>{fmt(actual)} <span className="text-zinc-600 font-normal">/ {fmt(target)}</span></span>
            </div>
            <div className="h-[2px] bg-white/5 rounded-full overflow-hidden">
                <motion.div className={`h-full rounded-full ${colorBar}`}
                    initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.4, ease: "easeOut" }} />
            </div>
            <p className={`text-[7px] ${colorText} opacity-80`}>{explain}</p>
        </div>
    );
}

// ── Inline alert badge ────────────────────────────────────────────────────────
function AlertBadge({ alert }: { alert: AIAlert }) {
    const Icon = ICON_MAP[alert.icon] || Zap;
    const needsCreative = alert.text.toLowerCase().includes("creativo") || alert.text.toLowerCase().includes("creative") || alert.text.toLowerCase().includes("hook");
    return (
        <div className={`flex items-start gap-2 p-2.5 rounded-xl border text-left
            ${alert.severity === "critical" ? "bg-rose-500/5 border-rose-500/15" :
              alert.severity === "warning"  ? "bg-amber-500/5 border-amber-500/15" :
                                              "bg-emerald-500/5 border-emerald-500/15"}`}>
            <Icon size={9} className={`${alert.color} flex-shrink-0 mt-0.5`} />
            <div className="flex-1 min-w-0 space-y-1.5">
                <p className="text-[7.5px] text-zinc-300 leading-relaxed">{alert.text}</p>
                {needsCreative && (
                    <button
                        onClick={e => {
                            e.stopPropagation();
                            window.dispatchEvent(new CustomEvent("nanoai:navigate", {
                                detail: {
                                    tab: "create",
                                    campaignId: alert.campaignId,
                                    winner: {
                                        id: `brief_${alert.campaignId}`,
                                        brief: `${alert.title} — ${alert.text}`,
                                        label: alert.campaignName || alert.title,
                                        platform: alert.platform || "meta",
                                    }
                                }
                            }));
                        }}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-500/15 border border-purple-500/20 text-purple-300 text-[6px] font-black uppercase tracking-widest hover:bg-purple-600/30 transition-all">
                        <Palette size={7} /> Generar variación creativa
                    </button>
                )}
            </div>
        </div>
    );
}

// ── AdSet row inside expanded campaign ────────────────────────────────────────
function AdSetRow({ adset, kpi, campaignAlerts, initialOpen }: { adset: any; kpi: any; campaignAlerts: AIAlert[]; initialOpen?: boolean }) {
    const [open, setOpen] = useState(!!initialOpen);
    const [activeCreative, setActiveCreative] = useState<any>(null);
    const tRoas = kpi?.targetRoas || 4;
    const tCpa  = kpi?.targetCpa  || 50;
    const tCtr  = kpi?.minCtr     || 1.5;
    const r  = Math.min(1, (adset.roas || 0) / tRoas);
    const cp = (adset.cpa || 0) > 0 ? Math.min(1, tCpa / adset.cpa) : 0.5;
    const ct = Math.min(1, (adset.ctr || 0) / tCtr);
    const health = Math.round(((r + cp + ct) / 3) * 100);
    const hColor = health >= 75 ? "text-emerald-400" : health >= 50 ? "text-amber-400" : "text-rose-400";

    // Find alerts that mention this adset (by id) or share the campaign + same severity pattern
    const asAlerts = campaignAlerts.filter(a => a.adSetId === adset.id || (!a.adSetId));

    return (
        <div className="border border-white/5 rounded-xl overflow-hidden">
            <button onClick={() => setOpen(o => !o)}
                className="w-full flex items-center gap-3 p-3 hover:bg-white/5 transition-all text-left">
                <ChevronRight size={10} className={`text-zinc-600 transition-transform flex-shrink-0 ${open ? "rotate-90" : ""}`} />
                <div className="flex-1 min-w-0">
                    <p className="text-[8px] font-black text-white uppercase tracking-wide truncate">{adset.name}</p>
                    <p className="text-[6px] text-zinc-600">Gasto: ${(adset.spend || 0).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0 text-right">
                    <div>
                        <p className="text-[5px] font-black text-zinc-700 uppercase">ROAS</p>
                        <p className={`text-[9px] font-black ${(adset.roas || 0) >= tRoas ? "text-emerald-400" : "text-amber-400"}`}>{(adset.roas || 0).toFixed(1)}x</p>
                    </div>
                    <div>
                        <p className="text-[5px] font-black text-zinc-700 uppercase">CPA</p>
                        <p className={`text-[9px] font-black ${(adset.cpa || 0) <= tCpa ? "text-emerald-400" : "text-rose-400"}`}>${(adset.cpa || 0).toFixed(0)}</p>
                    </div>
                    <div>
                        <p className="text-[5px] font-black text-zinc-700 uppercase">Salud</p>
                        <p className={`text-[9px] font-black ${hColor}`}>{health}%</p>
                    </div>
                </div>
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div initial={{ height: 0 }} animate={{ height: "auto" }}
                        exit={{ height: 0 }} className="overflow-hidden">
                        <div className="px-4 pb-4 border-t border-white/5 pt-3">
                            <div className="grid grid-cols-[1fr_120px] gap-4">

                                {/* LEFT — KPI bars + stats + AI */}
                                <div className="space-y-3">
                                    <div className="space-y-2">
                                        <KpiBar label="ROAS vs target" actual={adset.roas || 0} target={tRoas} unit="x" />
                                        <KpiBar label="CPA vs límite"  actual={adset.cpa  || 0} target={tCpa}  unit="$" inverted />
                                        <KpiBar label="CTR vs mínimo"  actual={adset.ctr  || 0} target={tCtr}  unit="%" />
                                    </div>
                                    <div className="grid grid-cols-4 gap-2">
                                        {[
                                            { l: "Impr.",  v: (adset.impressions || 0).toLocaleString(),  c: "text-white" },
                                            { l: "Clics",  v: (adset.clicks      || 0).toLocaleString(),  c: "text-blue-400" },
                                            { l: "Conv.",  v: String(adset.conversions || 0),              c: "text-purple-400" },
                                            { l: "CTR",    v: `${(adset.ctr || 0).toFixed(2)}%`,          c: "text-orange-400" },
                                        ].map(m => (
                                            <div key={m.l}>
                                                <p className="text-[5px] font-black text-zinc-700 uppercase tracking-widest">{m.l}</p>
                                                <p className={`text-[8px] font-black ${m.c}`}>{m.v}</p>
                                            </div>
                                        ))}
                                    </div>
                                    {asAlerts.length > 0 && (
                                        <div className="space-y-1">
                                            <p className="text-[5px] font-black text-purple-500 uppercase tracking-widest flex items-center gap-1">
                                                <Brain size={7} /> Sugerencias IA
                                            </p>
                                            {asAlerts.map(a => <AlertBadge key={a.id} alert={a} />)}
                                        </div>
                                    )}
                                </div>

                                {/* RIGHT — creative thumbnails → open AssetModal (same as Ad Winners) */}
                                <div className="space-y-1.5">
                                    <p className="text-[5px] font-black text-zinc-700 uppercase tracking-widest">Ads</p>
                                    <div className="flex flex-col gap-2">
                                        {(() => {
                                            const creatives: any[] = [];
                                            for (const pl of (adset.platforms || [])) {
                                                for (const cr of (pl.creatives || [])) {
                                                    creatives.push(cr);
                                                }
                                            }
                                            if (!creatives.length) {
                                                return <p className="text-[6px] text-zinc-700 italic">Sin creativos</p>;
                                            }
                                            const imgCrs = creatives.filter(cr => cr.image);
                                            const txtCrs = creatives.filter(cr => !cr.image);
                                            if (imgCrs.length) {
                                                return imgCrs.slice(0, 3).map((cr, i) => (
                                                    <button key={i} title={cr.name}
                                                        onClick={() => setActiveCreative({
                                                            id: cr.id, label: cr.name, name: cr.name,
                                                            platform: cr.platform || adset.name,
                                                            format: cr.format || "Image",
                                                            roas: cr.roas || adset.roas || 0,
                                                            ctr: cr.ctr || adset.ctr || 0,
                                                            spend: cr.spend || 0,
                                                            conversions: cr.conversions || 0,
                                                            status: cr.status || "testing",
                                                            url: cr.image,
                                                            image_url: cr.image,
                                                            message: cr.bodyCopy || cr.headline || "",
                                                        })}
                                                        className="relative group rounded-xl overflow-hidden border border-white/5 hover:border-purple-500/40 transition-all w-full">
                                                        <img src={cr.image} alt={cr.name}
                                                            onError={e => { (e.target as HTMLImageElement).parentElement!.style.display = "none"; }}
                                                            className="w-full aspect-video object-cover" />
                                                        <div className="absolute inset-0 bg-black/0 group-hover:bg-purple-900/30 transition-all flex items-center justify-center">
                                                            <Sparkles size={12} className="opacity-0 group-hover:opacity-100 text-purple-300 transition-all" />
                                                        </div>
                                                        {cr.format && <span className="absolute bottom-1 left-1 text-[5px] font-black bg-black/70 text-white px-1 py-0.5 rounded">{cr.format}</span>}
                                                        <span className="absolute bottom-1 right-1 text-[5px] font-black bg-purple-900/80 text-purple-200 px-1 py-0.5 rounded">Ver →</span>
                                                    </button>
                                                ));
                                            }
                                            // Text ads (Google Search) — open AssetModal adapted
                                            return txtCrs.slice(0, 2).map((cr, i) => (
                                                <button key={i}
                                                    onClick={() => setActiveCreative({
                                                        id: cr.id, label: cr.name, name: cr.name,
                                                        platform: cr.platform || "Google",
                                                        format: "Text Ad",
                                                        roas: cr.roas || 0,
                                                        ctr: cr.ctr || 0,
                                                        spend: 0, conversions: 0,
                                                        status: cr.status || "testing",
                                                        url: "", image_url: "",
                                                        message: (cr.headlines || [])[0] || cr.headline || "",
                                                    })}
                                                    className="p-2.5 text-left rounded-xl bg-blue-900/15 border border-blue-800/20 hover:border-blue-500/40 transition-all w-full">
                                                    <p className="text-[8px] font-black text-blue-300 line-clamp-2 leading-tight">{(cr.headlines || [])[0] || cr.headline}</p>
                                                    <p className="text-[6px] text-zinc-600 line-clamp-1 mt-1">{(cr.descriptions || [])[0] || cr.bodyCopy}</p>
                                                    <p className="text-[5px] text-purple-500 font-black mt-1">Ver detalles →</p>
                                                </button>
                                            ));
                                        })()}
                                    </div>
                                </div>

                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

        {/* AssetModal — same experience as Ad Winners */}
        <AnimatePresence>
            {activeCreative && (
                <AssetModal
                    asset={activeCreative}
                    color="#8b5cf6"
                    onClose={() => setActiveCreative(null)}
                />
            )}
        </AnimatePresence>
        </div>
    );
}

// ── Campaign drilldown card ───────────────────────────────────────────────────
function CampaignCard({ campaign, kpi, alerts, initialCampaignId, initialAdSetId }: { campaign: any; kpi: any; alerts: AIAlert[]; initialCampaignId?: string | null; initialAdSetId?: string | null }) {
    const [expanded, setExpanded] = useState(campaign.id === initialCampaignId);
    const cardRef = useRef<HTMLDivElement>(null);
    const tRoas = kpi?.targetRoas || 4;
    const tCpa  = kpi?.targetCpa  || 50;
    const tCtr  = kpi?.minCtr     || 1.5;
    const r  = Math.min(1, (campaign.roas || 0) / tRoas);
    const cp = (campaign.cpa || 0) > 0 ? Math.min(1, tCpa / campaign.cpa) : 0.5;
    const ct = Math.min(1, (campaign.ctr || 0) / tCtr);
    const health = Math.round(((r + cp + ct) / 3) * 100);
    const hColor = health >= 75 ? "#10b981" : health >= 50 ? "#f59e0b" : "#f43f5e";
    const hText  = health >= 75 ? "text-emerald-400" : health >= 50 ? "text-amber-400" : "text-rose-400";
    const campAlerts = alerts.filter(a => a.campaignId === campaign.id);
    const critCount = campAlerts.filter(a => a.severity === "critical").length;
    const warnCount = campAlerts.filter(a => a.severity === "warning").length;
    const adsets: any[] = campaign.adSets || [];

    useEffect(() => {
        if (campaign.id === initialCampaignId && cardRef.current) {
            const t = setTimeout(() =>
                cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
            return () => clearTimeout(t);
        }
    }, [campaign.id, initialCampaignId]);

    return (
        <motion.div ref={cardRef as any} layout className="rounded-2xl border border-white/5 overflow-hidden"
            style={{ background: "rgba(10,10,14,0.9)" }}>
            {/* Header — always visible */}
            <button onClick={() => setExpanded(e => !e)}
                className="w-full flex items-center gap-3 p-4 hover:bg-white/[0.02] transition-all text-left">
                <ChevronDown size={14} className={`text-zinc-500 transition-transform flex-shrink-0 ${expanded ? "" : "-rotate-90"}`} />

                {/* Creative thumbnails — from real creative data (adSets → platforms → creatives[].image) */}
                {(() => {
                    // Collect image URLs from all creatives across all adsets
                    const images: string[] = [];
                    for (const as of (campaign.adSets || [])) {
                        for (const pl of (as.platforms || [])) {
                            for (const cr of (pl.creatives || [])) {
                                if (cr.image) images.push(cr.image);
                            }
                        }
                    }
                    // Deduplicate and take first 3
                    const thumbs = Array.from(new Set(images)).slice(0, 3);

                    if (!thumbs.length) {
                        // Fallback: colored platform initial (Google Search = text ads, no image)
                        const plat = (campaign.platform || "M")[0].toUpperCase();
                        const colors: Record<string, string> = { F: "bg-blue-600/30", I: "bg-pink-600/30", G: "bg-red-600/30", T: "bg-sky-600/30" };
                        return (
                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[8px] font-black text-white flex-shrink-0 ${colors[plat] || "bg-zinc-800"}`}>
                                {plat}
                            </div>
                        );
                    }
                    return (
                        <div className="flex -space-x-1.5 flex-shrink-0">
                            {thumbs.map((src, i) => (
                                <img key={i} src={src} alt=""
                                    onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
                                    className="w-8 h-8 rounded-lg object-cover border-2 border-black/60 flex-shrink-0" />
                            ))}
                        </div>
                    );
                })()}

                {/* Name + platform */}
                <div className="flex-1 min-w-0">
                    <p className="text-[9px] font-black text-white uppercase tracking-wide truncate">{campaign.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-[6px] text-zinc-600 font-bold">{campaign.platform}</p>
                        {critCount > 0 && <span className="text-[5px] font-black px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400">{critCount} críti{critCount === 1 ? "ca" : "cas"}</span>}
                        {warnCount > 0 && <span className="text-[5px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400">{warnCount} alerta{warnCount !== 1 ? "s" : ""}</span>}
                    </div>
                </div>


                {/* Quick metrics */}
                <div className="flex items-center gap-4 flex-shrink-0">
                    <div className="text-right">
                        <p className="text-[5px] text-zinc-700 uppercase font-black tracking-widest">Gasto</p>
                        <p className="text-[9px] font-black text-white">${(campaign.spend || 0).toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-[5px] text-zinc-700 uppercase font-black tracking-widest">ROAS</p>
                        <p className={`text-[9px] font-black ${(campaign.roas || 0) >= tRoas ? "text-emerald-400" : "text-amber-400"}`}>{(campaign.roas || 0).toFixed(1)}x</p>
                    </div>
                    <div className="text-right">
                        <p className="text-[5px] text-zinc-700 uppercase font-black tracking-widest">Salud</p>
                        <p className={`text-sm font-black leading-none ${hText}`}>{health}%</p>
                    </div>
                    <svg className="w-7 h-7 -rotate-90 flex-shrink-0" viewBox="0 0 32 32">
                        <circle cx="16" cy="16" r="12" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="3" />
                        <circle cx="16" cy="16" r="12" fill="none" stroke={hColor}
                            strokeWidth="3" strokeDasharray={`${(health / 100) * 75.4} 75.4`} strokeLinecap="round" />
                    </svg>
                </div>
            </button>

            {/* Expanded drilldown */}
            <AnimatePresence>
                {expanded && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <div className="px-4 pb-4 border-t border-white/5 pt-4 space-y-4">
                            <div className="space-y-1.5 max-w-xs">
                                <p className="text-[7px] font-black text-zinc-600 uppercase tracking-widest">KPIs de Campaña</p>
                                {((campaign.objective || "SALES").toUpperCase() === "SALES" ||
                                  (campaign.objective || "").toUpperCase() === "LEAD_GENERATION") && (
                                    <KpiBar label="ROAS vs target" actual={campaign.roas || 0} target={tRoas} unit="x" />
                                )}
                                <KpiBar label="CPA vs límite"  actual={campaign.cpa || 0} target={tCpa} unit="$" inverted />
                                <KpiBar label="CTR vs mínimo"  actual={campaign.ctr || 0} target={tCtr} unit="%" />
                            </div>

                            {/* Full-width metrics grid */}
                            <div className="grid grid-cols-4 gap-2 p-2.5 rounded-xl bg-white/[0.02] border border-white/5">
                                {[
                                    { l: "Gasto",     v: `$${(campaign.spend       || 0).toLocaleString()}`, c: "text-white" },
                                    { l: "Ingresos",  v: `$${(campaign.revenue     || 0).toLocaleString()}`, c: "text-emerald-400" },
                                    { l: "Conv.",     v: String(campaign.conversions || 0),                   c: "text-blue-400" },
                                    { l: "Impr.",     v: (campaign.impressions || 0).toLocaleString(),        c: "text-purple-400" },
                                    { l: "CPA",       v: `$${(campaign.cpa     || 0).toFixed(0)}`,           c: "text-rose-400" },
                                    { l: "ROAS",      v: `${(campaign.roas     || 0).toFixed(1)}x`,          c: "text-emerald-400" },
                                    { l: "CTR",       v: `${(campaign.ctr      || 0).toFixed(2)}%`,          c: "text-orange-400" },
                                    { l: "Clicks",    v: (campaign.clicks      || 0).toLocaleString(),        c: "text-sky-400" },
                                ].map(m => (
                                    <div key={m.l}>
                                        <p className="text-[7px] font-black text-zinc-600 uppercase tracking-widest">{m.l}</p>
                                        <p className={`text-[10px] font-black ${m.c}`}>{m.v}</p>
                                    </div>
                                ))}
                            </div>

                            {/* AI alerts */}
                            {campAlerts.filter(a => a.severity !== "success").length > 0 && (
                                <div className="space-y-1.5">
                                    <p className="text-[7px] font-black text-purple-500 uppercase tracking-widest flex items-center gap-1">
                                        <Sparkles size={8} /> Alertas IA
                                    </p>
                                    {campAlerts.filter(a => a.severity !== "success").map(a => (
                                        <AlertBadge key={a.id} alert={a} />
                                    ))}
                                </div>
                            )}

                            {/* Discuss with AI */}
                            <button
                                onClick={() => window.dispatchEvent(new CustomEvent("nanoai:assistant:discuss", {
                                    detail: {
                                        alert: {
                                            title: `Analizar campaña: ${campaign.name || campaign.id}`,
                                            text: `ROAS: ${(campaign.roas || 0).toFixed(1)}x (objetivo ${tRoas}x) · CPA: $${(campaign.cpa || 0).toFixed(0)} (límite $${tCpa}) · CTR: ${(campaign.ctr || 0).toFixed(2)}% · Gasto: $${(campaign.spend || 0).toLocaleString()}. ${campAlerts.length > 0 ? `Alertas activas: ${campAlerts.map(a => a.title || a.text).join(", ")}` : "Sin alertas críticas."}`,
                                            campaignId: campaign.id,
                                        }
                                    }
                                }))}
                                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 hover:border-purple-500/40 text-purple-400 text-[8px] font-black uppercase tracking-widest transition-all w-fit"
                            >
                                <Sparkles size={9} />
                                Discutir con IA
                            </button>

                            {/* AdSet rows */}
                            {adsets.length > 0 && (
                                <div className="space-y-2 pt-2 border-t border-white/5">
                                    <p className="text-[6px] font-black text-zinc-500 uppercase tracking-widest">AdGroups ({adsets.length})</p>
                                    {adsets.map(as => (
                                        <AdSetRow key={as.id} adset={as} kpi={kpi} campaignAlerts={campAlerts}
                                            initialOpen={!!initialAdSetId && as.id === initialAdSetId} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

// ── Alert card (global panel) — same style as dashboard ──────────────────────
function AlertCard({ alert }: { alert: AIAlert }) {
    const Icon = ICON_MAP[alert.icon] || Zap;
    const bg = alert.severity === "critical" ? "bg-rose-500/5 border-rose-500/15 hover:border-rose-500/30"
             : alert.severity === "warning"   ? "bg-amber-500/5 border-amber-500/15 hover:border-amber-500/30"
             :                                  "bg-emerald-500/5 border-emerald-500/15 hover:border-emerald-500/30";
    const needsCreative = alert.text.toLowerCase().includes("creativo") || alert.text.toLowerCase().includes("hook");
    return (
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
            className={`flex gap-3 p-4 rounded-2xl border cursor-pointer transition-all active:scale-[0.98] group ${bg}`}
            onClick={() => window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "kpi", campaignId: alert.campaignId } }))}>
            <div className={`flex-shrink-0 w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center group-hover:bg-white/10 ${alert.color}`}>
                <Icon size={15} />
            </div>
            <div className="min-w-0 flex flex-col gap-1 flex-1">
                <div className="flex items-start justify-between gap-2">
                    <h4 className="text-[9px] font-black text-white uppercase italic group-hover:text-amber-300 transition-colors tracking-tight line-clamp-1">{alert.title}</h4>
                    <span className={`text-[6px] font-black uppercase px-1.5 py-0.5 rounded flex-shrink-0
                        ${alert.severity === "critical" ? "bg-rose-500/20 text-rose-400" : alert.severity === "warning" ? "bg-amber-500/20 text-amber-400" : "bg-emerald-500/20 text-emerald-400"}`}>
                        {alert.severity === "success" ? "✓ ok" : alert.severity}
                    </span>
                </div>
                <p className="text-[8px] text-zinc-400 leading-relaxed line-clamp-2">{alert.text}</p>
                <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[6px] text-zinc-600 uppercase tracking-widest flex items-center gap-1"><ArrowUpRight size={7} />Ver en Rendimiento</span>
                    {needsCreative && (
                        <button onClick={e => { e.stopPropagation(); window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "create", winner: { id: `brief_${alert.campaignId}`, brief: alert.text, label: alert.campaignName || alert.title, platform: alert.platform } } })); }}
                            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-500/15 border border-purple-500/20 text-purple-300 text-[5px] font-black uppercase tracking-widest hover:bg-purple-600/30 transition-all">
                            <Palette size={6} /> Crear variación
                        </button>
                    )}
                </div>
            </div>
        </motion.div>
    );
}

// ── Main View ─────────────────────────────────────────────────────────────────
export default function PerformanceView({ initialCampaignId, initialAdSetId }: { initialCampaignId?: string | null; initialAdSetId?: string | null } = {}) {
    const { activeClient } = useWorkspace();
    const { alerts, loading } = useAIAlerts();
    const [activeNetwork, setActiveNetwork] = useState("all");

    const kpi = activeClient?.kpiConfig;


    const grouped = useMemo(() => {
        if (!activeClient?.campaigns) return {};
        const nets = NET_MAP[activeNetwork.toLowerCase()] || [];
        const filtered = activeNetwork === "all"
            ? activeClient.campaigns
            : activeClient.campaigns.filter(c => nets.some(n => (c.platform || "").toLowerCase().includes(n)));
        return filtered.reduce((acc: Record<string, any[]>, c) => {
            const key = (c.objective || "SALES").toUpperCase();
            if (!acc[key]) acc[key] = [];
            acc[key].push(c);
            return acc;
        }, {});
    }, [activeClient?.campaigns, activeNetwork]);

    const summary = useMemo(() => ({
        critical: alerts.filter(a => a.severity === "critical").length,
        warning:  alerts.filter(a => a.severity === "warning").length,
        ok:       alerts.filter(a => a.severity === "success").length,
    }), [alerts]);

    if (!activeClient) return null;

    return (
        <div className="space-y-6 pb-20">
            {/* Header */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3">
                <div>
                    <h2 className="text-[9px] font-black uppercase tracking-[0.4em] text-zinc-500 flex items-center gap-2">
                        <Brain size={10} className="text-purple-400" /> Rendimiento e IA
                    </h2>
                    <p className="text-white font-black text-lg tracking-tight mt-0.5">{activeClient.name}</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    {[
                        { l: "Críticas",   v: summary.critical, c: summary.critical > 0 ? "text-rose-400" : "text-zinc-600" },
                        { l: "Alertas",    v: summary.warning,  c: summary.warning  > 0 ? "text-amber-400" : "text-zinc-600" },
                        { l: "En forma",   v: summary.ok,       c: "text-emerald-400" },
                        { l: "ROAS target",v: `${kpi?.targetRoas || 4}x`, c: "text-emerald-400" },
                        { l: "CPA límite", v: `$${kpi?.targetCpa || 50}`, c: "text-blue-400" },
                        { l: "CTR mín.",   v: `${kpi?.minCtr || 1.5}%`,  c: "text-orange-400" },
                    ].map(p => (
                        <div key={p.l} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-900/40 border border-white/5">
                            <span className="text-[6px] font-black text-zinc-600 uppercase tracking-widest">{p.l}</span>
                            <span className={`text-[9px] font-black ${p.c}`}>{String(p.v)}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Network filter */}
            <div className="flex items-center gap-1 p-1 rounded-2xl bg-zinc-900/40 border border-white/5 self-start">
                {["all", "Meta", "Google", "TikTok"].map(net => (
                    <button key={net} onClick={() => setActiveNetwork(net)}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all
                            ${activeNetwork === net ? "bg-white text-black shadow-lg" : "text-zinc-500 hover:text-white"}`}>
                        {net === "all" ? "Todos" : net}
                    </button>
                ))}
            </div>

            {/* ── Pillars + Campaign drilldown cards ── */}
            {PILLARS.map(pillar => {
                const camps = grouped[pillar.key] || [];
                if (!camps.length) return null;
                const Icon = pillar.icon;
                const avgRoas    = camps.reduce((s, c) => s + (c.roas || 0), 0) / camps.length;
                const avgCpa     = camps.reduce((s, c) => s + (c.cpa  || 0), 0) / camps.length;
                const totalSpend = camps.reduce((s, c) => s + (c.spend || 0), 0);
                return (
                    <div key={pillar.key} className="space-y-3">
                        <div className={`flex items-center justify-between p-3 rounded-2xl border ${pillar.border} ${pillar.bg}`}>
                            <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center bg-white/5 border ${pillar.border}`}>
                                    <Icon size={14} className={pillar.text} />
                                </div>
                                <div>
                                    <p className={`text-[10px] font-black uppercase tracking-widest ${pillar.text}`}>{pillar.label}</p>
                                    <p className="text-[7px] text-zinc-600">{camps.length} campaña{camps.length !== 1 ? "s" : ""}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                {(pillar.key === "SALES" || pillar.key === "LEAD_GENERATION") && (
                                    <div className="text-right">
                                        <p className="text-[5px] font-black text-zinc-700 uppercase tracking-widest">ROAS prom.</p>
                                        <p className={`text-xs font-black ${avgRoas >= (kpi?.targetRoas || 4) ? "text-emerald-400" : "text-amber-400"}`}>{avgRoas.toFixed(1)}x / {kpi?.targetRoas || 4}x</p>
                                    </div>
                                )}
                                <div className="text-right">
                                    <p className="text-[5px] font-black text-zinc-700 uppercase tracking-widest">CPA prom.</p>
                                    <p className={`text-xs font-black ${avgCpa <= (kpi?.targetCpa || 50) ? "text-emerald-400" : "text-rose-400"}`}>${avgCpa.toFixed(0)} / ${kpi?.targetCpa || 50}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[5px] font-black text-zinc-700 uppercase tracking-widest">Gasto</p>
                                    <p className="text-xs font-black text-white">${totalSpend.toLocaleString()}</p>
                                </div>
                            </div>
                        </div>

                        {/* Campaign cards — click to expand drilldown */}
                        <div className="space-y-2 pl-2">
                            {camps.map(c => (
                                <CampaignCard key={c.id} campaign={c} kpi={kpi} alerts={alerts}
                                    initialCampaignId={initialCampaignId}
                                    initialAdSetId={initialAdSetId} />
                            ))}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
