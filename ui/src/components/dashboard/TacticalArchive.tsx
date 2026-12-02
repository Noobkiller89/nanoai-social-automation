"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
    Search, Filter, X, Zap, Target, Layers, 
    MousePointer2, TrendingUp, AlertCircle, 
    ChevronRight, Sparkles, MessageSquare, ExternalLink
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";

interface Alert {
    id: number;
    clientId: string;
    campaignId?: string;
    adSetId?: string;
    adId?: string;
    level: "info" | "success" | "warning" | "critical" | string;
    icon: string;
    color: string;
    title: string;
    text: string;
    message: string;
    time: string;
    tab: string;
    timestamp: string;
}

export default function TacticalArchive({ onClose }: { onClose: () => void }) {
    const { activeClient } = useWorkspace();
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [activeFilter, setActiveFilter] = useState<"all" | "campaign" | "adset" | "ad">("all");

    useEffect(() => {
        const fetchAlerts = async () => {
            try {
                const KERNEL_URL = "";
                const res = await fetch(`${KERNEL_URL}/api/alerts?client_id=${activeClient?.id}`);
                if (res.ok) {
                    const data = await res.json();
                    setAlerts(data);
                }
            } catch (e) {
                console.error("Failed to fetch archive", e);
            } finally {
                setLoading(false);
            }
        };
        fetchAlerts();
    }, [activeClient?.id]);

    const filteredAlerts = alerts.filter(alert => {
        const matchesSearch = alert.title.toLowerCase().includes(search.toLowerCase()) || 
                            alert.text.toLowerCase().includes(search.toLowerCase());
        
        const sev = (alert as any).severity || alert.level;
        let matchesType = true;
        if (activeFilter === "campaign") matchesType = !!(alert as any).campaignId && !(alert as any).adSetId;
        if (activeFilter === "adset") matchesType = !!(alert as any).adSetId && !(alert as any).adId;
        if (activeFilter === "ad") matchesType = !!(alert as any).adId;

        return matchesSearch && matchesType;
    });

    const getIcon = (name: string) => {
        switch (name) {
            case 'Target': return <Target size={18} />;
            case 'Layers': return <Layers size={18} />;
            case 'AlertCircle': return <AlertCircle size={18} />;
            case 'TrendingUp': return <TrendingUp size={18} />;
            case 'MousePointer2': return <MousePointer2 size={18} />;
            case 'Sparkles': return <Sparkles size={18} />;
            case 'Activity': return <TrendingUp size={18} />;
            case 'Eye': return <Search size={18} />;
            case 'AlertTriangle': return <AlertCircle size={18} />;
            case 'Award': return <TrendingUp size={18} />;
            case 'Zap': return <Zap size={18} />;
            default: return <Zap size={18} />;
        }
    };

    const handleNavigate = (alert: Alert) => {
        window.dispatchEvent(new CustomEvent("nanoai:navigate", { 
            detail: { 
                tab: alert.tab || "campaigns",
                campaignId: alert.campaignId,
                adSetId: alert.adSetId,
                adId: alert.adId,
                suggestion: alert.title,
                reasoning: alert.text
            } 
        }));
        onClose();
    };

    const handleDiscuss = (alert: Alert) => {
        window.dispatchEvent(new CustomEvent("nanoai:assistant:discuss", { detail: { alert } }));
        handleNavigate(alert);
    };

    return (
        <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[2000] flex items-center justify-center p-4 md:p-12 overflow-hidden"
        >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/95 backdrop-blur-xl" onClick={onClose} />

            {/* Content Container */}
            <motion.div 
                initial={{ scale: 0.95, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="relative w-full max-w-4xl h-full max-h-[85vh] bg-zinc-950 border border-white/10 rounded-2xl flex flex-col overflow-hidden shadow-2xl"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-5 border-b border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-zinc-900/40">
                    <div className="flex items-center gap-4">
                        <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
                            <Zap size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-white tracking-tighter uppercase italic">Archivo Táctico</h2>
                            <p className="text-[9px] text-zinc-600 font-bold uppercase tracking-[0.4em] mt-0.5 italic">Intel Stream History</p>
                        </div>
                    </div>
                    
                    <button 
                        onClick={onClose}
                        className="p-3 rounded-xl bg-white/5 border border-white/10 text-zinc-500 hover:text-white hover:bg-white/10 transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Filters & Search */}
                <div className="px-6 py-4 border-b border-white/5 flex flex-col md:flex-row gap-4 items-center">
                    <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                        {(["all", "campaign", "adset", "ad"] as const).map((filter) => (
                            <button
                                key={filter}
                                onClick={() => setActiveFilter(filter)}
                                className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
                                    activeFilter === filter 
                                    ? "bg-purple-600/20 text-purple-400 border border-purple-500/30 shadow-lg" 
                                    : "text-zinc-500 hover:text-white"
                                }`}
                            >
                                {filter === "all" ? "Todas" : filter === "campaign" ? "Campañas" : filter === "adset" ? "Ad Sets" : "Anuncios"}
                            </button>
                        ))}
                    </div>

                    <div className="relative flex-grow group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600 group-focus-within:text-purple-400 transition-colors" size={14} />
                        <input 
                            type="text"
                            placeholder="BUSCAR EN EL REGISTRO..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full bg-white/2 border border-white/5 rounded-xl py-2.5 pl-12 pr-4 text-[10px] font-bold text-white uppercase tracking-widest focus:outline-none focus:border-purple-500/40 transition-all placeholder:text-zinc-800"
                        />
                    </div>
                </div>

                {/* Grid/List of Alerts */}
                <div className="flex-grow overflow-y-auto p-6 custom-scrollbar bg-black/20">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center h-full space-y-3">
                            <div className="relative">
                                <div className="w-8 h-8 rounded-full border-2 border-purple-500/20 animate-ping absolute inset-0" />
                                <div className="w-8 h-8 rounded-full border-2 border-t-purple-500 animate-spin" />
                            </div>
                            <p className="text-[9px] font-black text-zinc-700 uppercase tracking-widest italic">Sincronizando...</p>
                        </div>
                    ) : filteredAlerts.length > 0 ? (
                        <div className="space-y-3">
                            {filteredAlerts.map((alert, i) => (
                                <motion.div
                                    key={alert.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className="p-4 rounded-2xl bg-zinc-900/40 border border-white/5 hover:border-white/20 transition-all group flex flex-col md:flex-row items-center gap-6"
                                >
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${alert.color || "text-purple-400"} bg-white/5 border border-white/5 group-hover:bg-white/10 transition-colors`}>
                                        {getIcon(alert.icon)}
                                    </div>
                                    
                                    <div className="flex-grow space-y-1.5 text-center md:text-left">
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                                            <div className="flex items-center justify-center md:justify-start gap-2">
                                                <h4 className="text-xs font-black text-white uppercase italic tracking-tight">{alert.title}</h4>
                                                <span className={`px-1.5 py-0.5 rounded text-[6px] font-black uppercase tracking-widest ${
                                                    (() => { const s = (alert as any).severity || alert.level; return s === 'critical' ? 'bg-rose-500/20 text-rose-400' : s === 'warning' ? 'bg-amber-500/20 text-amber-400' : s === 'success' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-500/20 text-blue-400'; })()
                                                }`}>
                                                    {(alert as any).severity || alert.level}
                                                </span>
                                            </div>
                                            <span className="text-[8px] font-black text-zinc-700 font-mono italic uppercase opacity-60">{new Date(alert.timestamp).toLocaleString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        </div>
                                        <p className="text-[10px] text-zinc-500 font-bold leading-normal">{alert.text}</p>
                                        
                                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
                                            {(alert as any).campaignId && <span className="flex items-center gap-1 text-[7px] font-black text-zinc-700 uppercase tracking-widest bg-zinc-800/50 px-2 py-1 rounded-md border border-white/5"><Target size={7}/> CID: {String((alert as any).campaignId).slice(-6)}</span>}
                                            {(alert as any).adSetId && <span className="flex items-center gap-1 text-[7px] font-black text-zinc-700 uppercase tracking-widest bg-zinc-800/50 px-2 py-1 rounded-md border border-white/5"><Layers size={7}/> ASID: {String((alert as any).adSetId).slice(-6)}</span>}
                                            {(alert as any).adId && <span className="flex items-center gap-1 text-[7px] font-black text-zinc-700 uppercase tracking-widest bg-zinc-800/50 px-2 py-1 rounded-md border border-white/5"><MousePointer2 size={7}/> ADID: {String((alert as any).adId).slice(-6)}</span>}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button 
                                            onClick={() => handleDiscuss(alert)}
                                            className="px-4 py-2 rounded-xl bg-purple-600/10 border border-purple-500/20 text-purple-400 text-[9px] font-black uppercase hover:bg-purple-600 hover:text-white transition-all whitespace-nowrap flex items-center gap-1.5"
                                        >
                                            <Sparkles size={12} /> Discutir
                                        </button>
                                        <button 
                                            onClick={() => handleNavigate(alert)}
                                            className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-[9px] font-black uppercase hover:bg-white/10 transition-all whitespace-nowrap flex items-center gap-1.5"
                                        >
                                            <ExternalLink size={12} /> Explorar
                                        </button>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-center space-y-6 opacity-30">
                            <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center text-zinc-500">
                                <Search size={48} />
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-xl font-black text-white uppercase tracking-tighter">Sin Resultados</h3>
                                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest italic">No hay registros que coincidan con tus filtros.</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Info */}
                <div className="p-6 border-t border-white/5 bg-zinc-900/40 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="flex -space-x-2">
                            {[1, 2, 3].map(i => <div key={i} className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-950 flex items-center justify-center overflow-hidden"><img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=ia${i}`} alt="IA" className="opacity-40" /></div>)}
                        </div>
                        <p className="text-[8px] text-zinc-600 font-black uppercase tracking-widest">{filteredAlerts.length} Registros activos</p>
                    </div>
                    <button onClick={onClose} className="text-[9px] font-black text-zinc-700 hover:text-white uppercase tracking-[0.4em] transition-colors italic">Finalizar Consulta</button>
                </div>
            </motion.div>
        </motion.div>
    );
}

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="p-4 bg-zinc-950 border border-white/10 rounded-2xl shadow-2xl space-y-2">
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{label}</p>
                <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-purple-500" />
                    <p className="text-xs font-black text-white">{payload[0].value.toLocaleString()}</p>
                </div>
            </div>
        );
    }
    return null;
};
