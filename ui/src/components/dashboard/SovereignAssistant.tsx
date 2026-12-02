"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { MessageSquare, X, Send, Sparkles, ChevronDown, Zap, Bot } from "lucide-react";
import { SovereignAPI } from "@/services/api";
import { useWorkspace } from "@/context/WorkspaceContext";

interface Message {
    role: "user" | "assistant";
    content: string;
    action_items?: string[];
    source?: string;
    timestamp: Date;
}

const getQuickPrompts = (objective: string) => {
    switch (objective) {
        case "LEAD_GENERATION":
            return [
                "¿Cuál es mi CPL actual?",
                "¿Cómo mejorar la tasa de leads?",
                "Analiza mis formularios de captación",
                "¿Debo aumentar presupuesto de leads?",
                "Ideas de copy para generar más prospectos",
            ];
        case "OUTBOUND_TRAFFIC":
            return [
                "¿Cómo está mi CTR hoy?",
                "¿Cuál campaña genera más clicks?",
                "¿Debo bajar el CPC target?",
                "Ideas para mejorar el CTR en Google",
                "Analiza el tráfico de esta semana",
            ];
        case "BRAND_AWARENESS":
            return [
                "¿Cuál es mi CPM actual?",
                "¿Cómo está mi frecuencia de exposición?",
                "¿Llego a mi audiencia objetivo?",
                "Analiza el alcance único esta semana",
                "Ideas de contenido para branding",
            ];
        default: // SALES
            return [
                "¿Cómo está mi ROAS hoy?",
                "Dame ideas para el próximo post",
                "¿Debo aumentar mi presupuesto?",
                "Grilla de contenidos semanal",
                "Analiza mi CPA actual",
            ];
    }
};

export default function SovereignAssistant({
    projectId,
    kpiContext,
    industry = "E-commerce"
}: {
    projectId?: number;
    kpiContext?: Record<string, any>;
    industry?: string;
}) {
    const { activeClient, activeObjective } = useWorkspace();
    const [alerts, setAlerts] = useState<any[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        {
            role: "assistant",
            content: `**CONEXIÓN TÁCTICA ESTABLECIDA**\n\nAnalizando el Intel Stream actual... ¿En qué área de performance nos enfocamos hoy?`,
            timestamp: new Date(),
        }
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [hasNotification, setHasNotification] = useState(true);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    // Sync alerts periodically
    useEffect(() => {
        const fetchCurrentAlerts = async () => {
            try {
                const KERNEL_URL = "";
                const res = await axios.get(`${KERNEL_URL}/api/alerts?client_id=${activeClient?.id}`);
                if (res.status === 200) {
                    setAlerts(res.data);
                }
            } catch (e) {
                console.error("Assistant failed to sync alerts", e);
            }
        };
        fetchCurrentAlerts();
        const int = setInterval(fetchCurrentAlerts, 60000);
        return () => clearInterval(int);
    }, [activeClient]);

    // Handle external triggers: discuss alert, or just open
    useEffect(() => {
        const handler = (e: any) => {
            const detail = e.detail;
            setIsOpen(true);
            if (detail?.alert) {
                handleSend(`Analiza el diagnóstico: "${detail.alert.title}". ¿Cuáles son los pasos específicos para resolverlo?`);
            }
        };
        window.addEventListener("nanoai:assistant:open", handler);
        window.addEventListener("nanoai:assistant:discuss", handler);
        return () => {
            window.removeEventListener("nanoai:assistant:open", handler);
            window.removeEventListener("nanoai:assistant:discuss", handler);
        };
    }, [alerts]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleSend = async (text?: string) => {
        const msg = text || input.trim();
        if (!msg || loading) return;
        setInput("");
        setHasNotification(false);

        const userMessage: Message = { role: "user", content: msg, timestamp: new Date() };
        setMessages(prev => [...prev, userMessage]);
        setLoading(true);

        const history = messages.slice(-8).map(m => ({ role: m.role, content: m.content }));
        const context = {
            roas: activeClient?.metrics?.roas || 0,
            daily_spend: activeClient?.metrics?.dailySpend || 0,
            cpa: activeClient?.metrics?.cpa || 0,
            ctr: activeClient?.metrics?.ctr || 0,
            conversions: activeClient?.metrics?.conversions || 0,
            revenue: activeClient?.metrics?.revenue || 0,
            target_roas: activeClient?.kpiConfig?.targetRoas || 4.5,
            industry: activeClient?.industry || industry,
            ...kpiContext
        };

        try {
            const result = await SovereignAPI.assistantChat({
                message: msg,
                project_id: projectId,
                history,
                kpi_context: context,
                alerts: alerts,
                main_objective: activeObjective || activeClient?.kpiConfig?.mainObjective || "SALES"
            } as any);

            if (result.autopilot_params) {
                localStorage.setItem("nanoai_autopilot_params", JSON.stringify(result.autopilot_params));
            }

            const assistantMessage: Message = {
                role: "assistant",
                content: result.response || "Lo siento, no pude procesar tu mensaje.",
                action_items: result.action_items || [],
                source: result.source,
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, assistantMessage]);
        } catch {
            setMessages(prev => [...prev, {
                role: "assistant",
                content: "Error de enlace con el Kernel. Verifica que el motor V10 esté en línea.",
                timestamp: new Date(),
            }]);
        }
        setLoading(false);
    };

    const handleAction = (action: string) => {
        // Map common AI phrases to direct UI navigation
        const actLower = action.toLowerCase();
        if (actLower.includes("campaña") || actLower.includes("campaign")) {
            window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "campaigns" } }));
        } else if (actLower.includes("creativo") || actLower.includes("create")) {
            window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "create" } }));
        } else if (actLower.includes("kpi") || actLower.includes("setup")) {
            window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "kpi" } }));
        } else if (actLower.includes("memoria") || actLower.includes("memory")) {
            window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "memory" } }));
        } else if (actLower.includes("autopilot") || actLower.includes("automat")) {
            window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "autopilot" } }));
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const formatContent = (text: string) => {
        return text.split("\n").map((line, i) => {
            const bold = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            return <p key={i} className="leading-relaxed mb-2" dangerouslySetInnerHTML={{ __html: bold }} />;
        });
    };

    return (
        <>
            {/* Minimal Pulse Badge on Intel Stream could be added there, but let's keep a floating trigger */}
            {!isOpen && (
                <motion.button
                    layoutId="assistant-toggle"
                    onClick={() => { setIsOpen(true); setHasNotification(false); }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="fixed bottom-6 right-6 z-[200] w-12 h-12 rounded-2xl flex items-center justify-center shadow-2xl bg-zinc-900 border border-white/10"
                >
                    <Bot className="w-5 h-5 text-purple-400" />
                    {hasNotification && (
                        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-purple-500 animate-pulse border-2 border-zinc-900" />
                    )}
                </motion.button>
            )}

            {/* Tactical Sidebar */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ type: "spring", stiffness: 200, damping: 25 }}
                        className="fixed inset-y-0 right-0 z-[300] w-[450px] flex flex-col shadow-[-40px_0_80px_rgba(0,0,0,0.8)] border-l border-white/5"
                        style={{
                            background: "rgba(8,8,12,0.98)",
                            backdropFilter: "blur(20px)"
                        }}
                    >
                        {/* Sidebar Header */}
                        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-zinc-900/40">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-purple-500 shadow-[0_0_20px_rgba(168,85,247,0.4)]">
                                    <Sparkles className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-white font-black text-base uppercase tracking-tight">Tactical AI Command</h3>
                                    <div className="flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                        <span className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em]">Connected to V10 Kernel</span>
                                    </div>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsOpen(false)}
                                className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/5 hover:bg-white/10 text-zinc-500 hover:text-white transition-all border border-white/5"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Analysis Context Bar */}
                        <div className="px-6 py-3 bg-indigo-500/5 border-b border-indigo-500/10 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <Zap className="w-3 h-3 text-indigo-400" />
                                <span className="text-[9px] font-black text-indigo-300 uppercase tracking-widest">Contexto: {activeClient?.name}</span>
                            </div>
                            <span className="text-[9px] font-bold text-zinc-600">Sync: OK</span>
                        </div>

                        {/* Messages Flow */}
                        <div className="flex-grow overflow-y-auto p-6 space-y-6 custom-scrollbar">
                            {messages.map((msg, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                                >
                                    {msg.role === "assistant" && (
                                        <div className="w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center bg-zinc-900 border border-white/10">
                                            <Bot className="w-4 h-4 text-purple-400" />
                                        </div>
                                    )}
                                    <div className={`max-w-[85%] space-y-3 ${msg.role === "user" ? "items-end" : "items-start"}`}>
                                        <div
                                            className="px-5 py-4 rounded-[1.5rem] text-[11px] font-medium leading-relaxed border shadow-lg"
                                            style={msg.role === "user"
                                                ? { background: "rgba(139,92,246,0.1)", borderColor: "rgba(139,92,246,0.2)", color: "#e4e4f0" }
                                                : { background: "rgba(20,20,30,0.6)", borderColor: "rgba(255,255,255,0.05)", color: "#a1a1aa" }
                                            }
                                        >
                                            {formatContent(msg.content)}
                                        </div>

                                        {/* Dynamic Action Items / Shortcuts */}
                                        {msg.action_items && msg.action_items.length > 0 && (
                                            <div className="flex flex-wrap gap-2 pt-1">
                                                {msg.action_items.map((action, ai) => (
                                                    <button 
                                                        key={ai} 
                                                        onClick={() => handleAction(action)}
                                                        className="px-3 py-2 rounded-xl text-[9px] font-black text-white uppercase tracking-widest bg-purple-500/20 border border-purple-500/30 hover:bg-purple-500 hover:border-purple-500 transition-all shadow-lg flex items-center gap-2 group"
                                                    >
                                                        <Zap className="w-3 h-3 group-hover:fill-current" />
                                                        Ejecutar: {action}
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        <span className="text-[8px] text-zinc-700 font-bold uppercase tracking-widest">
                                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                </motion.div>
                            ))}

                            {loading && (
                                <div className="flex gap-4">
                                    <div className="w-8 h-8 rounded-xl bg-zinc-900 flex items-center justify-center border border-white/5">
                                        <Sparkles className="w-4 h-4 text-purple-400 animate-spin" />
                                    </div>
                                    <div className="flex gap-1.5 items-center px-4">
                                        {[0, 1, 2].map(dot => (
                                            <motion.div key={dot} className="w-1 h-1 rounded-full bg-purple-400" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: dot * 0.2 }} />
                                        ))}
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Quick Prompt Grid */}
                        <div className="px-6 py-4 grid grid-cols-2 gap-2 bg-zinc-900/20 border-t border-white/5">
                            {getQuickPrompts(activeObjective || activeClient?.kpiConfig?.mainObjective || "SALES").slice(0, 4).map((prompt, i) => (
                                <button
                                    key={i}
                                    onClick={() => handleSend(prompt)}
                                    disabled={loading}
                                    className="px-3 py-2 rounded-xl text-[9px] font-black text-zinc-600 hover:text-white hover:bg-white/5 border border-white/5 transition-all text-left truncate"
                                >
                                    {prompt}
                                </button>
                            ))}
                        </div>

                        {/* Input Area */}
                        <div className="p-6 bg-zinc-900/60 backdrop-blur-xl border-t border-white/5">
                            <div className="relative">
                                <textarea
                                    ref={inputRef}
                                    value={input}
                                    onChange={e => setInput(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Comando táctico... (ej: 'Necesito más ROAS')"
                                    rows={1}
                                    className="w-full rounded-[1.2rem] bg-black/40 border border-white/5 px-5 py-4 pr-12 text-xs text-white resize-none focus:outline-none focus:border-purple-500/40 transition-all"
                                    style={{ minHeight: "56px" }}
                                />
                                <button
                                    onClick={() => handleSend()}
                                    disabled={!input.trim() || loading}
                                    className="absolute right-3 top-3 w-10 h-10 rounded-xl flex items-center justify-center bg-purple-500 hover:bg-purple-400 text-white transition-all disabled:opacity-30 disabled:hover:bg-purple-500"
                                >
                                    <Send className="w-4 h-4" />
                                </button>
                            </div>
                            <p className="text-[8px] text-zinc-600 mt-3 font-medium uppercase tracking-[0.2em] text-center">
                                Sovereign Tactical Engine v10.4.1 · AI Enhanced
                            </p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
