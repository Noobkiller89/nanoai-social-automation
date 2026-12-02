import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Target, TrendingUp, TrendingDown, Users, ShoppingCart, 
    MousePointer2, Zap, BarChart3, Activity, Command,
    Globe, Shield, Sparkles, Plus, RefreshCw, ChevronRight,
    ArrowLeft, PieChart as PieChartIcon, CheckCircle2, AlertCircle,
    Settings2, Search, Eye
} from 'lucide-react';
import axios from 'axios';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useLang } from '../../context/LanguageContext';
import { useAIAlerts } from '../../lib/useAIAlerts';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import TacticalArchive from './TacticalArchive';
import AssetModal from './AssetModal';

interface StrategicCardProps {
    icon: any;
    label: string;
    value: string;
    trend: string;
    trendLabel: string;
    color: string;
    isPositive?: boolean;
    onClick?: () => void;
    p?: string;
    rounded?: string;
    valueSize?: string;
    labelSize?: string;
}

const StrategicCard = ({ 
    icon: Icon, label, value, trend, trendLabel, color, isPositive = true, onClick,
    p = "p-4", rounded = "rounded-xl", valueSize = "text-xl", labelSize = "text-[8px]"
}: StrategicCardProps) => (
    <motion.div
        whileHover={{ y: -2, scale: 1.005 }}
        onClick={onClick}
        className={`${p} ${rounded} bg-zinc-900/40 border border-white/5 relative overflow-hidden group cursor-pointer`}
    >
        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Icon size={48} style={{ color }} />
        </div>
        <div className="relative z-10 space-y-3 text-left">
            <div className="flex items-center gap-2">
                <div className={`p-1.5 rounded-lg bg-white/5 border border-white/10`} style={{ color }}>
                    <Icon size={14} />
                </div>
                <span className={`${labelSize} font-black text-zinc-700 uppercase tracking-widest leading-none`}>{label}</span>
            </div>
            <div>
                <h3 className={`${valueSize} font-black text-white tracking-tighter tabular-nums`}>{value}</h3>
                <div className={`flex items-center gap-1.5 mt-1 text-[8px] font-black ${isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {isPositive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                    <span>{trend}</span>
                    <span className="text-zinc-800 uppercase tracking-widest ml-1">{trendLabel}</span>
                </div>
            </div>
        </div>
    </motion.div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-zinc-950 border border-white/10 rounded-2xl p-4 text-xs shadow-2xl backdrop-blur-md">
                <p className="text-zinc-500 mb-2 font-black uppercase tracking-widest">{label}</p>
                {payload.map((entry: any, index: number) => (
                    <div key={index} className="flex items-center justify-between gap-8 py-1">
                        <span className="text-white font-bold opacity-70 uppercase tracking-tighter">{entry.name}</span>
                        <span className="font-black" style={{ color: entry.color }}>
                            ${entry.value.toLocaleString()}
                        </span>
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

export default function ExecutiveSummary() {
    const { activeClient, syncClientWithApi, activeObjective } = useWorkspace();
    const { t, lang } = useLang();
    const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
    const [selectedAsset, setSelectedAsset] = useState<any>(null);
    const [selectedObjective, setSelectedObjective] = useState<any | null>(null);
    const [syncing, setSyncing] = useState(false);
    const lastScanAt = useRef(new Date(Date.now() - 1000 * 60 * 5));

    const { alerts: apiAlerts, loading: loadingAlerts } = useAIAlerts();

    const [showArchive, setShowArchive] = useState(false);

    useEffect(() => {
        if (activeClient) {
            if (!activeClient.metrics?.platformMetrics || Object.keys(activeClient.metrics.platformMetrics).length === 0) {
                handleSync();
            }
        }
    }, [activeClient?.id]);



    const handleSync = async () => {
        if (!activeClient || syncing) return;
        setSyncing(true);
        try {
            await syncClientWithApi(activeClient);
        } catch (e) {
            console.error(e);
        } finally {
            setSyncing(false);
        }
    };

    if (!activeClient) return null;
    const m = activeClient.metrics;

    const platformMatch = (camp: any, selected: string | null) => {
        if (!selected) return true;
        const cp = camp.platform?.toLowerCase() || "";
        const s = selected.toLowerCase();
        const cid = camp.id?.toLowerCase() || "";
        
        if (s === 'meta') {
            return cp.includes('facebook') || cp.includes('instagram') || cp.includes('meta') || cid.includes('_fac_') || cid.includes('_ins_');
        }
        if (s === 'google') return cp.includes('google') || cid.includes('_goo_');
        if (s === 'tiktok') return cp.includes('tiktok') || cid.includes('_tik_');
        if (s === 'youtube') return cp.includes('youtube') || cid.includes('_you_');
        
        return cp.includes(s) || cid.includes(s.substring(0, 3));
    };

    const chartData = (activeClient.metrics.chartData || []).map((d: any, i: number) => {
        const baseRef = d.revenue * 0.85;
        // Synthesizing daily metrics
        const imp = activeClient.metrics.impressions || 1000000;
        return {
            name: d.day,
            Revenue: d.revenue,
            Spend: d.spend,
            ROAS: d.roas,
            ConversionsCalc: Math.round(d.spend / (activeClient.metrics.cpa || 15)),
            CTR_Calc: Number((activeClient.metrics.ctr || 1.2) * (1 + Math.sin(i)/10)),
            CPM_Calc: Number((activeClient.metrics.cpm || 10) * (1 + Math.cos(i)/10)),
            Impressions_Calc: Math.round((imp / 30) * (1 + Math.sin(i)/5)),
            Reference: baseRef + (Math.cos(i) * 50)
        };
    });

    const activeCampaigns = activeClient.campaigns.filter((c: any) => c.status === 'active');


    const ObjectiveDrilldownModal = ({ obj, onClose }: { obj: any, onClose: () => void }) => {
        if (!obj) return null;

        const currentObjective = activeObjective || activeClient.kpiConfig?.mainObjective || "SALES";
        
        let validCampaigns = [...activeClient.campaigns];
        
        // 1. Math-based Filter by Mission Type
        const matchedCamps = validCampaigns.filter((c: any) => {
            const campObj = c.objective?.toUpperCase() || '';
            if (currentObjective === 'SALES') return campObj === 'SALES' || campObj === 'CONVERSIONS';
            if (currentObjective === 'LEAD_GENERATION') return campObj === 'LEADS' || campObj === 'LEAD_GENERATION';
            if (currentObjective === 'OUTBOUND_TRAFFIC') return campObj === 'TRAFFIC' || campObj === 'OUTBOUND_TRAFFIC';
            if (currentObjective === 'BRAND_AWARENESS') return campObj === 'AWARENESS' || campObj === 'REACH' || campObj === 'BRANDING';
            return true;
        });

        if (matchedCamps.length > 0) validCampaigns = matchedCamps;

        // 2. Strict Mathematical Sorting based on the EXACT Objective KPI Focus
        validCampaigns.sort((a: any, b: any) => {
            if (currentObjective === 'SALES') return (b.roas || 0) - (a.roas || 0);
            if (currentObjective === 'LEAD_GENERATION') return (a.cpa || 9999) - (b.cpa || 9999);
            if (currentObjective === 'OUTBOUND_TRAFFIC') return (b.ctr || 0) - (a.ctr || 0);
            if (currentObjective === 'BRAND_AWARENESS') return (b.reach || 0) - (a.reach || 0);
            return (b.roas || 0) - (a.roas || 0) || (b.conversions || 0) - (a.conversions || 0);
        });

        const bestCamp = validCampaigns[0] || activeClient.campaigns[0];

        // 3. Asset Champion Selection (Also rigorously aligned to target KPI)
        const assetsBase = [...(activeClient.topAssets || [])];
        assetsBase.sort((a: any, b: any) => {
            if (currentObjective === 'SALES') return (b.roas || 0) - (a.roas || 0);
            if (currentObjective === 'LEAD_GENERATION') return (a.cpa || 9999) - (b.cpa || 9999);
            if (currentObjective === 'OUTBOUND_TRAFFIC') return (b.ctr || 0) - (a.ctr || 0);
            return (b.roas || 0) - (a.roas || 0);
        });

        const bestAd = assetsBase[0] || activeClient.topAssets?.[0];

        return (
            <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 backdrop-blur-3xl bg-black/40"
                onClick={onClose}
            >
                <motion.div
                    initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                    onClick={e => e.stopPropagation()}
                    className="w-full max-w-5xl max-h-[90vh] overflow-y-auto overflow-x-hidden custom-scrollbar bg-[#0a0a0f] border border-white/10 rounded-[3rem] shadow-[0_0_100px_rgba(0,0,0,0.5)]"
                >
                    <div className="flex flex-col">
                        
                        {/* ── TOP SECTION: Objective Overview & Network Metrics ── */}
                        <div className="p-10 space-y-8 border-b border-white/5">
                            
                            {/* Header */}
                            <div className="flex items-center justify-between text-left">
                                <div className="flex items-center gap-4">
                                    <div className={`p-3 rounded-[1.25rem] ${obj.bg} ${obj.color} border border-white/10 flex items-center justify-center`}>
                                        <obj.icon size={26} />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-black text-white tracking-tighter uppercase">{obj.label}</h3>
                                        <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-[0.2em] mt-0.5 italic opacity-60">{t.drilldownAnalysis}</p>
                                    </div>
                                </div>
                                <button onClick={onClose} className="p-3 rounded-full bg-white/5 text-zinc-500 hover:text-white transition-all hover:bg-white/10">
                                    <ArrowLeft size={18} />
                                </button>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                                
                                {/* Top Left: Main Stats */}
                                <div className="grid grid-cols-2 gap-4 text-left">
                                    <div className="p-6 rounded-[2.5rem] bg-white/[0.02] border border-white/5 flex flex-col justify-center">
                                        <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-1.5">{t.mainValue}</p>
                                        <h4 className="text-3xl font-black text-white tracking-tighter">{obj.val}</h4>
                                        <div className="flex items-center gap-2 mt-4">
                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                            <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest">{t.alignedToTarget}</span>
                                        </div>
                                    </div>
                                    <div className="p-6 rounded-[2.5rem] bg-indigo-500/5 border border-indigo-500/10 flex flex-col justify-center">
                                        <p className="text-[8px] font-black text-indigo-400/60 uppercase tracking-widest mb-3">{t.netEfficiency}</p>
                                        <div className="flex flex-col gap-2.5">
                                            {obj.stats.map((s: string, si: number) => {
                                                const parts = s.split(' ');
                                                const val = parts[0];
                                                const label = parts[1]?.toLowerCase();
                                                const localizedLabel = (t as any)[label] || label;
                                                return (
                                                    <div key={si} className="flex items-center justify-between border-b border-indigo-500/10 pb-1.5 last:border-0 last:pb-0">
                                                        <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">{localizedLabel}</span>
                                                        <span className="text-sm font-black text-white tabular-nums">{val}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>

                                {/* Top Right: Network Metrics or Top Campaigns */}
                                <div className="space-y-4 text-left flex flex-col justify-center">
                                    <div className="flex items-center gap-4 mb-2">
                                        <div className="h-[2px] w-6 bg-zinc-700" />
                                        <span className="text-[9px] font-black text-zinc-400 uppercase tracking-[0.2em]">
                                            {obj.platform ? `TOP CAMPAÑAS (${obj.platform.toUpperCase()})` : t.platformDistribution}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        {obj.platform ? (
                                            (() => {
                                                const pMatch = obj.platform.toLowerCase();
                                                const platKey = (pMatch.includes("meta") || pMatch.includes("facebook") || pMatch.includes("instagram")) ? "meta" : 
                                                                pMatch.includes("google") ? "google" : 
                                                                pMatch.includes("tiktok") ? "tiktok" : 
                                                                pMatch.includes("youtube") ? "youtube" : pMatch;
                                                const pm = activeClient.metrics.platformMetrics?.[platKey] || { spend: 0, revenue: 0, impressions: 0, clicks: 0, conversions: 0 };
                                                const cpa = pm.conversions > 0 ? pm.spend / pm.conversions : pm.spend;
                                                const cpm = pm.impressions > 0 ? (pm.spend / pm.impressions) * 1000 : 0;
                                                
                                                return (
                                                    <>
                                                        <div className="p-4 rounded-[1.5rem] bg-zinc-900/40 border border-white/5 flex flex-col justify-between">
                                                            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-3">INVERSIÓN</span>
                                                            <span className="text-xl font-black text-blue-400 opacity-90">${pm.spend?.toLocaleString() || '0'}</span>
                                                        </div>
                                                        <div className="p-4 rounded-[1.5rem] bg-zinc-900/40 border border-white/5 flex flex-col justify-between">
                                                            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-3">INGRESOS</span>
                                                            <span className="text-xl font-black text-emerald-400 opacity-90">${pm.revenue?.toLocaleString() || '0'}</span>
                                                        </div>
                                                        <div className="p-4 rounded-[1.5rem] bg-zinc-900/40 border border-white/5 flex flex-col justify-between">
                                                            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-3">CPA (PROM)</span>
                                                            <span className="text-xl font-black text-purple-400 opacity-90">${cpa.toFixed(2)}</span>
                                                        </div>
                                                        <div className="p-4 rounded-[1.5rem] bg-zinc-900/40 border border-white/5 flex flex-col justify-between">
                                                            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-3">CPM (PROM)</span>
                                                            <span className="text-xl font-black text-amber-400 opacity-90">${cpm.toFixed(2)}</span>
                                                        </div>
                                                    </>
                                                );
                                            })()
                                        ) : (
                                            ['Meta', 'Google', 'TikTok', 'YouTube'].map((plat) => {
                                                const pm = activeClient.metrics.platformMetrics?.[plat.toLowerCase()] || { spend: 0, roas: 0 };
                                                const colors: any = { Meta: "bg-[#1877f2]", Google: "bg-[#fbbc05]", TikTok: "bg-[#FE2C55]", YouTube: "bg-[#ff0000]" };
                                                return (
                                                    <div key={plat} className="p-4 rounded-[1.5rem] bg-zinc-900/40 border border-white/5 flex flex-col justify-between hover:bg-white/[0.03] transition-colors">
                                                        <div className="flex items-center gap-2 mb-3">
                                                            <div className={`w-2 h-2 rounded-full ${colors[plat]}`} />
                                                            <span className="text-[10px] font-black text-white uppercase tracking-widest">{plat}</span>
                                                        </div>
                                                        <div className="flex items-end justify-between">
                                                            <div>
                                                                <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest mb-0.5">ROAS</p>
                                                                <span className="text-sm font-black text-emerald-400">{pm.roas?.toFixed(1) || '0.0'}x</span>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest mb-0.5">GASTO</p>
                                                                <span className="text-[10px] font-bold text-zinc-500">${pm.spend?.toLocaleString() || '0'}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>

                            </div>
                        </div>

                        {/* ── NEW SECTION: Expanded Historical Chart ── */}
                        <div className="p-8 md:p-10 border-b border-white/5 space-y-6">
                            <div className="flex items-center gap-3">
                                <Activity size={18} className={obj.color.replace('text-', '')} />
                                <span className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Trayectoria Histórica ({obj.label})</span>
                            </div>
                            <div className="h-[200px] md:h-[280px] w-full mt-4">
                                <ResponsiveContainer>
                                    <AreaChart data={obj.customChartData || chartData} margin={{ left: -20, top: 10, bottom: 5 }}>
                                        <defs>
                                            <linearGradient id={`drilldown-${obj.id}`} x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor={obj.chartColor || "#8b5cf6"} stopOpacity={0.4} />
                                                <stop offset="95%" stopColor={obj.chartColor || "#8b5cf6"} stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#52525b" }} axisLine={false} tickLine={false} minTickGap={20} />
                                        <YAxis tick={{ fontSize: 9, fill: obj.chartColor || "#8b5cf6" }} axisLine={false} tickLine={false} />
                                        <Tooltip 
                                            contentStyle={{ background: '#09090b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', padding: '12px' }} 
                                            itemStyle={{ color: '#fff', fontSize: '11px', fontWeight: 'bold' }} 
                                            labelStyle={{ color: '#52525b', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '4px' }}
                                        />
                                        <Area type="monotone" dataKey={obj.chartKey || "ROAS"} stroke={obj.chartColor || "#8b5cf6"} strokeWidth={3} fill={`url(#drilldown-${obj.id})`} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* ── BOTTOM SECTION: Champion & Actions ── */}
                        <div className="p-10 bg-white/[0.01] text-left">
                            <div className="flex items-center justify-between mb-8">
                                <div className="flex items-center gap-3">
                                    <Zap size={16} className="text-purple-400" />
                                    <span className="text-[10px] font-black text-white uppercase tracking-[0.2em]">{t.objectiveChampion}</span>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                                {(() => {
                                    let localCamps = activeClient.campaigns || [];
                                    let localAssets = activeClient.topAssets || [];
                                    
                                    if (obj.platform) {
                                        const pMatch = obj.platform.toLowerCase();
                                        const isMeta = pMatch.includes("meta") || pMatch.includes("facebook") || pMatch.includes("instagram");
                                        localCamps = localCamps.filter((c:any) => {
                                            const cp = (c.platform || "").toLowerCase();
                                            if (isMeta) return cp.includes("meta") || cp.includes("facebook") || cp.includes("instagram");
                                            return cp.includes(pMatch) || pMatch.includes(cp);
                                        });
                                        localAssets = localAssets.filter((a:any) => {
                                            const ap = (a.platform || "").toLowerCase();
                                            if (isMeta) return ap.includes("meta") || ap.includes("facebook") || ap.includes("instagram");
                                            return ap.includes(pMatch) || pMatch.includes(ap);
                                        });
                                    }
                                    
                                    const modalCamp = localCamps.reduce((p:any, c:any) => (p && p.roas > c.roas) ? p : c, null);
                                    const modalAd = localAssets.length > 0 ? localAssets[0] : null;

                                    return (
                                        <>
                                            {/* Best Campaign Panel */}
                                            {modalCamp && (
                                                <div 
                                                    onClick={() => {
                                                        window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "campaigns", campaignId: modalCamp.id } }));
                                                        onClose();
                                                    }}
                                                    className="p-6 md:p-8 rounded-[2.5rem] bg-zinc-900 border border-white/10 relative overflow-hidden group flex flex-col justify-center h-full min-h-[160px] max-h-[220px] cursor-pointer hover:bg-white/[0.02] transition-colors"
                                                >
                                                    <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                                                        <Target size={80} />
                                                    </div>
                                                    <div className="min-w-0 relative z-10 mb-6 md:mb-8">
                                                        <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-1">{t.bestCampaign}</p>
                                                        <h5 className="text-sm md:text-base font-black text-white tracking-tight uppercase italic line-clamp-2 leading-tight break-words w-full pr-8">{modalCamp.name}</h5>
                                                    </div>
                                                    <div className="flex items-center justify-between px-2 relative z-10 w-full overflow-hidden mt-auto">
                                                        <div className="flex-1">
                                                            <p className="text-sm md:text-lg font-black text-blue-400">{modalCamp.roas.toFixed(1)}x</p>
                                                            <p className="text-[7px] md:text-[8px] font-bold text-zinc-500 uppercase tracking-widest">{t.roas}</p>
                                                        </div>
                                                        <div className="flex-1 text-center">
                                                            <p className="text-sm md:text-lg font-black text-emerald-400">{modalCamp.conversions}</p>
                                                            <p className="text-[7px] md:text-[8px] font-bold text-zinc-500 uppercase tracking-widest">{t.conversions}</p>
                                                        </div>
                                                        <div className="flex-1 text-right">
                                                            <p className="text-sm md:text-lg font-black text-zinc-300 font-mono">${modalCamp.spend.toLocaleString()}</p>
                                                            <p className="text-[7px] md:text-[8px] font-bold text-zinc-500 uppercase tracking-widest">{t.spend}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Best Ad Panel */}
                                            {modalAd && (
                                                <div 
                                                    onClick={() => {
                                                        setSelectedAsset(modalAd);
                                                    }}
                                                    className="p-4 rounded-[2.5rem] bg-zinc-900 border border-white/5 flex gap-4 md:gap-5 items-center pr-4 md:pr-6 relative overflow-hidden min-w-0 h-full min-h-[160px] max-h-[220px] cursor-pointer hover:bg-white/[0.02] transition-colors group"
                                                >
                                                    <div className="w-[100px] h-[100px] md:w-[130px] md:h-[130px] rounded-[2rem] bg-black overflow-hidden relative flex-shrink-0 border border-white/5">
                                                        {(() => {
                                                            const imgUrl = (modalAd as any).image || (modalAd as any).image_url || (modalAd as any).imageUrl || (modalAd as any).url;
                                                            const finalSrc = imgUrl && !imgUrl.startsWith('http') && !imgUrl.startsWith('/') ? `/assets/${imgUrl}` : imgUrl;
                                                            return finalSrc ? (
                                                                <img src={finalSrc} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" onError={(e) => { e.currentTarget.style.display = 'none'; }} alt="Creative" />
                                                            ) : (
                                                                <div className="w-full h-full flex items-center justify-center bg-zinc-900/80">
                                                                    <Target className="text-zinc-800" size={30} />
                                                                </div>
                                                            );
                                                        })()}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-1">{t.bestAsset}</p>
                                                        <h5 className="text-sm md:text-md font-black text-white tracking-tight uppercase leading-tight line-clamp-2">{(modalAd as any).name || modalAd.label}</h5>
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    );
                                })()}

                            </div>

                            <button 
                                onClick={() => {
                                    window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { 
                                        tab: "campaigns", 
                                        campaignId: bestCamp?.id 
                                    } }));
                                    onClose();
                                }}
                                className="w-full py-4 rounded-[2rem] bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] shadow-xl hover:bg-indigo-500/20 transition-all mb-4"
                            >
                                {t.auditPerformance} →
                            </button>

                        </div>
                    </div>
                </motion.div>
            </motion.div>
        );
    };

    return (
        <div className="space-y-10 px-4 py-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 px-4 text-left">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <div className="h-[2px] w-8 bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]" />
                        <div className="flex items-center gap-1.5">
                            <h2 className="text-[9px] font-black uppercase tracking-[0.4em] text-zinc-600">{t.missionOverview}</h2>
                            <div className="px-1.5 py-0.5 rounded-md bg-white/5 border border-white/5 flex items-center gap-1 ml-1">
                                <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-[6px] font-black text-zinc-500 uppercase tracking-widest">{t.engineLiveApi}</span>
                            </div>
                        </div>
                    </div>
                    <h1 className="text-2xl font-black text-white tracking-tighter uppercase italic">{t.commandCenterStatus}</h1>
                </div>

                <div className="flex items-center gap-6">
                    {activeClient && activeClient.synced_at && (
                        <div className="hidden sm:flex flex-col items-end mr-2">
                            <span className="text-[7px] text-zinc-800 font-black uppercase tracking-widest leading-none mb-1">{t.lastSync}</span>
                            <span className="text-[9px] text-zinc-600 font-bold uppercase">{new Date(activeClient.synced_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                    )}
                    <button 
                        onClick={handleSync}
                        disabled={syncing}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/20 transition-all group"
                    >
                        <RefreshCw size={12} className={syncing ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'} />
                        <span className="text-[10px] font-black uppercase tracking-tighter">{syncing ? t.syncing : t.forceUpdate}</span>
                    </button>
                    <button 
                        onClick={() => window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "integrations", openAddClient: true } }))}
                        className="flex items-center gap-2 px-5 py-3 rounded-lg bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all hover:border-white/20"
                    >
                        <Plus size={14} /> {t.addClient}
                    </button>
                </div>
            </div>

            {/* ── UNIFIED STRATEGIC PILLARS (Top Row) ── */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { 
                        id: "SALES", label: "Performance (Ventas)", icon: Target, mainVal: `$${(m.revenue || 0).toLocaleString()}`, mainLabel: (t as any).revenue || "Ingresos",
                        kpis: [{ l: "ROAS", v: `${m.roas?.toFixed(1) || '0.0'}x` }, { l: "CPA", v: `$${m.cpa?.toFixed(1) || '0.0'}` }, { l: "CONV", v: m.conversions?.toLocaleString() || '0' }],
                        color: "text-emerald-400", bg: activeObjective === 'SALES' || !activeObjective ? "bg-emerald-500/10 shadow-[0_0_40px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/50" : "bg-zinc-900/60 hover:bg-emerald-500/5",
                        chartKey: "ROAS", chartColor: "#10b981"
                    },
                    { 
                        id: "LEAD_GENERATION", label: "Growth (Leads)", icon: Users, mainVal: (m.conversions || 0).toLocaleString(), mainLabel: (t as any).leads || "Leads Totales",
                        kpis: [{ l: "CPA", v: `$${(m.cpa || 0).toFixed(2)}` }, { l: "CTR", v: `${(m.ctr || 0).toFixed(2)}%` }, { l: "GASTO", v: `$${Math.round(m.dailySpend || 0)}/d` }],
                        color: "text-blue-400", bg: activeObjective === 'LEAD_GENERATION' ? "bg-blue-500/10 shadow-[0_0_40px_rgba(59,130,246,0.15)] ring-1 ring-blue-500/50" : "bg-zinc-900/60 hover:bg-blue-500/5",
                        chartKey: "ConversionsCalc", chartColor: "#60a5fa"
                    },
                    { 
                        id: "OUTBOUND_TRAFFIC", label: "Tráfico (Engagement)", icon: MousePointer2, mainVal: m.clicks >= 1000 ? ((m.clicks || 0) / 1000).toFixed(1) + "k" : (m.clicks || 0).toString(), mainLabel: (t as any).clicks || "Clics Totales",
                        kpis: [{ l: "CPC", v: `$${(m.cpc || 0).toFixed(2)}` }, { l: "CTR", v: `${(m.ctr || 0).toFixed(2)}%` }, { l: "GASTO", v: `$${Math.round(m.dailySpend || 0)}/d` }],
                        color: "text-purple-400", bg: activeObjective === 'OUTBOUND_TRAFFIC' ? "bg-purple-500/10 shadow-[0_0_40px_rgba(168,85,247,0.15)] ring-1 ring-purple-500/50" : "bg-zinc-900/60 hover:bg-purple-500/5",
                        chartKey: "CTR_Calc", chartColor: "#c084fc"
                    },
                    { 
                        id: "BRAND_AWARENESS", label: "Branding (Recall)", icon: Shield, mainVal: m.impressions >= 1000000 ? ((m.impressions || 0) / 1000000).toFixed(1) + "M" : m.impressions >= 1000 ? ((m.impressions || 0) / 1000).toFixed(1) + "k" : (m.impressions || 0).toString(), mainLabel: (t as any).impressions || "Impresiones",
                        kpis: [{ l: "CPM", v: `$${(m.cpm || 0).toFixed(2)}` }, { l: "FREQ", v: `${(m.frequency || 1.0).toFixed(1)}` }, { l: "ALCANCE", v: m.reach >= 1000 ? Math.round((m.reach || 0) / 1000) + 'k' : (m.reach || 0).toString() }],
                        color: "text-amber-400", bg: activeObjective === 'BRAND_AWARENESS' ? "bg-amber-500/10 shadow-[0_0_40px_rgba(245,158,11,0.15)] ring-1 ring-amber-500/50" : "bg-zinc-900/60 hover:bg-amber-500/5",
                        chartKey: "Impressions_Calc", chartColor: "#fbbf24"
                    },
                ].map((idx, i) => {
                    const isActive = activeObjective === idx.id || (!activeObjective && idx.id === 'SALES');
                    return (
                        <div key={i} onClick={() => setSelectedObjective({
                            id: idx.id,
                            label: idx.label,
                            val: idx.mainVal,
                            icon: idx.icon,
                            color: idx.color,
                            bg: "bg-white/[0.02]",
                            stats: idx.kpis.map(k => `${k.v} ${k.l.toLowerCase()}`),
                            chartKey: idx.chartKey,
                            chartColor: idx.chartColor
                        })} 
                        className={`p-6 md:p-8 rounded-[2.5rem] border border-white/5 relative overflow-hidden group cursor-pointer transition-all duration-300 ${idx.bg} ${isActive ? 'scale-[1.02] border-white/20' : 'hover:border-white/10'}`}>
                            
                            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110 ease-out duration-500">
                                <idx.icon size={80} />
                            </div>
                            
                            {/* Dynamic Sparkline Layer */}
                            <div className="absolute bottom-0 left-0 right-0 h-2/3 opacity-20 group-hover:opacity-30 transition-opacity pointer-events-none">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData}>
                                        <defs>
                                            <linearGradient id={`grad-${idx.id}`} x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor={idx.chartColor} stopOpacity={0.8}/>
                                                <stop offset="95%" stopColor={idx.chartColor} stopOpacity={0}/>
                                            </linearGradient>
                                        </defs>
                                        <Area type="monotone" dataKey={idx.chartKey} stroke={idx.chartColor} fill={`url(#grad-${idx.id})`} strokeWidth={2} isAnimationActive={false} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                            
                            <div className="relative z-10 flex flex-col h-full justify-between">
                                <div>
                                    <div className="flex items-center gap-2 mb-6">
                                        <div className={`p-1.5 rounded-xl bg-white/5 ${idx.color}`}><idx.icon size={14} /></div>
                                        <span className={`text-[9px] font-black uppercase tracking-widest ${isActive ? 'text-white' : 'text-zinc-500 group-hover:text-zinc-400'}`}>{idx.label}</span>
                                    </div>
                                    <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1">{idx.mainLabel}</p>
                                    <h4 className={`text-3xl font-black tracking-tighter mb-8 ${isActive ? 'text-white' : 'text-zinc-300'}`}>{idx.mainVal}</h4>
                                </div>
                                
                                <div className="grid grid-cols-3 gap-2 pt-4 border-t border-white/10 mt-auto">
                                    {idx.kpis.map((k, ki) => (
                                        <div key={ki} className="flex flex-col">
                                            <span className={`text-[12px] font-black ${idx.color}`}>{k.v}</span>
                                            <span className="text-[7.5px] font-bold text-zinc-600 uppercase tracking-widest leading-tight">{k.l}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            <div id="platform-command" className="pt-4 space-y-8">
                <div className="flex items-center justify-between px-4 text-left">
                    <div className="flex items-center gap-4">
                        <div className="h-[2px] w-8 bg-zinc-700" />
                        <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-500">{t.platformClassification}</h2>
                    </div>
                    {selectedPlatform ? (
                        <span className="text-[9px] text-zinc-500 uppercase tracking-widest bg-zinc-800/50 px-3 py-1 rounded-full border border-white/5">{t.operativeBreakdown} Extendido</span>
                    ) : (
                        <span className="text-[9px] text-zinc-600 italic">Toca una red para expandirla</span>
                    )}
                </div>

                <div className="space-y-6">
                    <motion.div layout className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
                            {Object.entries(m.platformMetrics || {}).map(([platform, metrics]: [string, any]) => {
                                const colors: any = { meta: "#1877f2", google: "#fbbc05", tiktok: "#FE2C55", youtube: "#ff0000" };
                                const names: any = { meta: t.metaAdsFull, google: t.googleAdsFull, tiktok: t.tiktokAdsFull, youtube: t.youtubeAdsFull };
                                const color = colors[platform] || "#8b5cf6";
                                // Build localized sparkline, bridging 'spend' lowercase from backend to 'Spend' uppercase for Recharts
                                const pChartData = (metrics.chartData || chartData || []).map((d: any) => ({
                                    ...d,
                                    Spend: d.spend !== undefined ? d.spend : d.Spend
                                }));

                                return (
                                    <button key={platform} onClick={() => setSelectedPlatform(selectedPlatform === platform ? null : platform)} className={`p-6 rounded-[3rem] bg-zinc-900/30 border transition-all duration-500 relative overflow-hidden group text-left ${selectedPlatform === platform ? 'border-white/20 ring-1 shadow-[0_0_30px_rgba(255,255,255,0.05)] scale-[1.02]' : selectedPlatform ? 'border-white/5 opacity-40 scale-95' : 'border-white/5 hover:border-white/10'}`}>
                                        <div className="absolute -top-10 -right-10 w-32 h-32 opacity-5 blur-3xl group-hover:opacity-10" style={{ background: color }} />
                                        
                                        {/* Background Sparkline Layer */}
                                        <div className="absolute bottom-0 left-0 right-0 h-1/2 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={pChartData}>
                                                    <defs>
                                                        <linearGradient id={`plat-${platform}`} x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor={color} stopOpacity={0.8}/>
                                                            <stop offset="95%" stopColor={color} stopOpacity={0}/>
                                                        </linearGradient>
                                                    </defs>
                                                    <Tooltip 
                                                        contentStyle={{ background: '#09090b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '8px' }} 
                                                        itemStyle={{ color: '#fff', fontSize: '9px', fontWeight: 'bold' }} 
                                                        labelStyle={{ display: 'none' }}
                                                        cursor={{ stroke: 'rgba(255,255,255,0.1)' }}
                                                    />
                                                    <Area type="monotone" dataKey="Spend" stroke={color} fill={`url(#plat-${platform})`} strokeWidth={2} isAnimationActive={false} />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </div>

                                        <div className="relative z-10 space-y-4">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: color }} />
                                                    <span className="text-[9px] font-black text-white uppercase tracking-widest">{names[platform] || platform}</span>
                                                </div>
                                                <ChevronRight size={12} className="text-zinc-600 group-hover:text-white" />
                                            </div>
                                            <div className="grid grid-cols-2 gap-x-4 gap-y-4 pt-2">
                                                {(() => {
                                                    const pSpend = metrics.spend || 0;
                                                    const pConv = metrics.conversions || 0;
                                                    const pImps = metrics.impressions || 0;
                                                    const pClicks = metrics.clicks || 0;
                                                    const pCpa = pConv > 0 ? pSpend / pConv : 0;
                                                    const pCpc = pClicks > 0 ? pSpend / pClicks : 0;
                                                    const pCpm = pImps > 0 ? (pSpend / pImps) * 1000 : 0;
                                                    const pCtr = pImps > 0 ? (pClicks / pImps) * 100 : 0;

                                                    if (activeObjective === 'LEAD_GENERATION') {
                                                        return (
                                                            <>
                                                                <div><p className="text-xl font-black text-white">${pCpa.toFixed(2)}</p><p className="text-[7px] font-bold text-zinc-500 uppercase">CPA (Costo/Lead)</p></div>
                                                                <div className="text-right"><p className="text-[14px] font-black text-zinc-300 font-mono">${(pSpend / 1000).toFixed(1)}k</p><p className="text-[7px] font-bold text-zinc-500 uppercase">{t.investment}</p></div>
                                                                <div><p className="text-[14px] font-black text-emerald-400">{pConv.toLocaleString()}</p><p className="text-[7px] font-bold text-zinc-500 uppercase">Leads Generados</p></div>
                                                                <div className="text-right"><p className="text-[14px] font-black text-blue-400">{pCtr.toFixed(1)}%</p><p className="text-[7px] font-bold text-zinc-500 uppercase">CTR</p></div>
                                                            </>
                                                        );
                                                    } else if (activeObjective === 'OUTBOUND_TRAFFIC') {
                                                        return (
                                                            <>
                                                                <div><p className="text-xl font-black text-white">${pCpc.toFixed(2)}</p><p className="text-[7px] font-bold text-zinc-500 uppercase">CPC Promedio</p></div>
                                                                <div className="text-right"><p className="text-[14px] font-black text-zinc-300 font-mono">${(pSpend / 1000).toFixed(1)}k</p><p className="text-[7px] font-bold text-zinc-500 uppercase">{t.investment}</p></div>
                                                                <div><p className="text-[14px] font-black text-emerald-400">{(pClicks / 1000).toFixed(1)}k</p><p className="text-[7px] font-bold text-zinc-500 uppercase">Clics Totales</p></div>
                                                                <div className="text-right"><p className="text-[14px] font-black text-blue-400">{(pImps / 1000).toFixed(0)}k</p><p className="text-[7px] font-bold text-zinc-500 uppercase">{t.trafficImp}</p></div>
                                                            </>
                                                        );
                                                    } else if (activeObjective === 'BRAND_AWARENESS') {
                                                        return (
                                                            <>
                                                                <div><p className="text-xl font-black text-white">{(pImps / 1000000).toFixed(2)}M</p><p className="text-[7px] font-bold text-zinc-500 uppercase">Imp. Totales</p></div>
                                                                <div className="text-right"><p className="text-[14px] font-black text-zinc-300 font-mono">${(pSpend / 1000).toFixed(1)}k</p><p className="text-[7px] font-bold text-zinc-500 uppercase">{t.investment}</p></div>
                                                                <div><p className="text-[14px] font-black text-emerald-400">${pCpm.toFixed(2)}</p><p className="text-[7px] font-bold text-zinc-500 uppercase">Costo por Mil (CPM)</p></div>
                                                                <div className="text-right"><p className="text-[14px] font-black text-blue-400">{Math.round(pImps * 0.8 / 1000)}k</p><p className="text-[7px] font-bold text-zinc-500 uppercase">Alcance (Reach)</p></div>
                                                            </>
                                                        );
                                                    } else {
                                                        // Default: SALES
                                                        return (
                                                            <>
                                                                <div><p className="text-xl font-black text-white">{metrics.roas?.toFixed(1) || '0.0'}x</p><p className="text-[7px] font-bold text-zinc-500 uppercase">{t.roas}</p></div>
                                                                <div className="text-right"><p className="text-[14px] font-black text-zinc-300 font-mono">${(pSpend / 1000).toFixed(1)}k</p><p className="text-[7px] font-bold text-zinc-500 uppercase">{t.investment}</p></div>
                                                                <div><p className="text-[14px] font-black text-emerald-400">{pConv.toLocaleString()}</p><p className="text-[7px] font-bold text-zinc-500 uppercase">{t.conversions}</p></div>
                                                                <div className="text-right"><p className="text-[14px] font-black text-blue-400">{(pImps / 1000).toFixed(0)}k</p><p className="text-[7px] font-bold text-zinc-500 uppercase">{t.trafficImp}</p></div>
                                                            </>
                                                        );
                                                    }
                                                })()}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </motion.div>

                        <AnimatePresence mode="wait">
                            {selectedPlatform && (
                                <motion.div key="detail" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="grid grid-cols-1 lg:grid-cols-4 gap-6 overflow-hidden">
                            <div className="lg:col-span-3 bg-zinc-900/40 border border-white/5 rounded-[3.5rem] p-10 text-left">
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: ({ meta: "#1877f2", google: "#fbbc05", tiktok: "#000000", youtube: "#ff0000" } as any)[selectedPlatform] || "#8b5cf6" }} />
                                    <h3 className="text-2xl font-black uppercase text-white tracking-tighter">{t.operativeBreakdown}: {({ meta: t.metaAdsFull, google: t.googleAdsFull, tiktok: t.tiktokAdsFull, youtube: t.youtubeAdsFull } as any)[selectedPlatform] || selectedPlatform.toUpperCase()}</h3>
                                </div>
                                
                                {/* ── PER-PLATFORM EXPERT METRICS SUMMARY ── */}
                                {(() => {
                                    const pm = activeClient.metrics.platformMetrics?.[selectedPlatform] || {};
                                    
                                    // Parse platform data strictly mapping the new payload keys
                                    const platformChartData = (pm.chartData || activeClient.metrics.chartData || []).map((d: any, i: number) => ({
                                        name: d.day,
                                        Revenue: d.revenue,
                                        Spend: d.spend,
                                        ROAS: d.roas,
                                        ConversionsCalc: d.conversions || 0,
                                        CTR_Calc: d.ctr || 0,
                                        CPM_Calc: d.cpm || 0,
                                        Impressions_Calc: d.impressions || 0
                                    }));

                                    const metricsList = [
                                        { id: 'SALES', label: 'Ventas (Performance)', mainVal: `${pm.roas?.toFixed(1) || '0.0'}x`, mainLabel: 'ROAS', color: 'text-emerald-400', chartKey: 'ROAS', chartColor: '#34d399', icon: Zap },
                                        { id: 'LEAD_GENERATION', label: 'Leads (Growth)', mainVal: (pm.conversions || 0).toLocaleString(), mainLabel: 'Conversiones', color: 'text-blue-400', chartKey: 'ConversionsCalc', chartColor: '#60a5fa', icon: Users },
                                        { id: 'OUTBOUND_TRAFFIC', label: 'Tráfico (Engagement)', mainVal: `${((pm.impressions || 0) * 0.012 / 1000).toFixed(1)}k`, mainLabel: 'Clics', color: 'text-purple-400', chartKey: 'CTR_Calc', chartColor: '#c084fc', icon: MousePointer2 },
                                        { id: 'BRAND_AWARENESS', label: 'Branding (Recall)', mainVal: `${((pm.impressions || 0) / 1000).toFixed(0)}k`, mainLabel: 'Impresiones', color: 'text-amber-400', chartKey: 'Impressions_Calc', chartColor: '#fbbf24', icon: Shield }
                                    ];

                                    return (
                                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                                            {metricsList.map((mItem, idx) => (
                                                <div 
                                                    key={idx} 
                                                    onClick={() => setSelectedObjective({
                                                        id: mItem.id,
                                                        label: `${mItem.label} (${selectedPlatform.charAt(0).toUpperCase() + selectedPlatform.slice(1)})`,
                                                        val: mItem.mainVal,
                                                        icon: mItem.icon,
                                                        color: mItem.color,
                                                        bg: "bg-white/[0.02]",
                                                        stats: [
                                                            `$${((pm.spend||0)/1000).toFixed(1)}k inversión`, 
                                                            `${(pm.roas||0).toFixed(1)}x roas prom.`
                                                        ],
                                                        chartKey: mItem.chartKey,
                                                        chartColor: mItem.chartColor,
                                                        customChartData: platformChartData,
                                                        platform: selectedPlatform
                                                    })}
                                                    className="p-4 md:p-6 rounded-[2.5rem] bg-zinc-900/40 border border-white/5 relative overflow-hidden group cursor-pointer hover:bg-white/[0.04] transition-all duration-300 hover:border-white/10"
                                                >
                                                    {/* Background Sparkline Layer */}
                                                    <div className="absolute bottom-0 left-0 right-0 h-2/3 opacity-20 group-hover:opacity-30 transition-opacity pointer-events-none">
                                                        <ResponsiveContainer width="100%" height="100%">
                                                            <AreaChart data={platformChartData}>
                                                                <defs>
                                                                    <linearGradient id={`drill-${selectedPlatform}-${mItem.id}`} x1="0" y1="0" x2="0" y2="1">
                                                                        <stop offset="5%" stopColor={mItem.chartColor} stopOpacity={0.8}/>
                                                                        <stop offset="95%" stopColor={mItem.chartColor} stopOpacity={0}/>
                                                                    </linearGradient>
                                                                </defs>
                                                                <Tooltip 
                                                                    contentStyle={{ background: '#09090b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '8px' }} 
                                                                    itemStyle={{ color: '#fff', fontSize: '9px', fontWeight: 'bold' }} 
                                                                    labelStyle={{ display: 'none' }}
                                                                    cursor={{ stroke: 'rgba(255,255,255,0.1)' }}
                                                                />
                                                                <Area type="monotone" dataKey={mItem.chartKey} stroke={mItem.chartColor} fill={`url(#drill-${selectedPlatform}-${mItem.id})`} strokeWidth={2} isAnimationActive={false} />
                                                            </AreaChart>
                                                        </ResponsiveContainer>
                                                    </div>
                                                    <div className="relative z-10 flex flex-col justify-between h-full space-y-4">
                                                        <div className="flex items-center gap-2">
                                                            <div className={`p-1.5 rounded-xl bg-white/5 ${mItem.color}`}><mItem.icon size={12} /></div>
                                                            <span className="text-[8px] md:text-[9px] font-black uppercase tracking-[0.2em] text-zinc-500 group-hover:text-zinc-400 transition-colors">{mItem.label}</span>
                                                        </div>
                                                        <div>
                                                            <h4 className="text-sm font-bold text-zinc-500 uppercase tracking-widest leading-none mb-1">{mItem.mainLabel}</h4>
                                                            <p className={`text-3xl font-black tracking-tighter ${mItem.color}`}>{mItem.mainVal}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    );
                                })()}
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-white/5 text-[9px] font-black text-zinc-600 uppercase tracking-widest">
                                                <th className="pb-6">{t.campaignTable}</th>
                                                <th className="pb-6">{t.statusTable}</th>
                                                <th className="pb-6 text-right">{t.investmentTable}</th>
                                                <th className="pb-6 text-right">{t.efficiencyRoasTable}</th>
                                                <th className="pb-6 text-right">{t.conversionsTable}</th>
                                            </tr>
                                        </thead>
                                        <tbody className="text-[11px]">
                                            {activeClient.campaigns.filter((c: any) => platformMatch(c, selectedPlatform)).slice(0, 5).map((camp: any) => (
                                                <tr key={camp.id} onClick={() => window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "campaigns", campaignId: camp.id } }))} className="border-b border-white/5 hover:bg-white/[0.02] cursor-pointer">
                                                    <td className="py-6 font-bold text-white truncate max-w-[200px]">{camp.name}</td>
                                                    <td className="py-6"><span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[8px] font-black uppercase border border-emerald-500/20">{t.activeStatusBadge}</span></td>
                                                    <td className="py-6 text-right text-zinc-400 font-mono">${camp.spend.toLocaleString()}</td>
                                                    <td className="py-6 text-right font-black text-emerald-400">{camp.roas}x</td>
                                                    <td className="py-6 text-right text-white font-bold">{camp.conversions}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div className="space-y-6">
                                <div className="bg-zinc-900/40 border border-white/5 rounded-[3rem] p-8">
                                    <h3 className="text-[11px] font-black uppercase text-zinc-500 tracking-[0.2em] mb-6 text-center">{t.spendDistribution || "Distribución de Gasto"}</h3>
                                    {(() => {
                                        const platformCamps = activeClient.campaigns.filter((c: any) => platformMatch(c, selectedPlatform));
                                        const top5 = platformCamps.slice(0, 5);
                                        const pieData = top5.map((c: any) => ({ name: c.name, value: c.spend }));
                                        const COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
                                        return (
                                            <div className="flex flex-col items-center">
                                                <div className="h-[180px] w-full mb-4">
                                                    <ResponsiveContainer>
                                                        <PieChart>
                                                            <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={75} paddingAngle={5} dataKey="value">
                                                                {pieData.map((_: any, index: number) => (<Cell key={index} fill={COLORS[index % COLORS.length]} />))}
                                                            </Pie>
                                                            <Tooltip 
                                                                contentStyle={{ background: '#09090b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} 
                                                                itemStyle={{ color: '#fff', fontSize: '10px' }} 
                                                                formatter={(val: number) => `$${val.toLocaleString()}`}
                                                            />
                                                        </PieChart>
                                                    </ResponsiveContainer>
                                                </div>
                                                <div className="w-full space-y-2 mt-2">
                                                    {top5.map((c: any, i: number) => (
                                                        <div key={i} className="flex items-center justify-between px-2">
                                                            <div className="flex items-center gap-2 overflow-hidden">
                                                                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                                                                <span className="text-[9px] font-bold text-zinc-400 truncate">{c.name}</span>
                                                            </div>
                                                            <span className="text-[9px] font-black text-white tabular-nums">${c.spend.toLocaleString()}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>
                            </div>
                        </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

            <div className="rounded-[3rem] md:rounded-[4rem] bg-[#0a0a0f] border border-white/5 flex flex-col overflow-hidden text-left min-h-[520px] md:min-h-[600px]">
                <div className="p-6 md:p-8 border-b border-white/5 flex items-center justify-between sticky top-0 bg-[#0a0a0f] z-10">
                    <div>
                        <div className="flex items-center gap-3">
                            <Zap className="w-4 h-4 md:w-[18px] md:h-[18px] text-purple-400" />
                            <h3 className="text-base md:text-lg font-black text-white tracking-tighter uppercase">Intel Stream</h3>
                        </div>
                        <p className="text-[8px] md:text-[9px] text-zinc-600 font-bold uppercase tracking-widest mt-1">{t.intelStreamDesc}</p>
                    </div>
                    <button 
                        onClick={() => setShowArchive(true)}
                        className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl md:rounded-2xl px-3 py-2 md:px-4 md:py-2.5 text-[8px] md:text-[9px] font-black text-zinc-500 hover:text-white uppercase tracking-widest transition-all italic flex items-center gap-2"
                    >
                        <Search className="w-2.5 h-2.5 md:w-3 md:h-3" /> <span className="hidden sm:inline">Ver Registro Histórico</span>
                    </button>
                </div>
                <div className="flex-grow p-4 md:p-6 overflow-hidden flex flex-col">
                    {loadingAlerts ? (
                        <div className="p-10 text-center flex flex-col items-center justify-center h-full">
                            <RefreshCw className="w-6 h-6 animate-spin text-zinc-800 mb-4" />
                            <p className="text-[9px] font-black text-zinc-700 uppercase tracking-[0.3em]">{t.syncing || "Sincronizando"}...</p>
                        </div>
                    ) : apiAlerts.length > 0 ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 h-full overflow-hidden">
                            {(() => {
                                const filtered = apiAlerts.filter(a => {
                                    if (!selectedPlatform) return true;
                                    const spMatch = selectedPlatform.toLowerCase();
                                    const aMatch = ((a as any).platform || (a as any).network || (a as any).title || "").toLowerCase();
                                    if (spMatch.includes("meta") || spMatch.includes("facebook") || spMatch.includes("instagram")) {
                                        return aMatch.includes("meta") || aMatch.includes("facebook") || aMatch.includes("instagram");
                                    }
                                    return aMatch.includes(spMatch);
                                });
                                const positive = filtered.filter((a: any) => a.severity === "success");
                                const negative = filtered.filter((a: any) => a.severity !== "success");
                                
                                const renderAlertCard = (alert: any, i: number) => (
                                    <motion.div 
                                        key={`alert-${i}`}
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ delay: i * 0.03 }}
                                        onClick={() => window.dispatchEvent(new CustomEvent("nanoai:navigate", { 
                                            detail: { 
                                                tab: alert.tab || "kpi",
                                                campaignId: alert.campaignId,
                                                adSetId: alert.adSetId,
                                                adId: alert.adId,
                                                suggestion: alert.title,
                                                reasoning: alert.text
                                            } 
                                        }))}
                                        className="flex gap-4 p-4 rounded-3xl bg-white/[0.02] border border-white/[0.05] hover:bg-white/[0.07] hover:border-white/10 cursor-pointer transition-all active:scale-[0.98] group"
                                    >
                                        <div className={`flex-shrink-0 w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center transition-all group-hover:bg-white/10 shadow-lg ${alert.color || "text-purple-400"}`}>
                                            {alert.icon === 'TrendingUp' ? <TrendingUp size={16} /> : 
                                             alert.icon === 'TrendingDown' ? <TrendingDown size={16} /> : 
                                             alert.icon === 'AlertCircle' ? <AlertCircle size={16} /> : 
                                             alert.icon === 'CheckCircle2' ? <CheckCircle2 size={16} /> : 
                                             alert.icon === 'Target' ? <Target size={16} /> :
                                             alert.icon === 'ShoppingCart' ? <ShoppingCart size={16} /> :
                                             alert.icon === 'Activity' ? <Activity size={16} /> :
                                             alert.icon === 'Globe' ? <Globe size={16} /> :
                                             alert.icon === 'Shield' ? <Shield size={16} /> :
                                             alert.icon === 'MousePointer2' ? <MousePointer2 size={16} /> :
                                             alert.icon === 'Award' ? <TrendingUp size={16} /> :
                                              alert.icon === 'Zap' ? <Zap size={16} /> :
                                              <Zap size={16} />}
                                        </div>
                                        <div className="space-y-2 w-full text-left min-w-0 flex flex-col justify-between">
                                            <div>
                                                <div className="flex items-start justify-between gap-2 mb-1">
                                                    <h4 className="text-[10px] font-black text-white uppercase italic group-hover:text-amber-400 transition-colors tracking-tight line-clamp-2 leading-tight pr-2">{alert.title}</h4>
                                                    <span className="text-[7.5px] font-black text-zinc-600 uppercase tracking-widest flex-shrink-0 pt-0.5">{alert.time}</span>
                                                </div>
                                                <p className="text-[9.5px] text-zinc-400/90 font-medium leading-relaxed tracking-wide lowercase first-letter:uppercase line-clamp-3">
                                                    {alert.text}
                                                </p>
                                            </div>
                                            <div className="pt-1 flex">
                                                <button 
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        window.dispatchEvent(new CustomEvent("nanoai:assistant:discuss", { detail: { alert } }));
                                                    }}
                                                    className="flex items-center gap-1 text-[8px] font-black text-purple-400 hover:text-purple-300 transition-colors uppercase tracking-widest bg-purple-500/10 hover:bg-purple-500/20 px-2.5 py-1.5 rounded-lg w-max"
                                                >
                                                    <Sparkles size={10} /> Discutir
                                                </button>
                                            </div>
                                        </div>
                                    </motion.div>
                                );

                                return (
                                    <>
                                        <div className="bg-emerald-500/[0.02] border border-emerald-500/10 rounded-[2rem] p-4 flex flex-col h-full overflow-hidden">
                                            <div className="flex items-center gap-2 mb-4 px-2">
                                                <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                                                    <TrendingUp size={14} />
                                                </div>
                                                <h4 className="text-emerald-400 text-[10px] font-black tracking-widest uppercase italic">Oportunidades Escala</h4>
                                                <span className="ml-auto text-[8px] font-black text-emerald-500/50 uppercase tracking-widest">{positive.length} HALLAZGOS</span>
                                            </div>
                                            <div className="space-y-3 overflow-y-auto custom-scrollbar pr-2 flex-grow">
                                                {positive.length > 0 ? positive.slice(0, 5).map(renderAlertCard) : (
                                                    <div className="p-8 text-center opacity-40">
                                                        <CheckCircle2 size={24} className="mx-auto mb-3 text-emerald-500" />
                                                        <p className="text-[9px] font-black uppercase text-emerald-400 tracking-widest leading-loose">No hay oportunidades<br/>suficientes para escalar</p>
                                                    </div>
                                                )}
                                                {positive.length > 5 && (
                                                    <button onClick={() => setShowArchive(true)} className="w-full text-center py-2 text-[9px] font-black text-emerald-400/50 hover:text-emerald-400 uppercase tracking-widest transition-colors italic group flex justify-center items-center gap-1.5 mt-2">
                                                        <span className="group-hover:mr-1 transition-all">+ {positive.length - 5} MÁS EN REGISTRO</span> <Globe size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                        <div className="bg-rose-500/[0.02] border border-rose-500/10 rounded-[2rem] p-4 flex flex-col h-full overflow-hidden">
                                            <div className="flex items-center gap-2 mb-4 px-2">
                                                <div className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400">
                                                    <AlertCircle size={14} />
                                                </div>
                                                <h4 className="text-rose-400 text-[10px] font-black tracking-widest uppercase italic">Diagnósticos / Alertas</h4>
                                                <span className="ml-auto text-[8px] font-black text-rose-500/50 uppercase tracking-widest">{negative.length} DETECCIÓN</span>
                                            </div>
                                            <div className="space-y-3 overflow-y-auto custom-scrollbar pr-2 flex-grow">
                                                {negative.length > 0 ? negative.slice(0, 5).map(renderAlertCard) : (
                                                    <div className="p-8 text-center opacity-40">
                                                        <CheckCircle2 size={24} className="mx-auto mb-3 text-emerald-500" />
                                                        <p className="text-[9px] font-black uppercase text-emerald-400 tracking-widest leading-loose">Todo nominal.<br/>0 Alertas críticas.</p>
                                                    </div>
                                                )}
                                                {negative.length > 5 && (
                                                    <button onClick={() => setShowArchive(true)} className="w-full text-center py-2 text-[9px] font-black text-rose-400/50 hover:text-rose-400 uppercase tracking-widest transition-colors italic group flex justify-center items-center gap-1.5 mt-2">
                                                        <span className="group-hover:mr-1 transition-all">+ {negative.length - 5} MÁS EN REGISTRO</span> <Globe size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    ) : (
                        <div className="p-12 text-center space-y-4 flex flex-col items-center justify-center h-full">
                            <div className="w-12 h-12 rounded-full bg-emerald-500/5 border border-emerald-500/10 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/5">
                                <CheckCircle2 size={20} className="text-emerald-500/50" />
                            </div>
                            <p className="text-[9px] font-black text-zinc-700 uppercase tracking-[0.4em]">{t.integrityOk} — {t.allNominal}</p>
                        </div>
                    )}
                </div>
            </div>




            <AnimatePresence>
                {selectedAsset && (
                    <AssetModal asset={selectedAsset} color={activeClient?.color || "#8b5cf6"} onClose={() => setSelectedAsset(null)} />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {selectedObjective && (
                    <ObjectiveDrilldownModal obj={selectedObjective} onClose={() => setSelectedObjective(null)} />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showArchive && (
                    <TacticalArchive onClose={() => setShowArchive(false)} />
                )}
            </AnimatePresence>
        </div>
    );
}
