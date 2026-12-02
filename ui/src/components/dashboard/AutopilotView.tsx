"use client";

import { useState, useEffect } from "react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
    Zap, Play, CheckCircle2, AlertTriangle, RefreshCw, Terminal,
    FileText, Calendar, Sliders, Image, Award, Eye, Trash2, ArrowRight
} from "lucide-react";

const KERNEL = "";

interface AutopilotState {
    status: "idle" | "running" | "success" | "error";
    progress: number;
    current_node: string;
    logs: string[];
    posts: any[];
    strategy: any;
}

export default function AutopilotView() {
    const { activeClient, activeWorkspace } = useWorkspace();
    const { t } = useLang();

    // Configuration states
    const [postsPerDay, setPostsPerDay] = useState(2);
    const [durationDays, setDurationDays] = useState(7);
    const [instructions, setInstructions] = useState("");
    const [running, setRunning] = useState(false);

    // Live state from backend
    const [autopilotState, setAutopilotState] = useState<AutopilotState>({
        status: "idle",
        progress: 0,
        current_node: "",
        logs: [],
        posts: [],
        strategy: null
    });

    const clientColor = activeClient?.color || "#eab308";
    const clientName = activeClient?.name || "Fairdraw";

    // Poll status periodically
    const fetchStatus = async () => {
        try {
            const res = await axios.get(`${KERNEL}/api/v10/autopilot/status`);
            setAutopilotState(res.data);
            if (res.data.status === "running") {
                setRunning(true);
            } else {
                setRunning(false);
            }
        } catch (err) {
            console.error("Error fetching autopilot status:", err);
        }
    };

    useEffect(() => {
        fetchStatus();
        const interval = setInterval(fetchStatus, 3000);
        return () => clearInterval(interval);
    }, []);

    // Check if we have pre-filled chat parameters in localStorage
    useEffect(() => {
        if (typeof window !== "undefined") {
            const stored = localStorage.getItem("nanoai_autopilot_params");
            if (stored) {
                try {
                    const parsed = JSON.parse(stored);
                    if (parsed.postsPerDay) setPostsPerDay(parsed.postsPerDay);
                    if (parsed.durationDays) setDurationDays(parsed.durationDays);
                    if (parsed.instructions) setInstructions(parsed.instructions);
                    // Clear it so it doesn't overwrite next time
                    localStorage.removeItem("nanoai_autopilot_params");
                } catch (e) {
                    console.error("Error parsing stored autopilot params", e);
                }
            }
        }
    }, []);

    // Start Autopilot Pipeline
    const handleStartAutopilot = async () => {
        setRunning(true);
        try {
            await axios.post(`${KERNEL}/api/v10/autopilot/start`, {
                project_name: clientName,
                posts_per_day: postsPerDay,
                duration_days: durationDays,
                extra_instructions: instructions
            });
            fetchStatus();
        } catch (err) {
            console.error("Error starting autopilot:", err);
            setRunning(false);
        }
    };

    // Approve and Sync
    const [approving, setApproving] = useState(false);
    const handleApprove = async () => {
        if (!activeWorkspace?.id) return;
        setApproving(true);
        try {
            const res = await axios.post(`${KERNEL}/api/v10/autopilot/approve`, {
                workspace_id: activeWorkspace.id
            });
            alert("¡Campaña aprobada e integrada con éxito en el calendario y workspaces!");
            fetchStatus();
        } catch (err) {
            console.error("Error approving autopilot campaign:", err);
            alert("No se pudo aprobar la campaña.");
        } finally {
            setApproving(false);
        }
    };

    const steps = [
        { key: "ScoutAgent", label: "Scout (Análisis de Mercado)" },
        { key: "ArchitectAgent", label: "Architect (Estrategia)" },
        { key: "CreativeAgent", label: "Creative (Arte)" },
        { key: "VisionAgent", label: "Vision (Revisión Visual)" },
        { key: "PublisherAgent", label: "Publisher (Calendario)" }
    ];

    const currentStepIndex = steps.findIndex(s => s.key === autopilotState.current_node);

    return (
        <div className="space-y-6 pb-12" style={{ fontFamily: "var(--font-geist-sans, Inter, sans-serif)" }}>
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-zinc-950/40 p-6 rounded-3xl border border-white/5 backdrop-blur-md">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg bg-gradient-to-br from-amber-400 to-amber-600 border border-amber-500/20">
                        <Zap className="text-black w-6 h-6 stroke-[2.5px] animate-pulse" />
                    </div>
                    <div>
                        <h2 className="text-white font-black text-xl tracking-tight uppercase">Autopilot Agéntico</h2>
                        <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mt-0.5">
                            Generación autónoma y programada de campañas de marketing con agentes inteligentes.
                        </p>
                    </div>
                </div>
                {autopilotState.status === "success" && autopilotState.posts.length > 0 && (
                    <button
                        onClick={handleApprove}
                        disabled={approving}
                        className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-black font-black uppercase tracking-wider text-xs rounded-xl hover:scale-105 active:scale-95 transition-all shadow-lg shadow-emerald-500/10 flex items-center gap-2"
                    >
                        {approving ? <RefreshCw className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        Aprobar y Sincronizar Campaña
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Configuration Controls */}
                <div className="space-y-6">
                    <div className="bg-[#0b0b0f] border border-white/5 rounded-3xl p-6 space-y-5">
                        <div className="flex items-center gap-2 border-b border-white/5 pb-3">
                            <Sliders className="w-4 h-4 text-amber-500" />
                            <h3 className="text-white font-black text-sm uppercase tracking-tight">Configurar Autopilot</h3>
                        </div>

                        <div className="space-y-4">
                            {/* Sliders */}
                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center text-[10px] uppercase font-bold text-zinc-500">
                                    <span>Publicaciones por Día</span>
                                    <span className="text-white font-black">{postsPerDay} posts/día</span>
                                </div>
                                <input
                                    type="range"
                                    min="1"
                                    max="5"
                                    value={postsPerDay}
                                    onChange={(e) => setPostsPerDay(parseInt(e.target.value))}
                                    className="w-full accent-amber-500 bg-zinc-950 h-2 rounded-lg cursor-pointer"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center text-[10px] uppercase font-bold text-zinc-500">
                                    <span>Duración del Plan</span>
                                    <span className="text-white font-black">{durationDays} días</span>
                                </div>
                                <input
                                    type="range"
                                    min="3"
                                    max="30"
                                    value={durationDays}
                                    onChange={(e) => setDurationDays(parseInt(e.target.value))}
                                    className="w-full accent-amber-500 bg-zinc-950 h-2 rounded-lg cursor-pointer"
                                />
                            </div>

                            {/* Prompt/Instructions */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                                    Instrucciones específicas / Enfoque
                                </label>
                                <textarea
                                    value={instructions}
                                    onChange={(e) => setInstructions(e.target.value)}
                                    placeholder="Ej. Promocionar el bot de sorteos de Fairdraw destacando el 10% de descuento en el plan mensual. Usar un tono de urgencia."
                                    rows={4}
                                    className="w-full bg-zinc-950/60 border border-white/5 rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-amber-500/40 transition-all resize-none"
                                />
                            </div>

                            <button
                                onClick={handleStartAutopilot}
                                disabled={running}
                                className="w-full py-3 bg-amber-500 hover:bg-amber-600 disabled:bg-zinc-800 disabled:text-zinc-600 text-black font-black uppercase tracking-widest text-xs rounded-xl flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-amber-500/10"
                            >
                                {running ? (
                                    <>
                                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                        Ejecutando Agentes...
                                    </>
                                ) : (
                                    <>
                                        <Play className="w-3.5 h-3.5 fill-current" />
                                        Iniciar Autopilot Autónomo
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Agent Status Timeline */}
                    <div className="bg-[#0b0b0f] border border-white/5 rounded-3xl p-6">
                        <div className="flex items-center gap-2 border-b border-white/5 pb-3 mb-4">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            <h3 className="text-white font-black text-sm uppercase tracking-tight">Progreso de la Flota</h3>
                        </div>

                        <div className="space-y-4">
                            {steps.map((step, idx) => {
                                const isCurrent = autopilotState.current_node === step.key;
                                const isDone = currentStepIndex > idx || autopilotState.status === "success";
                                const isPending = currentStepIndex < idx && autopilotState.status !== "success";

                                return (
                                    <div key={step.key} className="flex items-center gap-3">
                                        <div className={`w-6 h-6 rounded-full flex items-center justify-center border font-black text-[10px] ${
                                            isDone ? "bg-emerald-500 border-emerald-500 text-black" :
                                            isCurrent ? "bg-amber-500 border-amber-500 text-black animate-pulse" :
                                            "bg-zinc-950 border-white/10 text-zinc-600"
                                        }`}>
                                            {isDone ? "✓" : idx + 1}
                                        </div>
                                        <div className="flex-grow">
                                            <p className={`text-xs font-black uppercase tracking-tight ${
                                                isCurrent ? "text-white" : isDone ? "text-zinc-300" : "text-zinc-600"
                                            }`}>{step.label}</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Cyberpunk Terminal Logs & Outputs */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Live Console Logs */}
                    <div className="bg-[#050508] border border-white/5 rounded-3xl p-6 flex flex-col h-[320px]">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-3 flex-shrink-0">
                            <div className="flex items-center gap-2">
                                <Terminal className="w-4 h-4 text-purple-400" />
                                <h3 className="text-zinc-400 font-black text-xs uppercase tracking-widest">
                                    Agent Live Shell Logs
                                </h3>
                            </div>
                            <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest animate-pulse">
                                {autopilotState.status === "running" ? "Streaming..." : "Standby"}
                            </span>
                        </div>

                        {/* Monospace log console */}
                        <div className="flex-grow bg-black/60 rounded-2xl border border-white/5 p-4 overflow-y-auto font-mono text-[9px] text-zinc-400 space-y-1.5 custom-scrollbar">
                            {autopilotState.logs.length === 0 ? (
                                <p className="text-zinc-700 italic">Esperando que se inicie el Autopilot para streamear logs...</p>
                            ) : (
                                autopilotState.logs.map((log, i) => (
                                    <p key={i} className={`leading-normal ${
                                        log.includes("[ERROR]") ? "text-red-400" :
                                        log.includes("[SUCCESS]") ? "text-emerald-400" :
                                        log.includes("[INICIADO]") || log.includes("[START]") ? "text-amber-400" :
                                        "text-zinc-400"
                                    }`}>{log}</p>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Output Post Previews */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-amber-500" />
                            <h3 className="text-white font-black text-sm uppercase tracking-tight">Publicaciones Generadas</h3>
                        </div>

                        {autopilotState.posts.length === 0 ? (
                            <div className="bg-[#0b0b0f] border border-white/5 rounded-3xl p-8 text-center text-zinc-600 text-xs">
                                Ningún post generado en esta sesión. Los posts aparecerán aquí una vez finalizado el ciclo completo de los agentes.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {autopilotState.posts.map((post, idx) => (
                                    <div key={idx} className="bg-[#0b0b0f] border border-white/5 rounded-2xl overflow-hidden hover:border-white/10 transition-all flex flex-col">
                                        <div className="h-44 relative bg-zinc-950 flex items-center justify-center overflow-hidden border-b border-white/5">
                                            {post.image ? (
                                                <img src={post.image} alt="Creative Asset" className="w-full h-full object-cover" />
                                            ) : (
                                                <Image className="w-8 h-8 text-zinc-800" />
                                            )}
                                            <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md border border-white/10 px-2 py-0.5 rounded text-[8px] font-black uppercase text-amber-400 tracking-wider">
                                                {post.platform}
                                            </div>
                                            <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md border border-white/10 px-2 py-0.5 rounded text-[8px] font-bold text-zinc-300">
                                                {post.date} · {post.time}
                                            </div>
                                        </div>
                                        <div className="p-4 flex-grow flex flex-col justify-between space-y-3">
                                            <div>
                                                <h4 className="text-white font-black text-xs uppercase tracking-tight truncate">{post.title}</h4>
                                                <p className="text-zinc-500 text-[10px] leading-relaxed mt-2 line-clamp-4">{post.copy}</p>
                                            </div>
                                            <div className="pt-2 border-t border-white/5 flex justify-between items-center text-[8px] font-bold text-zinc-500">
                                                <span>APROBACIÓN PENDIENTE</span>
                                                <span className="text-amber-500">AGENT DRAFT</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
