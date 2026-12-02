"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import {
    LayoutDashboard, Megaphone, Calendar, PenTool, Bot, Shield, Settings,
    ChevronDown, Bell, BarChart3, Users, Building2, Plus,
    CheckCircle, AlertCircle, Link2, Wand2, LogOut, Video, Leaf,
    Target, Globe, Command, Search, AtSign, ChevronRight, Activity, Zap, RefreshCw,
    ArrowLeft, Brain
} from "lucide-react";
import dynamic from "next/dynamic";
import { RegisterWorkspaceModal } from "./RegisterWorkspaceModal";
import PerformanceAlerts from "./PerformanceAlerts";
import SovereignAssistant from "./SovereignAssistant";
import TabErrorBoundary from "./TabErrorBoundary";
import axios from "axios";

const KERNEL = "";

const ExecutiveSummary = dynamic(() => import("./ExecutiveSummary"), { ssr: false });
const WallOfSuccess = dynamic(() => import("./WallOfSuccess"), { ssr: false });
const CampaignsView = dynamic(() => import("./CampaignsView"), { ssr: false });
const CopywriterStudio = dynamic(() => import("./CopywriterStudio"), { ssr: false });
const CreativePipeline = dynamic<{ initialWinner?: any | null; onWinnerConsumed?: () => void }>(() => import("./CreativePipeline"), { ssr: false });
const IntegrationsView = dynamic(() => import("./IntegrationsView"), { ssr: false });
const AccountsManagerView = dynamic(() => import("./AccountsManagerView"), { ssr: false });
const VideoStudio = dynamic(() => import("./VideoStudio"), { ssr: false });
const OrganicStudio = dynamic(() => import("./OrganicStudio"), { ssr: false });
const CompanySettingsView = dynamic(() => import("./CompanySettingsView"), { ssr: false });
const PerformanceView = dynamic(() => import("./PerformanceView"), { ssr: false });
const AutopilotView = dynamic(() => import("./AutopilotView"), { ssr: false });
const AgentMemoryView = dynamic(() => import("./AgentMemoryView"), { ssr: false });

type Tab = "overview" | "campaigns" | "create" | "organic" | "video" | "agents" | "kpi" | "integrations" | "autopilot" | "memory";

export default function DashboardLayout() {
    const { 
        activeWorkspace, setActiveWorkspace, updateWorkspace,
        activeClient, setActiveClient, updateClient,
        workspaces, onboarded, setOnboarded,
        activeObjective, setActiveObjective
    } = useWorkspace();
    const { t, lang } = useLang();
    const [activeTab, setActiveTab] = useState<Tab>("overview");
    const [wsDropdown, setWsDropdown] = useState(false);
    const [clientDropdown, setClientDropdown] = useState(false);
    const [showRegister, setShowRegister] = useState(false);
    const [pipelineWinner, setPipelineWinner] = useState<any | null>(null);
    const [apiLatency, setApiLatency] = useState(48);
    const [isSyncing, setIsSyncing] = useState(false);
    const [showSyncPanel, setShowSyncPanel] = useState(false);
    const [navTarget, setNavTarget] = useState<{ 
        tab: Tab; 
        campaignId: string | null; 
        adSetId: string | null; 
        adId: string | null;
        suggestion?: string;
        reasoning?: string;
        timestamp: number 
    }>({
        tab: "overview",
        campaignId: null,
        adSetId: null,
        adId: null,
        timestamp: 0
    });
    const [schedulerState, setSchedulerState] = useState<"ACTIVE" | "SLEEP">("ACTIVE");
    const [navHistory, setNavHistory] = useState<Tab[]>(["overview"]);
    
    const switchTab = (tab: Tab) => {
        setNavHistory(prev => [...prev.slice(-10), tab]);
        setActiveTab(tab);
    };

    const handleBack = () => {
        if (navHistory.length > 1) {
            const newHistory = [...navHistory];
            newHistory.pop(); // Remove current
            const prev = newHistory[newHistory.length - 1];
            setNavHistory(newHistory);
            setActiveTab(prev);
        }
    };

    const handleSignOut = () => { setOnboarded(false); };

    // ── Fresh-session cleanup (triggered by ?fresh=1 from the .bat launcher) ──
    useEffect(() => {
        if (typeof window === "undefined") return;
        const params = new URLSearchParams(window.location.search);
        if (params.get("fresh") === "1") {
            // Wipe all NanoAI persistent keys
            const keysToDelete: string[] = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && (key.startsWith("nanoai_draft_") || key.startsWith("nanoai_pipeline") || key === "sovereign_session")) {
                    keysToDelete.push(key);
                }
            }
            keysToDelete.forEach(k => localStorage.removeItem(k));
            sessionStorage.removeItem("nanoai_pipeline_winner");
            // Remove ?fresh=1 from URL without reloading
            const cleanUrl = window.location.pathname + window.location.hash;
            window.history.replaceState({}, "", cleanUrl);
            console.log(`[NanoAI] Fresh session: cleared ${keysToDelete.length} draft key(s).`);
        }
    }, []);

    // Listen for programmatic tab navigation from child components
    useEffect(() => {
        const handler = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail?.tab) {
                if (detail.tab === "back") {
                    setNavHistory(prev => {
                        if (prev.length > 1) {
                            const newHistory = [...prev];
                            newHistory.pop(); // remove current
                            const previousTab = newHistory[newHistory.length - 1];
                            setNavTarget(curr => ({ ...curr, tab: previousTab }));
                            return newHistory;
                        }
                        setNavTarget(curr => ({ ...curr, tab: "overview" as Tab }));
                        return ["overview"];
                    });
                } else {
                    setNavHistory(prev => [...prev.slice(-10), detail.tab as Tab]);
                    setNavTarget({
                        tab: detail.tab as Tab,
                        campaignId: detail.campaignId || null,
                        adSetId: detail.adSetId || null,
                        adId: detail.adId || null,
                        suggestion: detail.suggestion,
                        reasoning: detail.reasoning,
                        timestamp: Date.now()
                    });
                }
            }
            if (detail?.winner) setPipelineWinner(detail.winner);
        };
        window.addEventListener("nanoai:navigate", handler);
        return () => window.removeEventListener("nanoai:navigate", handler);
    }, []);

    // Sync activeTab with navTarget
    useEffect(() => {
        setActiveTab(navTarget.tab);
    }, [navTarget]);

    useEffect(() => {
        const checkStatus = async () => {
            try {
                const start = performance.now();
                const res = await axios.get(`${KERNEL}/api/health`);
                const end = performance.now();
                setApiLatency(Math.round(end - start));
                setSchedulerState(res.data.status === "online" ? "ACTIVE" : "SLEEP");
            } catch (err) {
                setApiLatency(0);
                setSchedulerState("SLEEP");
            }
        };
        const interval = setInterval(() => {
            checkStatus();
        }, 30000);
        checkStatus();
        return () => clearInterval(interval);
    }, []);

    if (!activeWorkspace?.id) {
        return (
            <div className="min-h-screen bg-[#050507] text-white flex items-center justify-center flex-col gap-4">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center animate-pulse" style={{ background: "linear-gradient(135deg, #7c3aed, #8b5cf6)" }}>
                    <BarChart3 className="text-white w-4 h-4" />
                </div>
                <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">{t.startingEngine}</p>
            </div>
        );
    }

    const safeClient = activeClient || {
        id: 0,
        key: "empty",
        name: t.noClient,
        industry: "None",
        logo: "/assets/ecostyle/ad_02.jpg",
        color: "#8b5cf6",
        metrics: { roas: 0, cpa: 0, ctr: 0, conversions: 0, weeklyChange: {} },
        kpiConfig: { targetRoas: 1, targetCpa: 100, minCtr: 1 },
        apiConnections: [],
        nextActions: []
    } as any;

    const color = safeClient.color;
    const m = safeClient.metrics;
    const isAgency = activeWorkspace.type === "agency";

    const NAV_ITEMS: { id: Tab; icon: any; label: string }[] = [
        { id: "overview", icon: Target, label: t.overview },
        { id: "campaigns", icon: Megaphone, label: t.campaigns },
        { id: "kpi", icon: Activity, label: "Rendimiento e IA" },
        { id: "create", icon: Wand2, label: t.create },
        { id: "organic", icon: Leaf, label: t.organicStudio },
        { id: "video", icon: Video, label: t.videoStudio },
        { id: "autopilot", icon: Zap, label: "Autopilot" },
        { id: "memory", icon: Brain, label: "Memoria de Agente" },
        { id: "integrations", icon: Settings, label: t.settings },
    ];

    return (
        <div className="min-h-screen bg-[#050507] text-white flex" style={{ fontFamily: "var(--font-geist-sans, Inter, sans-serif)" }}>
            {/* Ambient glow */}
            <div className="fixed top-0 right-0 w-[600px] h-[600px] rounded-full blur-[280px] pointer-events-none transition-all duration-700"
                style={{ background: `${color}07`, transform: "translate(30%, -30%)" }} />
            <div className="fixed bottom-0 left-0 w-[500px] h-[500px] rounded-full blur-[250px] pointer-events-none transition-all duration-700"
                style={{ background: `${color}05`, transform: "translate(-30%, 30%)" }} />

            {/* LEFT SIDEBAR */}
            <aside className="w-[194px] flex-shrink-0 flex flex-col h-screen sticky top-0 border-r border-white/5"
                style={{ background: "rgba(8,8,12,0.98)", backdropFilter: "blur(20px)" }}>

                <div className="p-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg">
                                <BarChart3 className="text-black w-3 h-3 stroke-[3px]" />
                            </div>
                            <div>
                                <p className="text-white font-black text-[11px] leading-none tracking-tighter">NanoAI</p>
                                <p className="text-zinc-800 text-[6px] font-black uppercase tracking-widest mt-0.5 opacity-40">Sovereign OS</p>
                            </div>
                        </div>
                        {navHistory.length > 1 && (
                            <button
                                onClick={handleBack}
                                className="p-1.5 rounded-lg bg-white/5 border border-white/5 text-zinc-500 hover:text-white transition-all shadow-sm"
                            >
                                <ArrowLeft size={12} />
                            </button>
                        )}
                    </div>
                </div>

                {/* Workspace switcher */}
                <div className="p-1.5 border-b border-white/5">
                    <p className="text-[6px] font-black text-zinc-800 uppercase tracking-widest mb-1 px-1.5 leading-none">
                        {isAgency ? t.agency : t.company}
                    </p>
                    <div className="relative">
                        <button onClick={() => { setWsDropdown(d => !d); setClientDropdown(false); }}
                            className="w-full flex items-center gap-2 p-1.5 rounded hover:bg-white/4 transition-all">
                        <div className="relative group/ws-logo w-6 h-6 rounded overflow-hidden flex-shrink-0 border border-white/10" onClick={e => e.stopPropagation()}>
                            <img src={activeWorkspace.logo} alt={activeWorkspace.name} className="w-full h-full object-cover" />
                            <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer z-10" title={t.changeAgencyLogo} 
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                        updateWorkspace({ ...activeWorkspace, logo: reader.result as string });
                                    };
                                    reader.readAsDataURL(file);
                                }}
                            />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/ws-logo:opacity-100 transition-opacity pointer-events-none">
                                <PenTool className="w-2 h-2 text-white" />
                            </div>
                        </div>
                            <div className="flex-grow min-w-0 text-left">
                                <p className="text-white text-[9px] font-black underline decoration-white/10 underline-offset-2 truncate">{activeWorkspace.name}</p>
                                <p className="text-zinc-800 text-[6px] font-bold uppercase">{activeWorkspace.type === "solo" ? t.solo : t.agency}</p>
                            </div>
                            <ChevronDown className={`w-2 h-2 text-zinc-800 transition-transform flex-shrink-0 ${wsDropdown ? "rotate-180" : ""}`} />
                        </button>

                        <AnimatePresence>
                            {wsDropdown && (
                                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                                    className="absolute top-full left-0 right-0 mt-1 rounded-xl border border-white/8 z-50 overflow-hidden"
                                    style={{ background: "rgba(14,14,20,0.98)", backdropFilter: "blur(20px)" }}>
                                    {workspaces.map(ws => (
                                        <div key={ws.id} className={`flex items-center gap-1 ${ws.id === activeWorkspace.id ? "bg-white/3" : ""}`}>
                                            <button onClick={() => { setActiveWorkspace(ws); setWsDropdown(false); }}
                                                className="flex-grow flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/4 transition-all text-left">
                                                <div className="w-6 h-6 rounded-lg overflow-hidden flex-shrink-0 border border-white/10">
                                                    <img src={ws.logo} alt={ws.name} className="w-full h-full object-cover" />
                                                </div>
                                                <div className="flex-grow min-w-0">
                                                    <p className="text-white text-[10px] font-black truncate">{ws.name}</p>
                                                    <p className="text-zinc-600 text-[7px]">{ws.type === "agency" ? `${ws.clients.length} ${t.clientsCount}` : t.solo}</p>
                                                </div>
                                                {ws.id === activeWorkspace.id && <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: ws.color }} />}
                                            </button>
                                            <button onClick={() => { setActiveWorkspace(ws); setWsDropdown(false); setActiveTab("integrations"); }}
                                                className="px-2 py-2.5 text-zinc-700 hover:text-white transition-colors flex-shrink-0" title={t.settings}>
                                                <Settings className="w-3 h-3" />
                                            </button>
                                        </div>
                                    ))}
                                    {/* Add new workspace */}
                                    <button onClick={() => { setWsDropdown(false); setShowRegister(true); }}
                                        className="w-full flex items-center gap-3.5 p-5 transition-all text-left border-t border-white/5 group relative overflow-hidden"
                                        style={{ background: "rgba(139,92,246,0.08)" }}>
                                        {/* Ambient glow effect */}
                                        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-purple-500/5 to-purple-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                                        
                                        <div className="w-9 h-9 rounded-xl border-2 border-dashed border-purple-500/40 flex items-center justify-center bg-purple-500/10 group-hover:bg-purple-500 group-hover:border-purple-500 group-hover:scale-110 transition-all duration-300 shadow-[0_0_15px_rgba(139,92,246,0.2)]">
                                            <Plus className="w-5 h-5 text-purple-400 group-hover:text-white" />
                                        </div>
                                        <div>
                                            <p className="text-white text-[11px] font-black tracking-tight group-hover:text-purple-300 transition-colors uppercase">
                                                {t.newCompanyOrAgency}
                                            </p>
                                            <p className="text-zinc-600 text-[8px] font-bold uppercase tracking-widest mt-0.5 group-hover:text-zinc-400 transition-colors">
                                                {t.registerNewProperty}
                                            </p>
                                        </div>
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Client switcher (agency only) */}
                    {isAgency && (
                        <div className="relative mt-1.5">
                            <p className="text-[6px] font-black text-zinc-800 uppercase tracking-widest mb-1 px-1.5 leading-none">{t.client}</p>
                            <button onClick={() => { setClientDropdown(d => !d); setWsDropdown(false); }}
                                className="w-full flex items-center gap-2 p-1.5 rounded hover:bg-white/4 transition-all">
                                <div className="relative group/cli-logo w-5 h-5 rounded overflow-hidden flex-shrink-0 border border-white/10" onClick={e => e.stopPropagation()}>
                                    <img src={safeClient.logo} alt={safeClient.name} className="w-full h-full object-cover" />
                                    <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer z-10" title={t.changeClientLogo} 
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (!file) return;
                                            const reader = new FileReader();
                                            reader.onloadend = () => {
                                                if (activeClient) updateClient({ ...activeClient, logo: reader.result as string });
                                            };
                                            reader.readAsDataURL(file);
                                        }}
                                    />
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/cli-logo:opacity-100 transition-opacity pointer-events-none">
                                        <PenTool className="w-2 h-2 text-white" />
                                    </div>
                                </div>
                                <p className="flex-grow text-left text-[9px] font-black text-white truncate">{safeClient.name}</p>
                                <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: color }} />
                                <ChevronDown className={`w-2 h-2 text-zinc-700 transition-transform flex-shrink-0 ${clientDropdown ? "rotate-180" : ""}`} />
                            </button>
                            <AnimatePresence>
                                {clientDropdown && (
                                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                                        className="absolute top-full left-0 right-0 mt-1 rounded-xl border border-white/8 z-50 overflow-hidden"
                                        style={{ background: "rgba(14,14,20,0.98)", backdropFilter: "blur(20px)" }}>
                                        {activeWorkspace.clients.map((c: any) => (
                                            <button key={c.id} onClick={() => { setActiveClient(c); setClientDropdown(false); }}
                                                className={`w-full flex items-center gap-2.5 p-2.5 hover:bg-white/4 transition-all text-left ${c.id === safeClient.id ? "bg-white/3" : ""}`}>
                                                <div className="w-5 h-5 rounded-md overflow-hidden border border-white/10 flex-shrink-0">
                                                    <img src={c.logo} alt={c.name} className="w-full h-full object-cover" />
                                                </div>
                                                <div className="flex-grow min-w-0">
                                                    <p className="text-white text-[10px] font-black truncate">{c.name}</p>
                                                    <p className="text-[7px] font-bold" style={{ color: c.color }}>{c.metrics.roas.toFixed(1)}x ROAS</p>
                                                </div>
                                                {/* API status */}
                                                {c.apiConnections.some(a => a.connected) ? (
                                                    <CheckCircle className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                                                ) : (
                                                    <AlertCircle className="w-3 h-3 text-zinc-600 flex-shrink-0" />
                                                )}
                                            </button>
                                        ))}
                                        {/* Add new client */}
                                        <button onClick={() => { setClientDropdown(false); setActiveTab("integrations"); }}
                                            className="w-full flex items-center gap-2.5 p-2.5 hover:bg-white/4 transition-all text-left border-t border-white/5">
                                            <div className="w-5 h-5 rounded-md border-2 border-dashed border-white/20 flex items-center justify-center flex-shrink-0">
                                                <Plus className="w-2.5 h-2.5 text-zinc-500" />
                                            </div>
                                            <p className="text-zinc-400 text-[9px] font-black">{t.addClient}</p>
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                </div>

                {/* Client mini-stats (solo only) */}
                {!isAgency && (
                    <div className="mx-2 p-2 rounded mb-1 mt-1" style={{ background: `${color}06`, border: `1px solid ${color}12` }}>
                        <div className="grid grid-cols-2 gap-1.5">
                            {[
                                { label: "ROAS", value: `${m.roas.toFixed(1)}x`, good: m.roas >= safeClient.kpiConfig.targetRoas },
                                { label: "CPA", value: `$${m.cpa}`, good: m.cpa <= safeClient.kpiConfig.targetCpa },
                                { label: "CTR", value: `${m.ctr}%`, good: m.ctr >= safeClient.kpiConfig.minCtr },
                                { label: "Conv.", value: m.conversions, good: true },
                            ].map((item, i) => (
                                <div key={i}>
                                    <p className="text-[6px] text-zinc-800 font-black uppercase tracking-wider">{item.label}</p>
                                    <p className="text-[10px] font-black" style={{ color: item.good ? "#10b981" : "#f59e0b" }}>{item.value}</p>
                                </div>
                            ))}
                        </div>
                        {/* API connections */}
                        <div className="flex gap-1 mt-1.5 pt-1.5 border-t border-white/5 overflow-hidden">
                            {safeClient.apiConnections.slice(0, 3).map((api: any) => (
                                <div key={api.service} className="flex items-center gap-1 border border-white/5 px-1 rounded bg-black/20">
                                    <div className={`w-1 h-1 rounded-full ${api.connected ? "bg-emerald-500" : "bg-zinc-800"}`} />
                                    <span className="text-[6px] text-zinc-700 font-bold capitalize">{api.service}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Navigation */}
                <nav className="flex-grow px-2 py-1 overflow-y-auto custom-scrollbar">
                    <div className="space-y-0.5">
                        {NAV_ITEMS.map(item => {
                            const isActive = activeTab === item.id;
                            return (
                                <button key={item.id} onClick={() => switchTab(item.id)}
                                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-all relative overflow-hidden"
                                    style={{
                                        background: isActive ? `${color}10` : "transparent",
                                        color: isActive ? color : "#52525b"
                                    }}>
                                    {isActive && <div className="absolute left-0 top-1/4 bottom-1/4 w-0.5 rounded-r-full" style={{ background: color }} />}
                                    <item.icon className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? "opacity-100" : "opacity-40"}`} />
                                    <span className="text-[11px] font-black uppercase tracking-tight">{item.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </nav>



                {/* Bottom: Next actions badge */}
                {safeClient.nextActions.filter((a: any) => a.priority === "high").length > 0 && (
                    <div className="m-3 p-3 rounded-xl cursor-pointer hover:opacity-90 transition-opacity"
                        style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}
                        onClick={() => switchTab("overview")}>
                        <p className="text-[8px] font-black text-red-400 uppercase tracking-widest">
                            {safeClient.nextActions.filter((a: any) => a.priority === "high").length} {t.urgentActions}
                        </p>
                        <p className="text-[9px] text-zinc-400 mt-0.5 truncate">{safeClient.nextActions[0]?.title}</p>
                    </div>
                )}

                <div className="p-2 border-t border-white/5 bg-black/20">
                    <div className="flex items-center gap-2 p-1.5">
                        <div className="w-6 h-6 rounded overflow-hidden border border-white/10 shadow-sm">
                            <img src={activeWorkspace.logo} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-grow min-w-0">
                            <p className="text-white text-[9px] font-black truncate">{activeWorkspace.ownerName}</p>
                            <p className="text-zinc-800 text-[6px] font-bold uppercase">{activeWorkspace.type === "agency" ? t.agencyLabel : t.client}</p>
                        </div>
                        <button onClick={handleSignOut} title={t.signOut} className="p-1.5 rounded-md text-zinc-800 hover:text-rose-500 hover:bg-rose-500/10 transition-all">
                            <LogOut className="w-3 h-3" />
                        </button>
                    </div>
                </div>

                {/* Register modal */}
                {showRegister && <RegisterWorkspaceModal onClose={(ws) => { setShowRegister(false); if (ws) { setActiveWorkspace(ws); setActiveClient(ws.clients?.[0] || null); } }} />}
            </aside>

            {/* MAIN CONTENT */}
            <main className="flex-grow min-w-0 flex flex-col h-screen overflow-hidden">
                {/* Top header bar */}
                <header className="h-10 flex items-center justify-between px-3 flex-shrink-0"
                    style={{ background: "rgba(8,8,12,0.6)", backdropFilter: "blur(24px) saturate(160%)", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                    <div className="flex items-center gap-4">
                    {/* Sovereign AI Pulse Monitor */}
                    <div
                            className="hidden md:flex items-center gap-2.5 px-2.5 py-1 rounded-lg bg-white/[0.01] border border-white/5 relative cursor-pointer hover:border-white/10 transition-all"
                            onClick={() => setShowSyncPanel(p => !p)}
                        >
                        <div className="relative">
                            <Activity size={10} className={schedulerState === "ACTIVE" ? "text-emerald-500" : "text-amber-500"} />
                            <motion.div
                                animate={{ scale: [1, 1.4, 1], opacity: [0.4, 0, 0.4] }}
                                transition={{ duration: 2, repeat: Infinity }}
                                className={`absolute inset-0 rounded-full blur-sm ${schedulerState === "ACTIVE" ? "bg-emerald-500" : "bg-amber-500"}`}
                            />
                        </div>
                        <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-black text-white uppercase tracking-tight">{t.v10ProSystem}</span>
                                <span className={`px-1 py-0.5 rounded text-[6px] font-black uppercase ${schedulerState === "ACTIVE" ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"}`}>
                                    {schedulerState === "ACTIVE" ? t.activeSystem : t.sleepSystem}
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-[7px] font-bold text-zinc-700 uppercase">{apiLatency}ms</span>
                                <span className="text-[7px] font-bold text-blue-500/70 uppercase">Sync: {activeWorkspace.name.split(' ')[0]}</span>
                            </div>
                        </div>

                        {/* Force Sync Panel — click-toggled, does not overlay content */}
                        {showSyncPanel && (
                            <div
                                className="fixed top-10 left-[194px] mt-1 p-3 rounded-xl border border-white/10 z-[100] w-52 shadow-2xl"
                                style={{ background: "rgba(14,14,20,0.98)", backdropFilter: "blur(20px)" }}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-[10px] text-white font-black uppercase tracking-widest">V10 Sync Control</p>
                                    <button onClick={() => setShowSyncPanel(false)} className="text-zinc-600 hover:text-white transition-colors text-[10px]">✕</button>
                                </div>
                                <button
                                    onClick={async (e) => {
                                        e.stopPropagation();
                                        setIsSyncing(true);
                                        setShowSyncPanel(false);
                                        try {
                                            await axios.post(`${KERNEL}/api/v10/sync/forced`, {
                                                workspace_id: activeWorkspace.id,
                                                platform: "meta"
                                            });
                                            alert(t.forceSyncSuccess);
                                        } catch (err) {
                                            alert(t.forceSyncError);
                                        } finally {
                                            setIsSyncing(false);
                                        }
                                    }}
                                    className="w-full py-2 mb-1 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg text-[9px] font-black text-emerald-400 uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                                >
                                    <RefreshCw size={10} className={isSyncing ? "animate-spin" : ""} />
                                    {t.forceSyncNow}
                                </button>
                                <button
                                    onClick={() => setShowSyncPanel(false)}
                                    className="w-full py-2 bg-white/5 hover:bg-white/10 rounded-lg text-[9px] font-black text-zinc-400 uppercase tracking-widest transition-all"
                                >
                                    {t.backToFleet || "Volver a la Flota"}
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-4 group/header-cli">
                        <div className="h-px w-4 rounded-full bg-zinc-800" />
                        


                        <div className="flex flex-col relative">
                            <p className="text-white font-black text-xs tracking-tight leading-none mb-0.5">{safeClient.name}</p>
                            <div className="flex items-center gap-1.5">
                                <span className="text-[7px] text-zinc-700 font-bold uppercase tracking-widest leading-none">
                                    {safeClient.industry} · {NAV_ITEMS.find(n => n.id === activeTab)?.label}
                                </span>
                            </div>

                            {/* Fast Copy Button */}
                            <button 
                                onClick={() => {
                                    navigator.clipboard.writeText(window.location.href);
                                    const btn = document.getElementById('copy-indicator');
                                    if (btn) {
                                        btn.style.opacity = '1';
                                        setTimeout(() => btn.style.opacity = '0', 2000);
                                    }
                                }}
                                className="absolute -right-6 top-1/2 -translate-y-1/2 p-1 rounded-md text-zinc-700 hover:text-white hover:bg-white/5 transition-all opacity-0 group-hover/header-cli:opacity-100"
                                title={t.copyAccessLink}
                            >
                                <Link2 size={12} />
                            </button>
                            <span id="copy-indicator" className="absolute -right-16 top-1/2 -translate-y-1/2 text-[8px] font-black text-emerald-400 uppercase tracking-widest opacity-0 transition-opacity pointer-events-none">
                                {t.copied}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">


                        {/* Settings shortcut */}
                        <button onClick={() => switchTab("integrations")}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[8px] font-black uppercase text-zinc-600 hover:text-white transition-colors border border-white/5">
                            <Settings className="w-3 h-3" />
                        </button>

                        <Bell className="w-3.5 h-3.5 text-zinc-800 hover:text-white transition-colors cursor-pointer" />
                    </div>
                </header>

                {/* Tab content — CSS fade only, no AnimatePresence mode=wait (caused freeze on async state updates during exit) */}
                <div className="flex-grow overflow-y-auto custom-scrollbar min-h-full" style={{ background: "rgba(5,5,7,0.9)" }}>
                    <div className={activeTab === "create" ? "h-full" : "p-3 min-h-full"}>
                            {activeTab === "overview" && (
                                <div className="space-y-8">
                                    {/* Next Actions banner */}
                                    {safeClient.nextActions.length > 0 && (
                                        <div className="rounded-2xl overflow-hidden" style={{ background: "rgba(12,12,16,0.9)", border: "1px solid rgba(255,255,255,0.05)" }}>
                                            <div className="px-5 py-3 border-b border-white/5 flex items-center justify-between">
                                                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                                                    ⚡ {t.aiRecommendedActions}
                                                </p>
                                                <span className="text-[8px] font-black text-zinc-600">{safeClient.name}</span>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-3 divide-x divide-white/5">
                                                {safeClient.nextActions.slice(0, 3).map((action: any, i: any) => {
                                                    let targetTab = "campaigns";
                                                    if (action.type === "platform" || action.title.includes("Conectar") || action.title.includes("Configurar")) targetTab = "integrations";
                                                    else if (action.type === "creative" || action.title.includes("Creative") || action.title.includes("Creativa")) targetTab = "create";
                                                    else if (action.type === "campaign" || action.title.includes("Campaña") || action.title.includes("Escalado")) targetTab = "campaigns";
                                                    
                                                    return (
                                                    <button key={i} 
                                                        onClick={() => switchTab(targetTab as Tab)}
                                                        className="p-4 text-left hover:bg-white/2 transition-all group">
                                                        <div className="flex items-start gap-2">
                                                            <span className={`text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full flex-shrink-0 mt-0.5 ${action.priority === "high" ? "bg-red-500/20 text-red-400" : action.priority === "medium" ? "bg-yellow-500/20 text-yellow-400" : "bg-blue-500/20 text-blue-400"}`}>
                                                                {action.priority === "high" ? t.urgent : action.priority === "medium" ? t.soon : t.planned}
                                                            </span>
                                                        </div>
                                                        <p className="text-white font-black text-xs mt-1.5">{action.title}</p>
                                                        <p className="text-zinc-600 text-[9px] mt-0.5">{action.description}</p>
                                                        <p className="text-[9px] font-black mt-2" style={{ color }}>→ {action.expectedImpact}</p>
                                                    </button>
                                                )})}
                                            </div>
                                        </div>
                                    )}
                            <TabErrorBoundary label="Estado de Mando">
                                    <ExecutiveSummary />
                                    <WallOfSuccess />
                                </TabErrorBoundary>
                            </div>
                            )}

                            {activeTab === "kpi" && <TabErrorBoundary label="Rendimiento e IA"><PerformanceView key={navTarget.timestamp} initialCampaignId={navTarget.campaignId} initialAdSetId={navTarget.adSetId} /></TabErrorBoundary>}
                            {activeTab === "campaigns" && (
                                <TabErrorBoundary label="Campañas">
                                <CampaignsView 
                                    key={`${navTarget.campaignId || "fleet"}-${navTarget.adSetId || "root"}`}
                                    initialCampaignId={navTarget.campaignId} 
                                    initialAdSetId={navTarget.adSetId}
                                    initialAdId={navTarget.adId}
                                    interactionId={navTarget.timestamp}
                                    suggestion={navTarget.suggestion}
                                    reasoning={navTarget.reasoning}
                                    onBack={handleBack}
                                    onSelectionCleared={() => setNavTarget(prev => ({ ...prev, tab: "campaigns", campaignId: null, adSetId: null, suggestion: undefined, reasoning: undefined, timestamp: Date.now() }))}
                                />
                                </TabErrorBoundary>
                            )}

                            {/* Always mount CreativePipeline to preserve state and avoid strict-mode mount bugs */}
                            <div className="h-full" style={{ display: activeTab === "create" ? "block" : "none" }}>
                                <TabErrorBoundary label="Crear">
                                <CreativePipeline initialWinner={pipelineWinner} onWinnerConsumed={() => setPipelineWinner(null)} />
                                </TabErrorBoundary>
                            </div>
                            {activeTab === "organic" && <TabErrorBoundary label="Organic Studio"><OrganicStudio /></TabErrorBoundary>}
                            {activeTab === "video" && (
                                <div className="h-full">
                                    <TabErrorBoundary label="Video Studio"><VideoStudio /></TabErrorBoundary>
                                </div>
                            )}
                            {activeTab === "integrations" && (
                                TabErrorBoundary ? (
                                    <TabErrorBoundary label="Configuración">
                                        <CompanySettingsView />
                                    </TabErrorBoundary>
                                ) : (
                                    <CompanySettingsView />
                                )
                            )}
                            {activeTab === "autopilot" && (
                                <TabErrorBoundary label="Autopilot">
                                    <AutopilotView />
                                </TabErrorBoundary>
                            )}
                            {activeTab === "memory" && (
                                <TabErrorBoundary label="Memoria">
                                    <AgentMemoryView />
                                </TabErrorBoundary>
                            )}
                            {activeTab === "agents" && (
                                <div className="space-y-8">
                                    <div className="flex items-center gap-4">
                                        <div className="h-px w-12 rounded-full" style={{ background: `${color}` }} />
                                        <h2 className="text-white font-black text-xl">{t.agentFleet}</h2>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {[
                                            { name: "ArchitectAgent", status: "active", desc: t.architectAgentDesc, tasks: 12, version: "v4.2", color: "#10b981" },
                                            { name: "ScoutAgent", status: "processing", desc: t.scoutAgentDesc, tasks: 8, version: "v3.1", color: "#f59e0b" },
                                            { name: "CopywriterAgent", status: "active", desc: t.copywriterAgentDesc, tasks: 24, version: "v5.0", color: safeClient.color },
                                            { name: "CreatorNode", status: "idle", desc: t.creatorNodeDesc, tasks: 6, version: "v2.3", color: "#8b5cf6" },
                                            { name: "PublicadorAgent", status: "idle", desc: t.publisherAgentDesc, tasks: 3, version: "v3.8", color: "#06b6d4" },
                                        ].map(agent => (
                                            <div key={agent.name} className="p-5 rounded-2xl border border-white/5 space-y-3 hover:border-white/10 transition-all cursor-pointer"
                                                style={{ background: "rgba(12,12,16,0.9)" }}>
                                                <div className="flex items-center justify-between">
                                                    <p className="text-white font-black text-sm">{agent.name}</p>
                                                    <div className="flex items-center gap-1.5">
                                                        <span className={`w-1.5 h-1.5 rounded-full ${agent.status === "active" ? "bg-emerald-400 animate-pulse" : agent.status === "processing" ? "bg-yellow-400 animate-pulse" : "bg-zinc-600"}`} />
                                                        <span className="text-[8px] font-black uppercase tracking-wider text-zinc-500">{agent.status === "active" ? t.active : agent.status === "processing" ? t.processing : t.idle}</span>
                                                    </div>
                                                </div>
                                                <p className="text-[10px] text-zinc-500">{agent.desc}</p>
                                                <div className="flex items-center justify-between text-[9px]">
                                                    <span className="text-zinc-700 font-bold">{agent.tasks} {t.tasks}</span>
                                                    <span className="font-bold" style={{ color: agent.color }}>{agent.version}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
            </main>
            <SovereignAssistant />
        </div>
    );
}
