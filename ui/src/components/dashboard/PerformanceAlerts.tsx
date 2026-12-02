"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
    AlertTriangle, XCircle, Bell, Trash2, 
    ArrowRight, Target, TrendingDown, Sparkles, Copy, Check,
    Zap, Globe, RefreshCw, Database, MousePointer2, TrendingUp,
    AlertCircle, Activity, BarChart3, Users, Eye, Shield
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import axios from "axios";

const KERNEL_URL = "";

const ICON_MAP: Record<string, any> = {
    AlertCircle, AlertTriangle, XCircle, Target, TrendingDown, TrendingUp,
    Zap, Globe, RefreshCw, Database, MousePointer2, Activity, BarChart3,
    Users, Eye, Shield, Sparkles, Bell
};

const SEVERITY_STYLES: Record<string, { bg: string; border: string; iconBg: string; iconColor: string; dot: string }> = {
    critical: { bg: "bg-red-500/5",    border: "border-red-500/10 hover:border-red-500/25",    iconBg: "bg-red-500/10",     iconColor: "text-red-400",     dot: "bg-red-500"    },
    warning:  { bg: "bg-amber-500/5",  border: "border-amber-500/10 hover:border-amber-500/25", iconBg: "bg-amber-500/10",   iconColor: "text-amber-400",   dot: "bg-amber-500"  },
    success:  { bg: "bg-emerald-500/5",border: "border-emerald-500/10 hover:border-emerald-500/25", iconBg: "bg-emerald-500/10", iconColor: "text-emerald-400", dot: "bg-emerald-500"},
    info:     { bg: "bg-blue-500/5",   border: "border-blue-500/10 hover:border-blue-500/25",   iconBg: "bg-blue-500/10",    iconColor: "text-blue-400",    dot: "bg-blue-400"   },
};

export default function PerformanceAlerts() {
    const { activeClient } = useWorkspace();
    const [alerts, setAlerts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedBrief, setSelectedBrief] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    const fetchAlerts = useCallback(async () => {
        if (!activeClient?.id) return;
        try {
            const res = await axios.get(`${KERNEL_URL}/api/alerts?client_id=${activeClient.id}`);
            const data = Array.isArray(res.data) ? res.data : [];
            const clientAlerts = data.filter((a: any) =>
                !a.clientId || String(a.clientId) === String(activeClient.id)
            );
            setAlerts(clientAlerts);
        } catch {
            // Silently fail — keep previous state
        } finally {
            setLoading(false);
        }
    }, [activeClient?.id]);

    const clearAlerts = async () => {
        try { await axios.post(`${KERNEL_URL}/api/alerts/clear`); } catch {}
        setAlerts([]);
    };

    const handleCopyPrompt = async () => {
        if (!selectedBrief) return;
        try { await navigator.clipboard.writeText(selectedBrief); } catch {
            const ta = document.createElement("textarea");
            ta.value = selectedBrief;
            document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    useEffect(() => {
        let mounted = true;
        const go = async () => { if (mounted) await fetchAlerts(); };
        go();
        const interval = setInterval(() => { if (mounted) fetchAlerts(); }, 30000);
        return () => { mounted = false; clearInterval(interval); };
    }, [fetchAlerts]);

    if (loading || alerts.length === 0) return null;

    return (
        <div className="space-y-3">
            {/* Header */}
            <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Bell size={11} className="text-zinc-500" />
                        <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                    </div>
                    <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Intel Stream</span>
                    <span className="text-[8px] font-black text-zinc-700 bg-white/5 px-1.5 py-0.5 rounded-full">{alerts.length}</span>
                </div>
                <button
                    onClick={clearAlerts}
                    className="text-[8px] font-black text-zinc-700 hover:text-white transition-colors flex items-center gap-1"
                >
                    <Trash2 size={9} /> Limpiar
                </button>
            </div>

            {/* Alert Cards */}
            <div className="space-y-2">
                <AnimatePresence mode="popLayout">
                    {alerts.slice(0, 5).map((alert, idx) => {
                        const severity = alert.severity || alert.level || "info";
                        const styles = SEVERITY_STYLES[severity] || SEVERITY_STYLES.info;
                        const IconComponent = ICON_MAP[alert.icon] || AlertCircle;
                        const text = alert.text || alert.message || alert.description || "";
                        const timeStr = alert.time || (alert.timestamp
                            ? new Date(alert.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                            : "Ahora");

                        return (
                            <motion.div
                                key={alert.id || idx}
                                layout
                                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9, x: 20 }}
                                transition={{ delay: idx * 0.05 }}
                                className={`p-3 rounded-2xl border relative overflow-hidden group transition-all cursor-pointer ${styles.bg} ${styles.border}`}
                            >
                                <div className="flex items-start gap-3 relative z-10">
                                    {/* Severity Icon */}
                                    <div className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${styles.iconBg} ${styles.iconColor} border border-white/5`}>
                                        <IconComponent size={13} />
                                    </div>

                                    {/* Content */}
                                    <div className="flex-grow min-w-0 space-y-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <h4 className="text-[9px] font-black text-white uppercase tracking-tight italic leading-tight">
                                                {alert.title}
                                            </h4>
                                            <div className="flex items-center gap-1.5 flex-shrink-0">
                                                <div className={`w-1 h-1 rounded-full ${styles.dot} animate-pulse`} />
                                                <span className="text-[7px] font-bold text-zinc-600">{timeStr}</span>
                                            </div>
                                        </div>

                                        {text && (
                                            <p className="text-[8px] text-zinc-400 font-medium leading-relaxed line-clamp-2">
                                                {text}
                                            </p>
                                        )}

                                        {/* Action Row */}
                                        <div className="flex items-center gap-3 pt-0.5">
                                            {alert.recommendation === "SUGGEST_PAUSE" && (
                                                <button
                                                    onClick={async (e) => {
                                                        e.stopPropagation();
                                                        try {
                                                            await axios.post(`${KERNEL_URL}/api/integrations/${alert.platform || "meta"}/update-status`, {
                                                                object_id: alert.objectId, status: "PAUSED",
                                                                access_token: "DEMO_TOKEN"
                                                            });
                                                            fetchAlerts();
                                                        } catch {}
                                                    }}
                                                    className={`flex items-center gap-1 text-[8px] font-black uppercase tracking-widest transition-colors ${alert.executed ? "text-emerald-400" : "text-amber-400 hover:text-amber-300"}`}
                                                >
                                                    <Target size={8} /> {alert.executed ? "OK" : "Pausar"}
                                                </button>
                                            )}
                                            {alert.suggested_brief && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); setSelectedBrief(alert.suggested_brief); }}
                                                    className="flex items-center gap-1 text-[8px] font-black text-purple-400 uppercase tracking-widest hover:text-purple-300 transition-colors"
                                                >
                                                    <Sparkles size={8} /> Brief IA
                                                </button>
                                            )}
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setAlerts(prev => prev.filter(a => a.id !== alert.id)); }}
                                                className="flex items-center gap-1 text-[8px] font-black text-zinc-700 uppercase tracking-widest hover:text-white transition-colors ml-auto"
                                            >
                                                Ignorar <ArrowRight size={8} />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Decorative ghost icon */}
                                <div className="absolute -bottom-3 -right-3 opacity-[0.04] scale-150 group-hover:scale-[1.75] group-hover:opacity-[0.07] transition-all duration-700 pointer-events-none">
                                    <IconComponent size={72} />
                                </div>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>
            </div>

            {/* Brief Modal */}
            <AnimatePresence>
                {selectedBrief && (
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-black/90 backdrop-blur-sm"
                        onClick={() => setSelectedBrief(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
                            className="max-w-lg w-full p-8 rounded-[2rem] bg-zinc-900 border border-white/10 shadow-2xl"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between mb-6">
                                <p className="text-[10px] font-black text-purple-400 uppercase tracking-widest italic">IA Creative Brief V10</p>
                                <button onClick={() => setSelectedBrief(null)} className="text-zinc-600 hover:text-white transition-colors"><XCircle size={18} /></button>
                            </div>
                            <pre className="text-xs text-white whitespace-pre-wrap font-mono leading-relaxed bg-black/40 p-4 rounded-xl border border-white/5 max-h-[50vh] overflow-y-auto">
                                {selectedBrief}
                            </pre>
                            <div className="mt-6 flex gap-4">
                                <button
                                    onClick={handleCopyPrompt}
                                    className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                                >
                                    {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                                    {copied ? "¡Copiado!" : "Copiar Prompt"}
                                </button>
                                <button
                                    onClick={() => { window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "video" } })); setSelectedBrief(null); }}
                                    className="flex-1 py-3 bg-purple-600 hover:bg-purple-500 rounded-xl text-[10px] font-black text-white uppercase tracking-widest transition-all shadow-lg shadow-purple-500/20"
                                >Abrir en Video Studio</button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
