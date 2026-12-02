"use client";
// Force TS re-evaluation after context update

import { useState, useMemo, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import {
    TrendingUp, ChevronRight, Layers, Globe,
    Image as ImageIcon, Video, Megaphone,
    Target, Users, MousePointer2, ShoppingCart,
    CheckCircle, RefreshCw, Sparkles, ArrowLeft,
    CheckCircle2, PenTool, Edit3, ArrowUpRight, 
    PieChart, Activity, DollarSign, Eye, AlertTriangle,
    Zap, Command, Shield, LayoutGrid, List, Filter,
    Download, Facebook, Instagram, Linkedin, Globe2, Share2,
    Pause, Play, X, Award, MessageCircle, Bookmark, ExternalLink, Heart
} from "lucide-react";
import dynamic from 'next/dynamic';
import { SovereignEngine } from "@/lib/sovereignEngine";

const VisualLabEditor = dynamic(
    () => import("@/components/imaginaria/components/VisualLabEditor"),
    { ssr: false }
);

// ─── Status Config ──────────────────────────────────────────────────────────

const STATUS_CFG: Record<string, { labelKey: string; color: string; bg: string; border: string }> = {
    active: { labelKey: "activeStatus", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
    paused: { labelKey: "pausedStatus", color: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/20" },
    scheduled: { labelKey: "scheduledStatus", color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
    completed: { labelKey: "completedStatus", color: "text-zinc-500", bg: "bg-zinc-500/10", border: "border-zinc-500/20" },
};

const OBJ_CFG: Record<string, { labelKey: string; icon: any; color: string; metrics: any[] }> = {
    SALES: { 
        labelKey: "sales", icon: ShoppingCart, color: "#10b981",
        metrics: [
            { id: 'daily_budget',labelKey: 'dailyBudget', min: 10,  max: 5000, step: 10,  unit: '$',  color: 'text-purple-400',  accent: 'accent-purple-500',  def: 500,  apiOp: true  },
            { id: 'bid_amount',  labelKey: 'bidCap',      min: 0.5, max: 50,   step: 0.5, unit: '$',  color: 'text-rose-400',    accent: 'accent-rose-500',    def: 5,    apiOp: true  },
            { id: 'roas',        labelKey: 'roasTarget',  min: 1,   max: 10,   step: 0.1, unit: 'x',  color: 'text-emerald-400', accent: 'accent-emerald-500', def: 5.2,  apiOp: false },
            { id: 'cpa',         labelKey: 'cpaLimit',    min: 1,   max: 200,  step: 1,   unit: '$',  color: 'text-blue-400',    accent: 'accent-blue-500',    def: 25,   apiOp: false },
            { id: 'conv_rate',   labelKey: 'convRate',    min: 0.1, max: 20,   step: 0.1, unit: '%',  color: 'text-orange-400',  accent: 'accent-orange-500',  def: 2.5,  apiOp: false },
        ]
    },
    LEAD_GENERATION: { 
        labelKey: "prospects", icon: Users, color: "#8b5cf6",
        metrics: [
            { id: 'daily_budget',labelKey: 'dailyBudget', min: 10,  max: 5000, step: 10,  unit: '$',  color: 'text-blue-400',    accent: 'accent-blue-500',    def: 300,  apiOp: true  },
            { id: 'bid_amount',  labelKey: 'cpaBid',      min: 1,   max: 100,  step: 1,   unit: '$',  color: 'text-rose-400',    accent: 'accent-rose-500',    def: 12,   apiOp: true  },
            { id: 'cpl',         labelKey: 'cplTarget',   min: 1,   max: 100,  step: 1,   unit: '$',  color: 'text-purple-400',  accent: 'accent-purple-500',  def: 12,   apiOp: false },
            { id: 'leads',       labelKey: 'dailyVolume', min: 1,   max: 1000, step: 1,   unit: '',   color: 'text-indigo-400',  accent: 'accent-indigo-500',  def: 50,   apiOp: false },
            { id: 'mql_rate',    labelKey: 'mqlQuality',  min: 1,   max: 100,  step: 1,   unit: '%',  color: 'text-emerald-400', accent: 'accent-emerald-500', def: 15,   apiOp: false },
        ]
    },
    OUTBOUND_TRAFFIC: { 
        labelKey: "traffic", icon: MousePointer2, color: "#06b6d4",
        metrics: [
            { id: 'daily_budget',labelKey: 'dailyBudget', min: 10,  max: 5000, step: 10,  unit: '$',  color: 'text-purple-400',  accent: 'accent-purple-500',  def: 200,  apiOp: true  },
            { id: 'bid_amount',  labelKey: 'cpcBid',      min: 0.1, max: 10,   step: 0.1, unit: '$',  color: 'text-rose-400',    accent: 'accent-rose-500',    def: 0.8,  apiOp: true  },
            { id: 'cpc',         labelKey: 'cpcLimit',    min: 0.1, max: 10,   step: 0.1, unit: '$',  color: 'text-sky-400',     accent: 'accent-sky-500',     def: 1.2,  apiOp: false },
            { id: 'ctr',         labelKey: 'ctrTarget',   min: 0.5, max: 10,   step: 0.1, unit: '%',  color: 'text-orange-400',  accent: 'accent-orange-500',  def: 2.5,  apiOp: false },
            { id: 'lpv',         labelKey: 'lpvVisits',   min: 10,  max: 10000,step: 10,  unit: '',   color: 'text-emerald-400', accent: 'accent-emerald-500', def: 1200, apiOp: false },
        ]
    },
    AWARENESS: { 
        labelKey: "branding", icon: Megaphone, color: "#f59e0b",
        metrics: [
            { id: 'daily_budget',labelKey: 'dailyBudget', min: 10,  max: 5000, step: 10,  unit: '$',  color: 'text-amber-400',   accent: 'accent-amber-500',   def: 150,  apiOp: true  },
            { id: 'bid_amount',  labelKey: 'cpmBid',      min: 1,   max: 50,   step: 1,   unit: '$',  color: 'text-rose-400',    accent: 'accent-rose-500',    def: 10,   apiOp: true  },
            { id: 'cpm',         labelKey: 'cpmCeiling',  min: 1,   max: 50,   step: 1,   unit: '$',  color: 'text-zinc-400',    accent: 'accent-zinc-500',    def: 15,   apiOp: false },
            { id: 'freq',        labelKey: 'maxFrequency',min: 1,   max: 10,   step: 0.1, unit: '/7d',color: 'text-rose-400',    accent: 'accent-rose-500',    def: 3.0,  apiOp: false },
            { id: 'reach',       labelKey: 'uniqueReach', min: 100, max: 100000,step:100, unit: '',   color: 'text-blue-400',    accent: 'accent-blue-500',    def: 50000,apiOp: false },
        ]
    }
};

// Aliases
(OBJ_CFG as any).sales = OBJ_CFG.SALES;
(OBJ_CFG as any).leads = OBJ_CFG.LEAD_GENERATION;
(OBJ_CFG as any).traffic = OBJ_CFG.OUTBOUND_TRAFFIC;
(OBJ_CFG as any).branding = OBJ_CFG.AWARENESS;

const PLATFORM_ICONS: Record<string, any> = {
    Meta: Facebook, Instagram: Instagram, LinkedIn: Linkedin, TikTok: Share2, Google: Globe2
};

// ─── Components ──────────────────────────────────────────────────────────────

function MetricMini({ label, val, trend, color = "text-white" }: { label: string; val: string; trend?: string, color?: string }) {
    return (
        <div className="space-y-0.5">
            <p className="text-[7px] font-black text-zinc-600 uppercase tracking-widest leading-none">{label}</p>
            <div className="flex items-center gap-1.5">
                <span className={`text-[13px] font-black ${color}`}>{val}</span>
                {trend && <span className="text-[7px] font-black text-emerald-400 leading-none">{trend}</span>}
            </div>
        </div>
    );
}

function fmt(n?: number) {
    if (!n) return "0";
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return n.toLocaleString();
}

function AssetModal({ asset, campaign, onClose }: {
    asset: any; campaign?: any; onClose: () => void;
}) {
    const { t } = useLang();
    const pk = asset.platform?.toLowerCase() || "meta";
    const pc = { color: "#1877f2", emoji: "📘", label: asset.platform || "Ad" };
    
    if (pk.includes("instagram")) { pc.color = "#e1306c"; pc.emoji = "📸"; pc.label = "Instagram"; }
    else if (pk.includes("google")) { pc.color = "#fbbc05"; pc.emoji = "🔍"; pc.label = "Google"; }
    else if (pk.includes("tiktok")) { pc.color = "#ff0050"; pc.emoji = "🎵"; pc.label = "TikTok"; }

    const objKey = campaign?.objective?.toUpperCase() || 'SALES';
    const cfg = OBJ_CFG[objKey] || OBJ_CFG.SALES;
    
    const topMetrics = useMemo(() => {
        let metrics = [
            { label: "ROAS", val: `${(asset.roas || 0).toFixed(1)}x`, color: "text-emerald-400" },
            { label: "CTR", val: `${(asset.ctr || 1.45).toFixed(2)}%`, color: "text-blue-400" },
            { label: t.convLabel || "Convs.", val: fmt(asset.conversions), color: "text-white" }
        ];
        if (objKey === 'LEAD_GENERATION') {
            metrics = [
                { label: "CPL", val: `$${((asset.spend || 0) / (asset.conversions || 1)).toFixed(2)}`, color: "text-purple-400" },
                { label: t.prospects || "Leads", val: fmt(asset.conversions), color: "text-white" },
                { label: "Conv. %", val: `${((asset.conversions || 0) / (asset.impressions || 1000) * 100).toFixed(2)}%`, color: "text-emerald-400" }
            ];
        } else if (objKey === 'OUTBOUND_TRAFFIC') {
            metrics = [
                { label: "CPC", val: `$${((asset.spend || 0) / (asset.impressions * (asset.ctr / 100) || 1)).toFixed(2)}`, color: "text-sky-400" },
                { label: "CTR", val: `${(asset.ctr || 1.45).toFixed(2)}%`, color: "text-blue-400" },
                { label: "Clicks", val: fmt(Math.round(asset.impressions * (asset.ctr / 100))), color: "text-white" }
            ];
        }
        return metrics;
    }, [asset, objKey, t]);

    const handleOptimize = () => {
        const winner = {
            type: "asset", id: asset.id, name: asset.name, platform: asset.platform.toLowerCase(),
            format: asset.format || "Image", roas: asset.roas || 0, ctr: asset.ctr || 0,
            spend: asset.spend || 0, conversions: asset.conversions || 0,
            imageUrl: asset.image, message: asset.feedback || "",
            campaignId: campaign?.id
        };
        try { sessionStorage.setItem("nanoai_pipeline_winner", JSON.stringify(winner)); } catch { }
        onClose();
        window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "create", winner } }));
    };

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[2000] flex items-center justify-center p-6 md:p-12"
            style={{ background: "rgba(0,0,0,0.9)", backdropFilter: "blur(20px)" }}
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
                onClick={e => e.stopPropagation()}
                className="w-full max-w-4xl h-full max-h-[85vh] rounded-[2.5rem] overflow-hidden grid grid-cols-1 md:grid-cols-[1.1fr_1fr] shadow-[0_0_80px_rgba(0,0,0,0.8)] border border-white/10"
                style={{ background: "#0a0a0f" }}
            >
                <div className="relative h-full overflow-hidden bg-zinc-950 flex items-center justify-center p-4">
                    <img src={asset.image && !asset.image.startsWith('http') && !asset.image.startsWith('/') ? `/assets/${asset.image}` : asset.image} alt={asset.name} className="w-full h-full object-contain rounded-2xl" />
                    <div className="absolute top-6 left-6">
                        <div className="px-3 py-1.5 rounded-xl text-[9px] font-black text-white flex items-center gap-2 shadow-2xl border border-white/10" style={{ background: `${pc.color}cc`, backdropFilter: "blur(10px)" }}>
                            <span>{pc.emoji} {pc.label}</span>
                        </div>
                    </div>
                </div>

                <div className="p-8 flex flex-col gap-6 overflow-y-auto custom-scrollbar text-left bg-black/40 border-l border-white/5">
                    <div className="space-y-3">
                        <div className="flex items-start justify-between">
                            <div className="space-y-1 flex-1 min-w-0 pr-4">
                                <h3 className="text-white font-black text-lg tracking-tighter leading-tight italic uppercase">{asset.name}</h3>
                                <div className="flex items-center gap-2 text-[7px] font-black text-zinc-500 uppercase tracking-widest truncate">
                                    <span className="text-blue-400">{campaign?.name}</span>
                                    <span>•</span>
                                    <span className="text-zinc-700">{(t as any)[cfg.labelKey] || cfg.labelKey}</span>
                                </div>
                            </div>
                            <button onClick={onClose} className="p-2 rounded-full bg-white/5 text-zinc-600 hover:text-white transition-all"><X size={16} /></button>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            {topMetrics.map((m, i) => (
                                <div key={i} className="p-4 rounded-2xl bg-zinc-900 border border-white/5 flex flex-col items-center">
                                    <p className={`text-lg font-black ${m.color} tracking-tighter`}>{m.val}</p>
                                    <p className="text-[6px] text-zinc-700 uppercase font-black tracking-widest mt-1">{m.label}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-3">
                        <h5 className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">{t.investmentAudit}</h5>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center gap-3">
                                <DollarSign size={14} className="text-purple-400" />
                                <div><p className="text-sm font-black text-white">${fmt(asset.spend)}</p><p className="text-[6px] font-bold text-zinc-600 uppercase">{t.totalSpend}</p></div>
                            </div>
                            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center gap-3">
                                <Eye size={14} className="text-orange-400" />
                                <div><p className="text-sm font-black text-white">{fmt(asset.impressions || 12400)}</p><p className="text-[6px] font-bold text-zinc-600 uppercase">{t.reach}</p></div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 bg-zinc-900/30 p-5 rounded-3xl border border-white/5">
                        {[
                            { icon: Heart, val: fmt(Math.round((asset.spend || 100) * 1.5)), color: "text-rose-400", label: t.likes },
                            { icon: MessageCircle, val: fmt(Math.round((asset.spend || 100) * 0.1)), color: "text-sky-400", label: t.comms || "Comms" },
                            { icon: Share2, val: fmt(Math.round((asset.spend || 100) * 0.05)), color: "text-emerald-400", label: t.shares },
                        ].map((m, i) => (
                            <div key={i} className="flex flex-col items-center gap-1">
                                <m.icon size={14} className={`${m.color} opacity-60`} />
                                <span className="text-[10px] font-black text-white">{m.val}</span>
                                <span className="text-[5px] text-zinc-700 uppercase font-black">{m.label}</span>
                            </div>
                        ))}
                    </div>

                    {asset.feedback && (
                        <div className="p-5 rounded-2xl bg-blue-600/5 border border-blue-500/10">
                            <p className="text-[7px] font-black text-blue-400 uppercase mb-2">{t.iaAnalysisDna}</p>
                            <p className="text-[10px] text-zinc-400 italic leading-relaxed">"{asset.feedback}"</p>
                        </div>
                    )}

                    <div className="flex gap-3 pt-4 mt-auto">
                        <button onClick={onClose} className="flex-1 py-3 rounded-xl bg-zinc-900 text-zinc-500 text-[9px] font-black uppercase tracking-widest border border-white/5">{t.close}</button>
                        <button onClick={handleOptimize} className="flex-[2] py-3 rounded-xl bg-indigo-600 text-white text-[9px] font-black uppercase tracking-widest shadow-2xl hover:bg-indigo-500 flex items-center justify-center gap-2 group">
                            <Sparkles size={12} className="group-hover:rotate-12 transition-transform" /> {t.createVariation}
                        </button>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
}


function StrategicHealthBadge({ label, score, icon: Icon, color, tip }: { label: string, score: number, icon: any, color: string, tip: string }) {
    return (
        <div className="space-y-1.5 group/health relative">
            <div className="flex justify-between items-center text-[7px] font-black uppercase tracking-widest text-zinc-500">
                <div className="flex items-center gap-1">
                    <Icon size={10} className={color} />
                    <span>{label}</span>
                </div>
                <span className={color}>{score}%</span>
            </div>
            <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${score}%` }} className={`h-full transition-all duration-1000 bg-current ${color.replace('text-', 'bg-')}`} />
            </div>
            {/* Tooltip Tip */}
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-2 bg-zinc-800 border border-white/10 rounded-xl opacity-0 group-hover/health:opacity-100 transition-all pointer-events-none z-50 w-32 shadow-2xl">
                <p className="text-[8px] text-white font-medium leading-tight">{tip}</p>
            </div>
        </div>
    );
}

export default function CampaignsView({ 
    initialCampaignId, 
    initialAdSetId,
    initialAdId,
    interactionId,
    suggestion,
    reasoning,
    onBack,
    onSelectionCleared 
}: { 
    initialCampaignId?: string | null, 
    initialAdSetId?: string | null,
    initialAdId?: string | null,
    interactionId?: number,
    suggestion?: string,
    reasoning?: string,
    onBack?: () => void,
    onSelectionCleared?: () => void 
}) {
    const { activeClient, updateClient, updateCreative, activeWorkspace, syncClientWithApi } = useWorkspace();
    const { lang, t } = useLang();
    const [viewMode, setViewMode] = useState<"grid" | "list" | "platforms" | "drilling">("grid");
    const [activeNetwork, setActiveNetwork] = useState("all");
    const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(initialCampaignId || null);
    const [selectedAdSetId, setSelectedAdSetId] = useState<string | null>(initialAdSetId || null);
    const [showVisualLab, setShowVisualLab] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | undefined>();
    const [isUpdating, setIsUpdating] = useState<string | null>(null);
    const [selectedCreativeAsset, setSelectedCreativeAsset] = useState<any>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [isSyncing, setIsSyncing] = useState(false);
    const [syncSuccess, setSyncSuccess] = useState(false);
    
    // Fixed Top-of-the-Hour synchronization countdown
    const getSecondsToNextHour = () => {
        const now = new Date();
        const next = new Date(now);
        next.setHours(now.getHours() + 1, 0, 0, 0);
        return Math.floor((next.getTime() - now.getTime()) / 1000);
    };
    const [secondsToSync, setSecondsToSync] = useState(getSecondsToNextHour());

    // Auto-drill logic for Intel Stream deep navigation
    useEffect(() => {
        if (initialAdId && activeClient.campaigns) {
            // Find the scrollable container from DashboardLayout
            const mainContainer = document.querySelector('main div.overflow-y-auto');
            if (mainContainer) {
                mainContainer.scrollTo({ top: 0, behavior: 'auto' });
            }
            // Find which campaign and adset this ad belongs to
            for (const camp of activeClient.campaigns) {
                for (const adset of camp.adSets || []) {
                    // Check all platforms in the adset for this creative ID
                    let found = false;
                    for (const plat of adset.platforms || []) {
                        const foundAd = plat.creatives?.find((cr: any) => cr.id === initialAdId);
                        if (foundAd) {
                            setSelectedCampaignId(camp.id);
                            setSelectedAdSetId(adset.id);
                            setSelectedCreativeAsset(foundAd);
                            found = true;
                            break;
                        }
                    }
                    if (found) return; // Exit early if found
                }
            }
        } else if (initialAdSetId && initialCampaignId) {
            setSelectedCampaignId(initialCampaignId);
            setSelectedAdSetId(initialAdSetId);
        } else if (initialCampaignId) {
            setSelectedCampaignId(initialCampaignId);
        }
    }, [initialAdId, initialAdSetId, initialCampaignId, interactionId, activeClient.campaigns]);

    const clientRef = useRef(activeClient);
    useEffect(() => { clientRef.current = activeClient; }, [activeClient]);

    // Hourly Sync Countdown Logic
    useEffect(() => {
        const timer = setInterval(() => {
            setSecondsToSync(prev => {
                if (prev <= 1) {
                    // Auto-trigger sync at the top of the hour
                    SovereignEngine.syncTacticalAdjustments(clientRef.current, {
                        campaigns: clientRef.current.campaigns
                    }).catch(console.error);
                    
                    return getSecondsToNextHour();
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const formatTime = (sec: number) => {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${m}m ${s.toString().padStart(2, '0')}s`;
    };

    const handleSyncTactics = async () => {
        setIsSyncing(true);
        try {
            await SovereignEngine.syncTacticalAdjustments(activeClient, {
                campaigns: activeClient.campaigns
            });
            setSyncSuccess(true);
            setTimeout(() => setSyncSuccess(false), 3000);
        } catch (e) {
            console.error(e);
        } finally {
            setIsSyncing(false);
        }
    };

    const handleUpdateStatus = async (platform: string, objectId: string, currentStatus: string, level: 'campaign' | 'adset' | 'ad') => {
        setIsUpdating(objectId);
        const newStatus = currentStatus === 'active' || currentStatus === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
        const platformKey = platform.toLowerCase();
        const tokens = (activeWorkspace as any)?.platformTokens || {};
        const token = tokens[platformKey] || "DEMO_TOKEN";
        
        const conn = activeClient.apiConnections.find(c => c.service.toLowerCase() === platformKey);
        const customerId = conn?.accountId;

        try {
            await SovereignEngine.updateStatus(platform, objectId, newStatus, token, customerId);
            
            const updatedCampaigns = activeClient.campaigns.map(c => {
                if (level === 'campaign' && c.id === objectId) return { ...c, status: (newStatus === 'ACTIVE' ? 'active' : 'paused') as any };
                
                return {
                    ...c,
                    adSets: c.adSets?.map(as => {
                        if (level === 'adset' && as.id === objectId) return { ...as, status: (newStatus === 'ACTIVE' ? 'active' : 'paused') as any };
                        
                        return {
                            ...as,
                            platforms: as.platforms.map(plat => ({
                                ...plat,
                                creatives: plat.creatives.map(cr => {
                                    if (level === 'ad' && cr.id === objectId) return { ...cr, status: (newStatus === 'ACTIVE' ? 'active' : 'paused') as any };
                                    return cr;
                                })
                            }))
                        };
                    })
                };
            });
            
            updateClient({ ...activeClient, campaigns: updatedCampaigns });
        } catch (error) {
            console.error("[Status Update] Failed:", error);
        } finally {
            setIsUpdating(null);
        }
    };

    const handleOptimizeCreative = async (creative: any, campaignId: string, adSetId: string) => {
        try {
            await SovereignEngine.optimizeCreative(activeClient, creative.id, "SCALE_BUDGET");
            updateCreative(activeClient.id, campaignId, adSetId, creative.id, {
                status: "testing",
                feedback: "IA Optimization Triggered: Scaling budget based on performance outliers."
            });
        } catch (error) {
            console.error("[Sovereign Core] Optimization Handshake Failed", error);
        }
    };

    const selectedCampaign = useMemo(() => 
        activeClient.campaigns.find(c => c.id === selectedCampaignId)
    , [activeClient.campaigns, selectedCampaignId]);

    const selectedAdSet = useMemo(() => 
        selectedCampaign?.adSets?.find(as => as.id === selectedAdSetId)
    , [selectedCampaign, selectedAdSetId]);

    const resetSelection = () => {
        setSelectedAdSetId(null);
        setSelectedCampaignId(null);
        if (onSelectionCleared) onSelectionCleared();
    };


    // ── Pillar aliases map (mirrors PILLARS in render) ──────────────────────
    const PILLAR_ALIASES: Record<string, { kpiKey: keyof typeof activeClient.kpiConfig | string; aliases: string[] }> = {
        roas:  { kpiKey: 'targetRoas',  aliases: ['SALES'] },
        cpa:   { kpiKey: 'targetCpa',   aliases: ['LEAD_GENERATION', 'LEADS'] },
        cpc:   { kpiKey: 'targetCpc',   aliases: ['OUTBOUND_TRAFFIC', 'TRAFFIC'] },
        cpm:   { kpiKey: 'targetCpm',   aliases: ['AWARENESS', 'BRANDING'] },
    };

    // When a single campaign's target changes → recalculate the pillar average (NO sync here — sync fires on pointer up)
    const recalcPillarKpi = (updatedCampaigns: typeof activeClient.campaigns, changedField: string) => {
        const entry = PILLAR_ALIASES[changedField];
        if (!entry) return updatedCampaigns;
        const pillarCamps = updatedCampaigns.filter(c =>
            entry.aliases.includes((c.objective || '').toUpperCase().replace(/-/g, '_'))
        );
        const vals = pillarCamps.map(c => (c as any)[changedField]).filter(Boolean);
        if (!vals.length) { updateClient({ ...activeClient, campaigns: updatedCampaigns }); return updatedCampaigns; }
        const avg = parseFloat((vals.reduce((a: number, b: number) => a + b, 0) / vals.length).toFixed(2));
        updateClient({ 
            ...activeClient, 
            campaigns: updatedCampaigns, 
            kpiConfig: { ...activeClient.kpiConfig, [entry.kpiKey]: avg } as any 
        });
        return updatedCampaigns;
    };

    const backToCampaign = () => {
        setSelectedAdSetId(null);
    };

    return (
        <div className="space-y-8 px-4 pb-20 text-left">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 relative z-20">
                <div className="flex flex-wrap items-center gap-4 min-w-0">
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={selectedCampaignId ? resetSelection : onBack}
                            className="p-3 rounded-2xl bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:border-white/20 transition-all flex items-center gap-2 group shadow-xl"
                        >
                            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                            <span className="text-[10px] font-black uppercase tracking-widest italic whitespace-nowrap">
                                {selectedCampaignId ? t.backToFleet : t.backToDashboard}
                            </span>
                        </button>
                        
                        <div className="h-px w-6 bg-zinc-800 hidden sm:block" />
                        <div className="flex flex-col leading-none">
                            <span className="text-[7px] font-black uppercase tracking-[0.3em] text-zinc-600">
                                {selectedAdSet ? 'Ad Group' : selectedCampaign ? selectedCampaign.platform : t.campaigns}
                            </span>
                            <span className="text-[11px] font-black uppercase tracking-widest text-zinc-300 mt-0.5">
                                {selectedAdSet ? selectedAdSet.name : selectedCampaign ? selectedCampaign.name : t.masterFleet}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex p-1 rounded-xl bg-zinc-900/40 border border-white/5">
                        {["all", "Meta", "Google", "TikTok"].map((net) => (
                            <button
                                key={net}
                                onClick={() => setActiveNetwork(net)}
                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeNetwork === net ? "bg-white text-black shadow-lg" : "text-zinc-500 hover:text-white"}`}
                            >
                                {net}
                            </button>
                        ))}
                    </div>

                    <div className="w-px h-6 bg-white/5 mx-1 hidden md:block" />
                    
                    <button 
                        onClick={() => syncClientWithApi(activeClient)}
                        className="flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500/20 transition-all group shadow-lg"
                    >
                        <RefreshCw size={14} className="group-hover:rotate-180 transition-transform duration-500" />
                        {t.totalSync}
                    </button>
                    
                    <div className="w-px h-6 bg-white/5 mx-1 hidden md:block" />
                    
                    {/* Sync countdown — clean, separate from actions */}
                    <div className="flex flex-col items-center px-3 py-2 rounded-xl bg-zinc-900/40 border border-white/5">
                        <span className="text-[6px] font-black text-zinc-600 uppercase tracking-widest leading-none">{t.nextSync}</span>
                        <span className="text-[12px] font-black text-blue-400 tabular-nums leading-tight">{formatTime(secondsToSync)}</span>
                    </div>
                    {/* Filter + Export actions */}
                    <div className="flex items-center gap-1">
                        <button className="p-2.5 rounded-xl bg-white/5 border border-white/5 text-zinc-500 hover:text-white hover:bg-white/10 transition-all"><Filter size={12} /></button>
                        <button className="p-2.5 rounded-xl bg-white/5 border border-white/5 text-zinc-500 hover:text-white hover:bg-white/10 transition-all"><Download size={12} /></button>
                    </div>
                </div>
            </div>

            {/* ── Objectives + Campaigns grouped by pillar ── */}
            {!selectedCampaignId && activeClient?.kpiConfig && (() => {
                const PILLARS = [
                    {
                        key: 'SALES',
                        aliases: ['sales', 'SALES'],
                        label: 'Performance (Ventas)',
                        subLabel: 'Target ROAS Global',
                        icon: ShoppingCart,
                        color: 'emerald',
                        borderColor: 'border-emerald-500/20',
                        bgColor: 'bg-emerald-500/10',
                        textColor: 'text-emerald-400',
                        field: 'roas',
                        inputEl: (camps: any[]) => (
                            <div className="flex items-center gap-2">
                                <input type="number" step="0.1" min="1" max="15"
                                    value={activeClient.kpiConfig.targetRoas || 4.5}
                                    onChange={e => {
                                        const val = parseFloat(e.target.value);
                                        const updatedCamps = activeClient.campaigns.map(c => camps.find(pc => pc.id === c.id) ? { ...c, roas: val } : c);
                                        updateClient({ ...activeClient, campaigns: updatedCamps, kpiConfig: { ...activeClient.kpiConfig, targetRoas: val } });
                                    }}
                                    onBlur={e => {
                                        const val = parseFloat(e.target.value);
                                        const updatedCamps = activeClient.campaigns.map(c => camps.find(pc => pc.id === c.id) ? { ...c, roas: val } : c);
                                        SovereignEngine.syncTacticalAdjustments(activeClient, { campaigns: updatedCamps }).catch(() => {});
                                    }}
                                    className="w-16 bg-transparent text-3xl font-black text-white focus:outline-none" />
                                <span className="text-emerald-400/50 font-black text-2xl">x</span>
                            </div>
                        ),
                    },
                    {
                        key: 'LEAD_GENERATION',
                        aliases: ['lead_generation', 'LEAD_GENERATION', 'leads', 'LEADS'],
                        label: 'Growth (Leads)',
                        subLabel: 'Target CPA Límite',
                        icon: Users,
                        color: 'blue',
                        borderColor: 'border-blue-500/20',
                        bgColor: 'bg-blue-500/10',
                        textColor: 'text-blue-400',
                        field: 'cpa',
                        inputEl: (camps: any[]) => (
                            <div className="flex items-center gap-2">
                                <span className="text-blue-400/50 font-black text-2xl">$</span>
                                <input type="number" step="1" min="1" max="1000"
                                    value={activeClient.kpiConfig.targetCpa || 25}
                                    onChange={e => {
                                        const val = parseFloat(e.target.value);
                                        const updatedCamps = activeClient.campaigns.map(c => camps.find(pc => pc.id === c.id) ? { ...c, cpa: val } : c);
                                        updateClient({ ...activeClient, campaigns: updatedCamps, kpiConfig: { ...activeClient.kpiConfig, targetCpa: val } });
                                    }}
                                    onBlur={e => {
                                        const val = parseFloat(e.target.value);
                                        const updatedCamps = activeClient.campaigns.map(c => camps.find(pc => pc.id === c.id) ? { ...c, cpa: val } : c);
                                        SovereignEngine.syncTacticalAdjustments(activeClient, { campaigns: updatedCamps }).catch(() => {});
                                    }}
                                    className="w-20 bg-transparent text-3xl font-black text-white focus:outline-none" />
                            </div>
                        ),
                    },
                    {
                        key: 'OUTBOUND_TRAFFIC',
                        aliases: ['outbound_traffic', 'OUTBOUND_TRAFFIC', 'traffic', 'TRAFFIC'],
                        label: 'Tráfico (Engagement)',
                        subLabel: 'Target CPC Máximo',
                        icon: MousePointer2,
                        color: 'fuchsia',
                        borderColor: 'border-fuchsia-500/20',
                        bgColor: 'bg-fuchsia-500/10',
                        textColor: 'text-fuchsia-400',
                        field: 'cpc',
                        inputEl: (camps: any[]) => (
                            <div className="flex items-center gap-2">
                                <span className="text-fuchsia-400/50 font-black text-2xl">$</span>
                                <input type="number" step="0.1" min="0.1" max="10"
                                    value={(activeClient.kpiConfig as any).targetCpc || 0.5}
                                    onChange={e => {
                                        const val = parseFloat(e.target.value);
                                        const updatedCamps = activeClient.campaigns.map(c => camps.find(pc => pc.id === c.id) ? { ...c, cpc: val } : c);
                                        updateClient({ ...activeClient, campaigns: updatedCamps, kpiConfig: { ...activeClient.kpiConfig, targetCpc: val } as any });
                                    }}
                                    onBlur={e => {
                                        const val = parseFloat(e.target.value);
                                        const updatedCamps = activeClient.campaigns.map(c => camps.find(pc => pc.id === c.id) ? { ...c, cpc: val } : c);
                                        SovereignEngine.syncTacticalAdjustments(activeClient, { campaigns: updatedCamps }).catch(() => {});
                                    }}
                                    className="w-16 bg-transparent text-3xl font-black text-white focus:outline-none" />
                            </div>
                        ),
                    },
                    {
                        key: 'AWARENESS',
                        aliases: ['awareness', 'AWARENESS', 'branding', 'BRANDING'],
                        label: 'Branding (Recall)',
                        subLabel: 'Target CPM Límite',
                        icon: Globe,
                        color: 'amber',
                        borderColor: 'border-amber-500/20',
                        bgColor: 'bg-amber-500/10',
                        textColor: 'text-amber-400',
                        field: 'cpm',
                        inputEl: (camps: any[]) => (
                            <div className="flex items-center gap-2">
                                <span className="text-amber-400/50 font-black text-2xl">$</span>
                                <input type="number" step="0.1" min="1" max="50"
                                    value={(activeClient.kpiConfig as any).targetCpm || 3.0}
                                    onChange={e => {
                                        const val = parseFloat(e.target.value);
                                        const updatedCamps = activeClient.campaigns.map(c => camps.find(pc => pc.id === c.id) ? { ...c, cpm: val } : c);
                                        updateClient({ ...activeClient, campaigns: updatedCamps, kpiConfig: { ...activeClient.kpiConfig, targetCpm: val } as any });
                                    }}
                                    onBlur={e => {
                                        const val = parseFloat(e.target.value);
                                        const updatedCamps = activeClient.campaigns.map(c => camps.find(pc => pc.id === c.id) ? { ...c, cpm: val } : c);
                                        SovereignEngine.syncTacticalAdjustments(activeClient, { campaigns: updatedCamps }).catch(() => {});
                                    }}
                                    className="w-16 bg-transparent text-3xl font-black text-white focus:outline-none" />
                            </div>
                        ),
                    },
                ];

                return (
                    <div className="space-y-6 relative z-20">
                        {PILLARS.map(pillar => {
                            const pillarCamps = activeClient.campaigns.filter(c => {
                                const obj = (c.objective || '').toUpperCase().replace(/-/g, '_');
                                return pillar.aliases.map(a => a.toUpperCase()).includes(obj);
                            }).filter(c => {
                                if (activeNetwork === 'all') return true;
                                const plat = (c.platform || '').toLowerCase();
                                const net = activeNetwork.toLowerCase();
                                if (net === 'meta') return plat.includes('meta') || plat.includes('facebook') || plat.includes('instagram') || plat === 'fb' || plat === 'ig';
                                if (net === 'google') return plat.includes('google') || plat === 'adwords';
                                if (net === 'tiktok') return plat.includes('tiktok') || plat === 'tt';
                                return plat.includes(net);
                            });

                            const PillarIcon = pillar.icon;
                            const obj = OBJ_CFG[pillar.key] || OBJ_CFG.SALES;

                            return (
                                <motion.div
                                    key={pillar.key}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`rounded-[2rem] border ${pillar.borderColor} overflow-hidden`}
                                    style={{ background: 'rgba(10,10,15,0.6)', backdropFilter: 'blur(12px)' }}
                                >
                                    {/* ── Objective Header ── */}
                                    <div className={`flex items-center justify-between p-5 pb-4 ${pillar.bgColor} border-b ${pillar.borderColor}`}>
                                        <div>
                                            <span className={`text-[10px] font-black uppercase tracking-widest flex items-center gap-2 mb-1 ${pillar.textColor}`}>
                                                <PillarIcon size={14} />
                                                {pillar.label}
                                            </span>
                                            <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">{pillar.subLabel}</p>
                                        </div>
                                        {pillar.inputEl(pillarCamps)}
                                    </div>

                                    {/* ── Campaigns Row ── */}
                                    {pillarCamps.length > 0 ? (
                                        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                                            {pillarCamps.map(camp => {
                                                const st = STATUS_CFG[camp.status] || STATUS_CFG.active;
                                                const PlatIcon = PLATFORM_ICONS[camp.platform] || Globe;
                                                return (
                                                    <motion.div
                                                        key={camp.id}
                                                        layoutId={camp.id}
                                                        onClick={() => setSelectedCampaignId(camp.id)}
                                                        whileHover={{ y: -2 }}
                                                        className={`p-4 rounded-[1.5rem] bg-zinc-900/60 border transition-all cursor-pointer group relative overflow-hidden flex flex-col justify-between ${camp.id === initialCampaignId ? 'ring-1 ring-purple-500/50 border-purple-500/30' : `border-white/5 hover:${pillar.borderColor}`}`}
                                                    >
                                                        {camp.id === initialCampaignId && suggestion && (
                                                            <div className="absolute top-0 left-0 right-0 py-1.5 px-4 bg-purple-600 flex items-center gap-2 z-10">
                                                                <Zap size={9} className="text-white fill-current animate-pulse" />
                                                                <span className="text-[7px] font-black text-white uppercase tracking-widest truncate">{suggestion}</span>
                                                            </div>
                                                        )}
                                                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
                                                            <obj.icon size={60} style={{ color: obj.color }} />
                                                        </div>

                                                        <div className="space-y-3">
                                                            <div className="flex items-center justify-between">
                                                                <div className={`p-1.5 rounded-lg ${st.bg} ${st.color}`}>
                                                                    <PlatIcon size={12} />
                                                                </div>
                                                                <span className={`text-[6px] font-black uppercase tracking-widest ${st.color}`}>{camp.platform}</span>
                                                            </div>

                                                            <div className="space-y-0.5">
                                                                <h3 className="text-xs font-black text-white italic truncate uppercase leading-tight">{camp.name}</h3>
                                                                <div className="flex items-center gap-1.5 text-[6px] font-black text-zinc-600 uppercase tracking-widest">
                                                                    <span>ID: {camp.id}</span>
                                                                    <span>•</span>
                                                                    {camp.status === 'active'
                                                                        ? <span className="text-emerald-500">{t.activeStatus}</span>
                                                                        : <span className="text-zinc-600">{t.pausedStatus}</span>}
                                                                </div>
                                                            </div>

                                                            <div className="grid grid-cols-3 gap-2 py-2">
                                                                {/* ROAS efficiency: how close is actual ROAS vs target */}
                                                                <StrategicHealthBadge label="" score={(() => {
                                                                    const target = activeClient.kpiConfig?.targetRoas || 4;
                                                                    const ratio = camp.roas / target;
                                                                    // < 50% of target → very low; at target → 75; 150%+ → 95 (perfect is rare)
                                                                    if (ratio <= 0) return 0;
                                                                    if (ratio < 0.5) return Math.round(ratio * 60);
                                                                    if (ratio < 1.0) return Math.round(30 + ratio * 45);
                                                                    return Math.min(95, Math.round(75 + (ratio - 1.0) * 25));
                                                                })()} icon={TrendingUp} color="text-emerald-400" tip={t.roasVsTargetTip} />
                                                                {/* Creative inventory: total creatives across all adsets, 1-10 → 10-100 */}
                                                                <StrategicHealthBadge label="" score={(() => {
                                                                    const total = camp.adSets?.reduce((n, as) =>
                                                                        n + as.platforms.reduce((m, p) => m + p.creatives.length, 0), 0) || 1;
                                                                    return Math.min(100, Math.round(total * 8.5));
                                                                })()} icon={Sparkles} color="text-blue-400" tip={t.adCountTip} />
                                                                {/* Audience saturation: based on frequency proxy (spend per conversion) */}
                                                                <StrategicHealthBadge label="" score={(() => {
                                                                    const totalAdsets = camp.adSets?.length || 1;
                                                                    const avgSpend = camp.spend / totalAdsets;
                                                                    // High spend / few conversions → high saturation (lower score)
                                                                    const cpa = camp.conversions > 0 ? camp.spend / camp.conversions : camp.spend;
                                                                    const score = Math.max(5, Math.min(95, Math.round(100 - (cpa / 50) * 30)));
                                                                    return score;
                                                                })()} icon={Activity} color="text-fuchsia-400" tip={t.saturationLevelTip} />
                                                            </div>
                                                        </div>

                                                        <div className="space-y-2 mt-2">
                                                            <div className="grid grid-cols-3 gap-x-2 py-2 border-t border-white/5">
                                                                <div>
                                                                    <p className="text-[5px] text-zinc-700 font-black uppercase">{t.spend}</p>
                                                                    <p className="text-[9px] font-black text-white italic">${camp.spend.toLocaleString()}</p>
                                                                </div>
                                                                <div>
                                                                    <p className="text-[5px] text-zinc-700 font-black uppercase">ROAS</p>
                                                                    <p className="text-[9px] font-black text-emerald-400 italic">{camp.roas.toFixed(1)}x</p>
                                                                </div>
                                                                <div>
                                                                    <p className="text-[5px] text-zinc-700 font-black uppercase">CONV</p>
                                                                    <p className="text-[9px] font-black text-blue-400 italic">{camp.conversions}</p>
                                                                </div>
                                                            </div>
                                                            <button
                                                                onClick={e => { e.stopPropagation(); setSelectedCampaignId(camp.id); }}
                                                                className="w-full py-2 rounded-xl bg-white/5 border border-white/10 text-[7px] font-black uppercase tracking-[0.2em] text-zinc-600 group-hover:text-white group-hover:bg-white/10 transition-all"
                                                            >
                                                                {t.auditStructure} →
                                                            </button>
                                                        </div>
                                                    </motion.div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-center py-8 gap-3 text-zinc-700">
                                            <PillarIcon size={16} className="opacity-30" />
                                            <span className="text-[9px] font-black uppercase tracking-widest">Sin campañas activas en este objetivo</span>
                                        </div>
                                    )}
                                </motion.div>
                            );
                        })}
                    </div>
                );
            })()}

            <AnimatePresence>
            {/* ── Persistent Intel Suggestion Banner ── */}
            {suggestion && (
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }} 
                    animate={{ opacity: 1, scale: 1 }}
                    className="mb-8 p-6 rounded-[2.5rem] bg-purple-600/10 border border-purple-500/30 flex flex-col md:flex-row items-center gap-6 relative overflow-hidden group shadow-2xl backdrop-blur-md"
                >
                    <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                        <Zap size={60} className="text-purple-400 fill-current animate-pulse" />
                    </div>
                    <div className="w-14 h-14 rounded-3xl bg-purple-600 flex items-center justify-center text-white shadow-2xl shadow-purple-600/30 flex-shrink-0">
                        <Sparkles size={24} />
                    </div>
                    <div className="flex-grow text-left">
                        <h4 className="text-[10px] font-black text-purple-400 uppercase tracking-widest mb-1 leading-none">
                            {selectedCampaignId ? t.activeSuggestionForCampaign || "Sugerencia para esta Campaña" : t.iaTacticalSuggestion}
                        </h4>
                        <p className="text-xl font-black text-white tracking-tight uppercase italic leading-tight">{suggestion}</p>
                        {reasoning && (
                            <div className="flex items-center gap-2 mt-2">
                                <div className="w-1 h-1 rounded-full bg-purple-400" />
                                <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest opacity-80 italic">{t.reasoningPrefix}: {reasoning}</p>
                            </div>
                        )}
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <button 
                            onClick={() => {
                                window.dispatchEvent(new CustomEvent("nanoai:assistant:discuss", {
                                    detail: {
                                        alert: {
                                            title: `Discutir Sugerencia: ${suggestion}`,
                                            text: reasoning || "Sugerencia Inteligente.",
                                            campaignId: selectedCampaignId || initialCampaignId,
                                        }
                                    }
                                }));
                            }}
                            className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-purple-600/20 flex items-center justify-center gap-2 group"
                        >
                            <MessageCircle size={14} className="group-hover:rotate-12 transition-transform" />
                            {t.discussWithAi || "Discutir con IA"}
                        </button>
                        <button 
                            onClick={onSelectionCleared}
                            className="p-3 rounded-xl bg-white/5 border border-white/10 text-zinc-500 hover:text-white transition-all flex justify-center items-center"
                        >
                            <X size={14} />
                        </button>
                    </div>
                </motion.div>
            )}



                {selectedCampaignId && (
                    <motion.div key="drilldown" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-10 uppercase font-black">
                        {/* Top banner handles strategic suggestion context */}
                        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 p-6 rounded-[2rem] bg-gradient-to-br from-white/[0.04] to-[#0a0a0f] border border-white/5 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
                                <Activity size={60} className="text-white" />
                            </div>
                            <div className="flex items-center gap-4 relative z-10">
                                <button onClick={resetSelection} className="p-3 rounded-2xl bg-zinc-950 border border-white/5 text-zinc-500 hover:text-white hover:border-white/20 transition-all group shadow-2xl">
                                    <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                                </button>
                                <div className="space-y-0.5 min-w-0">
                                    <div className="flex flex-wrap items-center gap-3 max-w-3xl">
                                        <h3 className="text-base font-black text-white tracking-tight uppercase italic leading-tight truncate max-w-[200px] sm:max-w-none">{selectedCampaign?.name}</h3>
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            <div className="px-2 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-[6px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-1 grayscale opacity-70">
                                                <Zap size={5} /> {t.liveAudit}
                                            </div>
                                            <button 
                                                onClick={() => {
                                                    window.dispatchEvent(new CustomEvent("nanoai:assistant:discuss", {
                                                        detail: {
                                                            alert: {
                                                                title: `Análisis de Campaña: ${selectedCampaign?.name}`,
                                                                text: `Revisando de cerca el rendimiento estructurado de esta campaña. ROAS actual: ${selectedCampaign?.roas.toFixed(1)}x, Presupuesto gastado: $${selectedCampaign?.spend}.`,
                                                                campaignId: selectedCampaign?.id,
                                                            }
                                                        }
                                                    }));
                                                }}
                                                className="px-3 py-1 rounded-xl bg-purple-600/10 border border-purple-500/20 text-purple-400 hover:bg-purple-600 hover:text-white hover:border-purple-600 text-[8px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-all group shadow-lg"
                                            >
                                                <Sparkles size={10} className="group-hover:rotate-12 transition-transform" />
                                                Discutir con IA
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 text-[8px] font-black text-zinc-600 uppercase tracking-widest italic">
                                        {t.fleetPlatformNetwork.replace("{platform}", selectedCampaign?.platform || "")} {activeClient.synced_at ? `• ${t.updated}: ${new Date(activeClient.synced_at).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US')}` : ''}
                                    </div>
                                </div>
                            </div>
                             <div className="flex items-center gap-6 relative z-10">
                                <div className="text-right space-y-0">
                                    <p className="text-[7px] font-black text-zinc-600 uppercase tracking-widest">{t.spend}</p>
                                    <p className="text-lg font-black text-white tracking-tighter">${selectedCampaign?.spend.toLocaleString()}</p>
                                </div>
                                <div className="h-6 w-px bg-white/5" />
                                {/* Sync chip — subtle, not a main metric */}
                                <div className="flex flex-col items-center px-2.5 py-1.5 rounded-lg bg-zinc-900/40 border border-white/5">
                                    <span className="text-[6px] font-black text-zinc-700 uppercase tracking-widest leading-none">{t.nextSync}</span>
                                    <span className="text-[10px] font-black text-zinc-500 tabular-nums leading-tight">{formatTime(secondsToSync)}</span>
                                </div>
                                <button 
                                    onClick={handleSyncTactics}
                                    disabled={isSyncing}
                                    className={`flex items-center gap-2 px-5 py-3 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all shadow-2xl ${syncSuccess ? 'bg-emerald-500 text-white' : 'bg-purple-600 hover:bg-purple-500 text-white hover:scale-105'}`}
                                >
                                    {isSyncing ? <RefreshCw size={12} className="animate-spin" /> : syncSuccess ? <CheckCircle size={12} /> : <Zap size={12} />}
                                    <span>{isSyncing ? t.deploying : syncSuccess ? t.deployed : t.deployChanges}</span>
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
                            <div className="p-5 rounded-[1.5rem] bg-zinc-900/40 border border-white/5 space-y-4 col-span-1 lg:col-span-1">
                                <p className="text-[8px] font-black text-zinc-500 uppercase tracking-[0.2em]">{t.iaStrategyObjective}</p>
                                <div className="grid grid-cols-2 gap-2">
                                    {['SALES', 'LEAD_GENERATION', 'OUTBOUND_TRAFFIC', 'AWARENESS'].map((key) => {
                                        const cfg = OBJ_CFG[key];
                                        const isActive = selectedCampaign?.objective?.toLowerCase() === key.toLowerCase() ||
                                            selectedCampaign?.objective?.toLowerCase() === (t as any)[cfg.labelKey]?.toLowerCase() ||
                                            selectedCampaign?.objective?.toLowerCase() === key.replace('_', '').toLowerCase();
                                        
                                        return (
                                            <button
                                                key={key}
                                                onClick={() => {
                                                    const updated = activeClient.campaigns.map(c => c.id === selectedCampaignId ? { ...c, objective: key as any } : c);
                                                    updateClient({ ...activeClient, campaigns: updated });
                                                }}
                                                className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all relative overflow-hidden group/obj ${isActive ? "bg-white/10 border-white/20 shadow-xl" : "bg-zinc-950/20 border-white/5 hover:border-white/10"}`}
                                            >
                                                {isActive && (
                                                    <motion.div layoutId="active-obj-glow" className="absolute inset-0 bg-blue-500/10 blur-xl rounded-full" />
                                                )}
                                                <cfg.icon size={14} style={{ color: isActive ? "#fff" : "#4b5563" }} className="relative z-10" />
                                                <span className={`text-[6px] font-black uppercase tracking-widest relative z-10 text-center mt-1 ${isActive ? "text-white" : "text-zinc-600"}`}>
                                                    {(t as any)[cfg.labelKey] || cfg.labelKey}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                            {(() => {
                                const objKey = selectedCampaign?.objective?.toUpperCase() || 'SALES';
                                const currentObj = OBJ_CFG[objKey] || OBJ_CFG.SALES;
                                return currentObj.metrics.map((metric) => (
                                    <div key={metric.id} className="p-4 rounded-[1.5rem] bg-zinc-900/10 border border-white/5 space-y-3 flex flex-col justify-center transition-all hover:bg-zinc-900/30">
                                        <div className="flex justify-between items-end">
                                            <div className="space-y-0">
                                                <p className="text-[7px] font-black text-zinc-600 uppercase tracking-[0.2em]">{(t as any)[metric.labelKey] || metric.labelKey}</p>
                                                <p className={`text-base font-black ${metric.color} tracking-tighter`}>
                                                    {metric.unit === '$' ? `$${((selectedCampaign as any)?.[metric.id] || metric.def).toLocaleString()}` : `${(selectedCampaign as any)?.[metric.id] || metric.def}${metric.unit}`}
                                                </p>
                                            </div>
                                        </div>
                                        <input 
                                            type="range" min={metric.min} max={metric.max} step={metric.step} 
                                            value={(selectedCampaign as any)?.[metric.id] || metric.def}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value);
                                                const oldVal = (selectedCampaign as any)?.[metric.id] || metric.def;
                                                const ratio = oldVal > 0 ? val / oldVal : 1;

                                                const updated = activeClient.campaigns.map(c => {
                                                    if (c.id !== selectedCampaignId) return c;
                                                    const updatedC = { ...c, [metric.id]: val };
                                                    // Proportional cascade to ALL AdSet metrics
                                                    if (c.adSets && ratio !== 1) {
                                                        updatedC.adSets = c.adSets.map(as => ({
                                                            ...as,
                                                            [metric.id]: parseFloat(Number(((as as any)[metric.id] || metric.def) * ratio).toFixed(metric.step < 1 ? 2 : 0)),
                                                        }));
                                                    }
                                                    return updatedC;
                                                });
                                                recalcPillarKpi(updated, metric.id);
                                            }}
                                            onPointerUp={(e) => {
                                                const val = parseFloat((e.target as HTMLInputElement).value);
                                                const oldVal = (selectedCampaign as any)?.[metric.id] || metric.def;
                                                const ratio = oldVal > 0 ? val / oldVal : 1;

                                                // Build updated state with cascaded AdSet values
                                                const updated = activeClient.campaigns.map(c => {
                                                    if (c.id !== selectedCampaignId) return c;
                                                    const updatedC = { ...c, [metric.id]: val };
                                                    if (c.adSets && ratio !== 1) {
                                                        updatedC.adSets = c.adSets.map(as => ({
                                                            ...as,
                                                            [metric.id]: parseFloat(Number(((as as any)[metric.id] || metric.def) * ratio).toFixed(metric.step < 1 ? 2 : 0)),
                                                        }));
                                                    }
                                                    return updatedC;
                                                });
                                                SovereignEngine.syncTacticalAdjustments(activeClient, { campaigns: updated }).catch(() => {});

                                                // OPERATIONAL params → push to real platform API
                                                if (metric.apiOp && selectedCampaign) {
                                                    const platform = selectedCampaign.platform || 'Meta';
                                                    const plat = platform.toLowerCase();
                                                    const tokens = (activeWorkspace as any)?.platformTokens || {};
                                                    const conn = activeClient.apiConnections?.find(
                                                        c => c.service.toLowerCase() === (plat.includes('google') ? 'google' : 'meta')
                                                    );
                                                    const token = tokens[plat.includes('google') ? 'google' : 'meta'] || conn?.accountId || 'DEMO_TOKEN';
                                                    const customerId = conn?.accountId;

                                                    if (metric.id === 'daily_budget') {
                                                        // Campaign budget update
                                                        SovereignEngine.updateCampaignBudget(
                                                            platform, selectedCampaign.id, val, token, customerId
                                                        ).catch(console.error);
                                                        // Cascade to all AdSets proportionally
                                                        if (ratio !== 1) {
                                                            (selectedCampaign.adSets || []).forEach(as => {
                                                                const newAsVal = parseFloat(((as as any)[metric.id] || metric.def) * ratio as any);
                                                                SovereignEngine.updateAdsetBudgetAndBid(
                                                                    platform, as.id,
                                                                    { daily_budget: newAsVal },
                                                                    token, customerId, val, selectedCampaign.id,
                                                                ).catch(console.error);
                                                            });
                                                        }
                                                    } else if (metric.id === 'bid_amount') {
                                                        // Cascade bid to all AdSets proportionally
                                                        (selectedCampaign.adSets || []).forEach(as => {
                                                            const newBid = parseFloat(((as as any).bid_amount || metric.def) * ratio as any);
                                                            SovereignEngine.updateAdsetBudgetAndBid(
                                                                platform, as.id,
                                                                { bid_amount: newBid },
                                                                token, customerId,
                                                                (selectedCampaign as any).daily_budget,
                                                                selectedCampaign.id,
                                                            ).catch(console.error);
                                                        });
                                                    }
                                                }
                                            }}
                                            className={`w-full h-1 bg-white/5 rounded-full appearance-none cursor-pointer ${metric.accent}`}
                                        />
                                    </div>
                                ));
                            })()}
                        </div>


                        <AnimatePresence mode="wait">
                        {!selectedAdSetId ? (
                        <motion.div key="adset-list" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                            {/* Header */}
                            <div className="flex items-center justify-between px-2">
                                <div className="flex items-center gap-3">
                                    <Layers size={14} className="text-blue-500" />
                                    <h4 className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.3em]">{t.adGroupsTactical}</h4>
                                </div>
                                <span className="text-[8px] font-black text-zinc-800 uppercase">{selectedCampaign?.adSets?.length} {t.groups}</span>
                            </div>
                            {/* All AdSets in 2-column grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {selectedCampaign?.adSets?.map(as => {
                                    const creatives = as.platforms.flatMap(p => p.creatives.map(cr => ({ ...cr, platform: p.platform })));
                                    return (
                                        <motion.div key={as.id} layoutId={as.id} className="rounded-2xl bg-zinc-900/40 border border-white/5 overflow-hidden">
                                            <div
                                                onClick={() => setSelectedAdSetId(as.id)}
                                                className="flex items-center justify-between gap-4 p-4 cursor-pointer hover:bg-white/[0.02] transition-all group"
                                            >
                                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                                    <button
                                                        disabled={isUpdating === as.id}
                                                        onClick={(e) => { e.stopPropagation(); handleUpdateStatus(as.platforms[0]?.platform || "Meta", as.id, as.status, 'adset'); }}
                                                        className={`p-2 rounded-xl bg-white/5 border border-white/5 transition-all flex-shrink-0 ${as.status === 'active' ? 'text-emerald-400 hover:text-emerald-300' : 'text-zinc-600 hover:text-white'}`}
                                                    >
                                                        {isUpdating === as.id ? <RefreshCw size={12} className="animate-spin" /> : as.status === 'active' ? <Pause size={12} /> : <Play size={12} />}
                                                    </button>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-xs font-black text-white italic truncate uppercase">{as.name}</p>
                                                        <div className="flex items-center gap-2 mt-0.5 text-[7px] font-black text-zinc-600 uppercase tracking-widest">
                                                            <span className="text-emerald-500/80">${(as.spend || 0).toLocaleString()}</span>
                                                            <span className="opacity-30">•</span>
                                                            <span className="text-blue-400/80">{as.conversions} {t.convLabel}</span>
                                                            <span className="opacity-30">•</span>
                                                            <span className="text-zinc-600">{creatives.length} ads</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="hidden sm:flex items-center gap-4 text-right flex-shrink-0">
                                                    <div>
                                                        <p className="text-sm font-black text-emerald-400">{as.roas?.toFixed(2) ?? '—'}x</p>
                                                        <p className="text-[6px] font-black text-zinc-700 uppercase tracking-widest">ROAS</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-black text-blue-400">${as.cpa?.toFixed(0) ?? '—'}</p>
                                                        <p className="text-[6px] font-black text-zinc-700 uppercase tracking-widest">CPA</p>
                                                    </div>
                                                </div>
                                                <ChevronRight size={14} className="text-zinc-700 group-hover:text-blue-400 group-hover:translate-x-1 transition-all flex-shrink-0" />
                                            </div>
                                            {creatives.length > 0 && (
                                                <div className="flex gap-2 px-4 pb-4 overflow-x-auto">
                                                    {creatives.slice(0, 6).map(cr => {
                                                        const imgSrc = cr.image;
                                                        const isText = cr.format === 'Text Ad' || (cr.platform || '').toLowerCase().includes('google');
                                                        return (
                                                            <button key={cr.id} onClick={() => setSelectedAdSetId(as.id)} className="group/cr relative rounded-xl overflow-hidden border border-white/5 hover:border-white/20 transition-all flex-shrink-0 w-24 h-20 bg-zinc-950">
                                                                {isText ? (
                                                                    <div className="w-full h-full bg-white flex flex-col justify-center p-1.5">
                                                                        <p className="text-[6px] text-[#1a0dab] font-medium leading-tight line-clamp-3">{(cr as any).headline || cr.id}</p>
                                                                    </div>
                                                                ) : imgSrc ? (
                                                                    <img
                                                                        src={
                                                                            imgSrc.startsWith('http')
                                                                                ? `http://localhost:2001/api/image-cache?url=${encodeURIComponent(imgSrc)}`
                                                                                : imgSrc.startsWith('/')
                                                                                    ? imgSrc
                                                                                    : `/assets/${imgSrc}`
                                                                        }
                                                                        className="w-full h-full object-cover opacity-70 group-hover/cr:opacity-100 transition-opacity"
                                                                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                                                                    />
                                                                ) : (
                                                                    <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                                                                        <Sparkles size={14} className="text-zinc-700" />
                                                                        <span className="text-[5px] text-zinc-700 uppercase font-black">{(cr as any).format || 'Ad'}</span>
                                                                    </div>
                                                                )}
                                                                {(cr as any).roas > 0 && (
                                                                    <div className="absolute bottom-0 inset-x-0 p-1 bg-gradient-to-t from-black to-transparent">
                                                                        <span className="text-[5px] font-black text-emerald-400">{(cr as any).roas}x</span>
                                                                    </div>
                                                                )}
                                                            </button>
                                                        );
                                                    })}
                                                    {creatives.length > 6 && (
                                                        <button onClick={() => setSelectedAdSetId(as.id)} className="flex-shrink-0 w-24 h-20 rounded-xl border border-white/5 bg-zinc-900/60 flex flex-col items-center justify-center gap-1 hover:border-white/20 transition-all">
                                                            <span className="text-base font-black text-zinc-500">+{creatives.length - 6}</span>
                                                            <span className="text-[6px] text-zinc-700 uppercase font-black">más ads</span>
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                            <div className="grid grid-cols-2 gap-3 px-4 pb-4 border-t border-white/5 pt-3">
                                                {(() => {
                                                    const objKey = selectedCampaign?.objective?.toUpperCase() || 'SALES';
                                                    const currentObj = OBJ_CFG[objKey] || OBJ_CFG.SALES;
                                                    return currentObj.metrics.map(metric => (
                                                        <div key={metric.id} className="space-y-1">
                                                            <div className="flex justify-between items-center text-[6px] uppercase font-black tracking-widest">
                                                                <span className={`${metric.color} opacity-40`}>{(t as any)[metric.labelKey] || metric.labelKey}</span>
                                                                <span className={metric.color}>
                                                                    {metric.unit === '$' ? `$${((as as any)[metric.id] || metric.def).toLocaleString()}` : `${(as as any)[metric.id] || metric.def}${metric.unit}`}
                                                                </span>
                                                            </div>
                                                            <input type="range" min={metric.min} max={metric.max} step={metric.step} value={(as as any)[metric.id] || metric.def}
                                                                onClick={(e) => e.stopPropagation()}
                                                                onChange={(e) => {
                                                                    const val = parseFloat(e.target.value);
                                                                    const updated = activeClient.campaigns.map(c => {
                                                                        if (c.id !== selectedCampaignId) return c;
                                                                        return { ...c, adSets: c.adSets?.map(adset => adset.id === as.id ? { ...adset, [metric.id]: val } : adset) };
                                                                    });
                                                                    updateClient({ ...activeClient, campaigns: updated });
                                                                }}
                                                                onPointerUp={(e) => {
                                                                    e.stopPropagation();
                                                                    const val = parseFloat((e.target as HTMLInputElement).value);
                                                                    if (metric.apiOp && selectedCampaign) {
                                                                        const platform = as.platforms[0]?.platform || selectedCampaign.platform || 'Meta';
                                                                        const plat = platform.toLowerCase();
                                                                        const conn = activeClient.apiConnections?.find(
                                                                            c => c.service.toLowerCase() === (plat.includes('google') ? 'google' : 'meta')
                                                                        );
                                                                        const token = conn?.accountId || 'DEMO_TOKEN';
                                                                        const campaignCeiling = (selectedCampaign as any).daily_budget as number | undefined;

                                                                        // LOCAL bubble-up: if adset budget exceeds campaign, raise campaign in UI too
                                                                        if (metric.id === 'daily_budget' && campaignCeiling !== undefined && val > campaignCeiling) {
                                                                            const bubbled = activeClient.campaigns.map(c =>
                                                                                c.id === selectedCampaignId ? { ...c, daily_budget: val } : c
                                                                            );
                                                                            updateClient({ ...activeClient, campaigns: bubbled });
                                                                        }

                                                                        // API call with campaignId for server-side bubble-up
                                                                        SovereignEngine.updateAdsetBudgetAndBid(
                                                                            platform, as.id,
                                                                            {
                                                                                daily_budget: metric.id === 'daily_budget' ? val : undefined,
                                                                                bid_amount: metric.id === 'bid_amount' ? val : undefined,
                                                                            },
                                                                            token, conn?.accountId, campaignCeiling,
                                                                            selectedCampaign.id,   // campaignId for bubble-up
                                                                        ).catch(console.error);
                                                                    }
                                                                }}
                                                                className={`w-full h-1 bg-white/5 rounded-full appearance-none cursor-pointer ${metric.accent}`}
                                                            />
                                                        </div>
                                                    ));
                                                })()}
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        </motion.div>
                        ) : (
                        /* ── Full-width Ad Set View ── */
                        <motion.div key={`adset-${selectedAdSetId}`} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} className="space-y-6">
                            {/* Breadcrumb nav */}
                            <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                                <div className="flex items-center gap-3">
                                    <button 
                                        onClick={backToCampaign} 
                                        className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-zinc-500 hover:text-white hover:border-white/20 transition-all group"
                                    >
                                        <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                                    </button>
                                    <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest">
                                        <span className="text-zinc-600">{selectedCampaign?.name}</span>
                                        <ChevronRight size={10} className="text-zinc-700" />
                                        <span className="text-white">{selectedAdSet?.name}</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="text-[8px] font-black text-zinc-700 uppercase">
                                        {selectedAdSet?.platforms.reduce((n, p) => n + p.creatives.length, 0)} {t.visualInventory}
                                    </span>
                                </div>
                            </div>

                            {/* Full-width ad grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                {selectedAdSet?.platforms.flatMap(p => p.creatives.map(cr => ({ ...cr, platform: p.platform }))).map(cr => (
                                                <motion.div
                                                    key={cr.id}
                                                    whileHover={{ y: -2 }}
                                                    className="p-4 rounded-[1.5rem] bg-zinc-950 border border-white/5 hover:border-blue-500/20 transition-all flex flex-col gap-4 shadow-xl group"
                                                >
                                                    <div className="flex justify-between items-start gap-4">
                                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                                            <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-zinc-500 text-[8px] font-black shrink-0">AD</div>
                                                            <div className="text-left flex-1 min-w-0">
                                                                <p className="text-[11px] font-black text-white italic leading-tight uppercase truncate">{cr.name}</p>
                                                                <div className="flex items-center gap-1.5 mt-0.5">
                                                                    <p className="text-[6px] font-black text-zinc-600 uppercase tracking-widest">{cr.platform} • {STATUS_CFG[cr.status]?.labelKey ? t[STATUS_CFG[cr.status].labelKey as keyof typeof t] : cr.status}</p>
                                                                    <div className="w-0.5 h-0.5 rounded-full bg-zinc-800" />
                                                                    <p className="text-[6px] font-black text-zinc-700 tracking-widest uppercase truncate">{cr.id}</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <button 
                                                                disabled={isUpdating === cr.id}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleUpdateStatus(cr.platform || "Meta", cr.id, cr.status, 'ad');
                                                                }}
                                                                className={`p-2 rounded-lg bg-white/5 border border-white/5 transition-all ${cr.status === 'active' ? 'text-emerald-400' : 'text-zinc-600 hover:text-white'}`}
                                                            >
                                                                {isUpdating === cr.id ? <RefreshCw size={12} className="animate-spin" /> : (cr.status === 'active' ? <Pause size={12} /> : <Play size={12} />)}
                                                            </button>
                                                            <button 
                                                                onClick={(e) => { 
                                                                    e.stopPropagation(); 
                                                                    window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "create", winner: { ...cr, type: 'asset', campaignId: selectedCampaignId, adSetId: selectedAdSetId } } }));
                                                                }}
                                                                className="p-2 rounded-lg bg-white/5 text-indigo-400 hover:bg-white/10 transition-all border border-indigo-500/10"
                                                            >
                                                                <PenTool size={12} />
                                                            </button>
                                                            <button 
                                                                onClick={(e) => { e.stopPropagation(); handleOptimizeCreative(cr, selectedCampaignId!, selectedAdSetId!); }}
                                                                className="p-2 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-all border border-blue-500/10"
                                                            >
                                                                <Zap size={12} />
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {cr.platform?.toLowerCase().includes("google") ? (
                                                        /* ── Google Search: Typography-First ── */
                                                        <div
                                                            className="rounded-[1.5rem] overflow-hidden cursor-pointer p-4 space-y-2.5"
                                                            style={{ background: "#fff", minHeight: "120px" }}
                                                            onClick={() => setSelectedCreativeAsset(cr)}
                                                        >
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="text-[9px] px-1.5 py-0.5 rounded font-black text-emerald-700 bg-emerald-50 border border-emerald-200">An</span>
                                                                <span className="text-[10px] text-zinc-500 truncate">{(cr as any).display_url || (cr as any).url || "www.tusitio.com"}</span>
                                                            </div>
                                                            <div className="text-[14px] font-semibold leading-snug" style={{ color: "#1558d6" }}>
                                                                {(cr as any).headlines?.[0] || cr.name}
                                                                {(cr as any).headlines?.[1] ? ` | ${(cr as any).headlines[1]}` : ""}
                                                                {(cr as any).headlines?.[2] ? ` | ${(cr as any).headlines[2]}` : ""}
                                                            </div>
                                                            <div className="text-[11px] leading-relaxed" style={{ color: "#4d5156" }}>
                                                                {(cr as any).descriptions?.[0] || (cr as any).primary_text || (cr as any).ad_copy || "Anuncio de Google Search."}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        /* ── Visual-First (Meta / TikTok / Instagram) ── */
                                                        <div className="aspect-square rounded-[1.5rem] bg-zinc-900 overflow-hidden relative cursor-pointer"
                                                            onClick={() => setSelectedCreativeAsset(cr)}
                                                        >
                                                            <img src={cr.image && !cr.image.startsWith('http') && !cr.image.startsWith('/') ? `/assets/${cr.image}` : cr.image} className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-700" />
                                                        </div>
                                                    )}

                                                    <div className="grid grid-cols-3 gap-2">
                                                        <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5 text-center">
                                                            <p className="text-[5px] font-black text-zinc-700 uppercase mb-0.5">{t.spentLabel}</p>
                                                            <p className="text-[10px] font-black text-white tabular-nums">${cr.spend.toLocaleString()}</p>
                                                        </div>
                                                        <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5 text-center">
                                                            <p className="text-[5px] font-black text-zinc-700 uppercase mb-0.5">CTR</p>
                                                            <p className="text-[10px] font-black text-blue-400 tabular-nums">{(cr.ctr || 1.45).toFixed(2)}%</p>
                                                        </div>
                                                        <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5 text-center">
                                                            <p className="text-[5px] font-black text-zinc-700 uppercase mb-0.5">CONV</p>
                                                            <p className="text-[10px] font-black text-emerald-400 tabular-nums">{cr.conversions}</p>
                                                        </div>
                                                    </div>

                                                    {cr.feedback && (
                                                        <div className="p-4 rounded-xl bg-blue-600/5 border border-blue-500/10 flex items-start gap-3">
                                                            <p className="text-[9px] text-zinc-500 leading-tight italic line-clamp-2">"{cr.feedback}"</p>
                                                        </div>
                                                    )}
                                                 </motion.div>
                                            ))}
                                            </div>
                                        </motion.div>
                                        )}
                                        </AnimatePresence>

                    </motion.div>
                )}
            </AnimatePresence>


            <AnimatePresence>
                {showVisualLab && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[3000]">
                        <VisualLabEditor initialImageUrl={selectedImage} onClose={() => { setShowVisualLab(false); setSelectedImage(undefined); }} />
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {selectedCreativeAsset && (
                    <AssetModal
                        asset={selectedCreativeAsset}
                        campaign={selectedCampaign}
                        onClose={() => setSelectedCreativeAsset(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
