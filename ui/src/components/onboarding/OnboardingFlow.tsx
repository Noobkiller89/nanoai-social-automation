"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkspace, EMPTY_WORKSPACES } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import {
    Building2, Users, Globe, ChevronRight, CheckCircle, XCircle,
    Loader2, Zap, BarChart3, Link, Instagram, Youtube, ShoppingBag,
    Sparkles, ArrowRight, Plus, Trash2
} from "lucide-react";
import { RegisterWorkspaceModal } from "@/components/dashboard/RegisterWorkspaceModal";

type Step = "language" | "workspace-type" | "workspace-select" | "api-connect" | "ready";

export default function OnboardingFlow({ onComplete }: { onComplete: () => void }) {
    const { t, lang, setLang } = useLang();
    const { setActiveWorkspace, setActiveClient, setOnboarded, workspaces, deleteWorkspace } = useWorkspace();
    const [step, setStep] = useState<Step>("language");
    const [selectedType, setSelectedType] = useState<"solo" | "agency" | null>(null);
    const [selectedWs, setSelectedWs] = useState<(typeof EMPTY_WORKSPACES)[0] | null>(null);
    const [apiStatuses, setApiStatuses] = useState<Record<string, "idle" | "testing" | "connected" | "failed">>({});
    const [showRegister, setShowRegister] = useState(false);

    const handleRegisterClose = (createdWs?: any) => {
        setShowRegister(false);
        // If a workspace was created, activate it and go to dashboard immediately
        if (createdWs && createdWs.id) {
            setActiveWorkspace(createdWs);
            setActiveClient(createdWs.clients?.[0] || null);
            setOnboarded(true);
            onComplete();
        }
    };


    const handleTestApi = async (service: string, wsId: string) => {
        const key = `${wsId}-${service}`;
        setApiStatuses(s => ({ ...s, [key]: "testing" }));
        await new Promise(r => setTimeout(r, 1800));
        await new Promise(r => setTimeout(r, 1800));
        const ws = workspaces.find(w => w.id === wsId);
        const api = ws?.clients[0]?.apiConnections?.find(a => a.service === service);
        setApiStatuses(s => ({ ...s, [key]: api?.connected ? "connected" : "failed" }));
    };

    const handleEnter = () => {
        if (selectedWs) {
            setActiveWorkspace(selectedWs);
            setActiveClient(selectedWs.clients[0]);
        }
        setOnboarded(true);
        onComplete();
    };

    const filteredWorkspaces = workspaces.filter(ws => selectedType ? ws.type === selectedType : true);

    const steps: Step[] = ["language", "workspace-type", "workspace-select", "api-connect", "ready"];
    const stepIdx = steps.indexOf(step);

    return (
        <div className="min-h-screen bg-[#050507] flex items-center justify-center p-6 relative overflow-hidden">
            {/* Ambient */}
            <div className="fixed top-[-20%] left-[-10%] w-[800px] h-[800px] rounded-full blur-[250px] pointer-events-none" style={{ background: "rgba(139,92,246,0.08)" }} />
            <div className="fixed bottom-[-20%] right-[-10%] w-[700px] h-[700px] rounded-full blur-[220px] pointer-events-none" style={{ background: "rgba(16,185,129,0.06)" }} />

            {/* Logo top-left */}
            <div className="absolute top-8 left-8 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #fbbf24, #f59e0b)" }}>
                    <BarChart3 className="text-black w-4 h-4 stroke-[3px]" />
                </div>
                <span className="text-white font-black text-sm tracking-tight">NanoAI</span>
            </div>

            {/* Step indicator */}
            <div className="absolute top-8 right-8 flex items-center gap-2">
                {steps.map((s, i) => (
                    <div key={s} className="w-1.5 h-1.5 rounded-full transition-all"
                        style={{ background: i <= stepIdx ? "#8b5cf6" : "rgba(255,255,255,0.12)" }} />
                ))}
            </div>

            <AnimatePresence mode="wait">
                {/* STEP 1: Language */}
                {step === "language" && (
                    <motion.div key="lang" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="text-center space-y-10 max-w-lg w-full">
                        <div className="space-y-4">
                            <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center" style={{ background: "linear-gradient(135deg, #fbbf24, #f59e0b)" }}>
                                <Globe className="text-black w-8 h-8 stroke-[2px]" />
                            </div>
                            <h1 className="text-4xl font-black text-white tracking-tighter">Choose Language</h1>
                            <p className="text-zinc-500 text-sm font-medium">Selecciona el idioma / Choose your language</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            {[
                                { code: "es", label: "Español", flag: "🇪🇸", sub: "Para Latinoamérica y España" },
                                { code: "en", label: "English", flag: "🇺🇸", sub: "For global markets" },
                            ].map(l => (
                                <motion.button key={l.code} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                                    onClick={() => { setLang(l.code as "es" | "en"); setTimeout(() => setStep("workspace-type"), 300); }}
                                    className={`p-6 rounded-2xl border text-left transition-all ${lang === l.code ? "border-purple-500/50" : "border-white/8"}`}
                                    style={{ background: lang === l.code ? "rgba(139,92,246,0.1)" : "rgba(255,255,255,0.02)" }}>
                                    <span className="text-3xl">{l.flag}</span>
                                    <p className="text-white font-black text-lg mt-2">{l.label}</p>
                                    <p className="text-zinc-600 text-xs mt-0.5">{l.sub}</p>
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>
                )}

                {/* STEP 2: Workspace Type */}
                {step === "workspace-type" && (
                    <motion.div key="type" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="text-center space-y-10 max-w-xl w-full">
                        <div className="space-y-3">
                            <h2 className="text-4xl font-black text-white tracking-tighter">{t.workspaceType}</h2>
                            <p className="text-zinc-500 text-sm">{lang === "es" ? "Elige el modo que mejor se adapte a tu negocio" : "Choose the mode that best fits your business"}</p>
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                            {[
                                { type: "solo", icon: Building2, label: t.solo, desc: t.soloDesc, color: "#10b981", details: lang === "es" ? "Acceso directo, configuración rápida, IA enfocada en tu marca" : "Direct access, fast setup, AI focused on your brand" },
                                { type: "agency", icon: Users, label: t.agency, desc: t.agencyDesc, color: "#8b5cf6", details: lang === "es" ? "Multi-cliente, reportes por cliente, agentes especializados" : "Multi-client, per-client reports, specialized agents" },
                            ].map(opt => (
                                <motion.button key={opt.type} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                                    onClick={() => { setSelectedType(opt.type as "solo" | "agency"); setStep("workspace-select"); }}
                                    className="p-6 rounded-2xl border text-left flex items-start gap-5 transition-all"
                                    style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)" }}>
                                    <div className="p-3 rounded-xl flex-shrink-0" style={{ background: `${opt.color}15` }}>
                                        <opt.icon className="w-7 h-7" style={{ color: opt.color }} />
                                    </div>
                                    <div className="flex-grow">
                                        <div className="flex items-center justify-between">
                                            <p className="text-white font-black text-lg">{opt.label}</p>
                                            <ChevronRight className="w-4 h-4 text-zinc-600" />
                                        </div>
                                        <p className="text-zinc-500 text-sm mt-0.5">{opt.desc}</p>
                                        <p className="text-xs mt-2 font-medium" style={{ color: opt.color }}>{opt.details}</p>
                                    </div>
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>
                )}

                {/* STEP 3: Select or Create Workspace */}
                {step === "workspace-select" && (
                    <motion.div key="ws-select" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="space-y-6 max-w-2xl w-full">
                        <div>
                            <h2 className="text-3xl font-black text-white tracking-tighter">
                                {selectedType === "solo"
                                    ? (lang === "es" ? "Tu empresa" : "Your company")
                                    : (lang === "es" ? "Tu agencia" : "Your agency")}
                            </h2>
                            <p className="text-zinc-500 text-sm mt-1">
                                {lang === "es" ? "Crea una nueva o accede a una configuración existente" : "Create a new one or access an existing setup"}
                            </p>
                        </div>

                        {/* PRIMARY: Create New */}
                        <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                            onClick={() => setShowRegister(true)}
                            className="w-full p-5 rounded-2xl text-left flex items-center gap-4 transition-all border-2"
                            style={{ background: "rgba(139,92,246,0.08)", borderColor: "rgba(139,92,246,0.4)", boxShadow: "0 0 40px rgba(139,92,246,0.1)" }}>
                            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 border-2 border-dashed border-purple-500/50">
                                <Sparkles className="w-6 h-6 text-purple-400" />
                            </div>
                            <div className="flex-grow">
                                <p className="text-white font-black text-base">
                                    {lang === "es"
                                        ? (selectedType === "agency" ? "Crear nueva agencia" : "Crear nueva empresa")
                                        : (selectedType === "agency" ? "Create new agency" : "Create new company")}
                                </p>
                                <p className="text-purple-400 text-xs mt-0.5 font-medium">
                                    {lang === "es" ? "Configura APIs, clientes y estadísticas desde cero" : "Set up APIs, clients and stats from scratch"}
                                </p>
                            </div>
                            <ChevronRight className="w-5 h-5 text-purple-400 flex-shrink-0" />
                        </motion.button>

                        {/* Divider */}
                        <div className="flex items-center gap-3">
                            <div className="flex-grow h-px bg-white/6" />
                            <span className="text-zinc-600 text-[9px] font-black uppercase tracking-widest">
                                {lang === "es" ? "o accede a una configuración existente" : "or access an existing setup"}
                            </span>
                            <div className="flex-grow h-px bg-white/6" />
                        </div>

                        {/* Existing workspaces */}
                        <div className="space-y-3">
                            {filteredWorkspaces.map(ws => (
                                <motion.div key={ws.id} whileHover={{ scale: 1.01 }}
                                    onClick={() => { setSelectedWs(ws); setStep("api-connect"); }}
                                    className={`w-full p-5 rounded-2xl text-left flex items-center gap-4 transition-all border cursor-pointer ${selectedWs?.id === ws.id ? "" : "border-white/6"}`}
                                    style={{
                                        background: selectedWs?.id === ws.id ? `${ws.color}12` : "rgba(255,255,255,0.02)",
                                        borderColor: selectedWs?.id === ws.id ? ws.color + "40" : ""
                                    }}>
                                    <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 border border-white/10">
                                        <img src={ws.logo} alt={ws.name} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="flex-grow">
                                        <div className="flex items-center gap-2">
                                            <p className="text-white font-black">{ws.name}</p>
                                            <span className="px-2 py-0.5 rounded-full text-[7px] font-black uppercase tracking-widest"
                                                style={{ background: `${ws.color}15`, color: ws.color }}>
                                                {ws.type === "solo" ? (lang === "es" ? "Empresa" : "Brand") : (lang === "es" ? "Agencia" : "Agency")}
                                            </span>
                                        </div>
                                        <p className="text-zinc-500 text-xs mt-0.5">{ws.ownerName}</p>
                                        {ws.type === "agency" && (
                                            <div className="flex items-center gap-2 mt-2">
                                                {ws.clients.map(c => (
                                                    <div key={c.id} className="flex items-center gap-1">
                                                        <img src={c.logo} alt={c.name} className="w-4 h-4 rounded-full border border-white/10 object-cover" />
                                                        <span className="text-[8px] text-zinc-600 font-bold">{c.name.split(" ")[0]}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        {ws.type === "solo" && (
                                            <div className="flex gap-2 mt-1">
                                                {ws.clients[0]?.apiConnections.filter(a => a.connected).map(a => (
                                                    <span key={a.service} className="text-[8px] font-black text-emerald-400">✓ {a.service.charAt(0).toUpperCase() + a.service.slice(1)}</span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            deleteWorkspace(ws.id);
                                        }}
                                        className="p-2 rounded-lg hover:bg-red-500/20 text-zinc-600 hover:text-red-400 transition-colors flex-shrink-0"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                    <ChevronRight className="w-4 h-4 text-zinc-600 flex-shrink-0" />
                                </motion.div>
                            ))}

                        </div>

                        <button onClick={() => setStep("workspace-type")} className="text-zinc-600 text-xs hover:text-white transition-colors">← {t.back}</button>
                    </motion.div>
                )}



                {/* STEP 4: API Connection */}
                {step === "api-connect" && selectedWs && (
                    <motion.div key="api" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="space-y-8 max-w-2xl w-full">
                        <div>
                            <p className="text-[9px] text-zinc-600 font-black uppercase tracking-widest mb-2">{lang === "es" ? "Paso 3 — Conexiones" : "Step 3 — Connections"}</p>
                            <h2 className="text-3xl font-black text-white tracking-tighter">{t.connectAccounts}</h2>
                            <p className="text-zinc-500 text-sm mt-1">{lang === "es" ? "Conecta tus cuentas de publicidad para extraer datos en tiempo real" : "Connect your ad accounts to pull real-time data"}</p>
                        </div>

                        {/* For agency: show per-client connections; for solo: just the one */}
                        <div className="space-y-4">
                            {selectedWs.clients.map(client => (
                                <div key={client.id} className="p-5 rounded-2xl border border-white/6" style={{ background: "rgba(12,12,16,0.9)" }}>
                                    <div className="flex items-center gap-3 mb-4">
                                        <img src={client.logo} alt={client.name} className="w-8 h-8 rounded-lg object-cover" />
                                        <div>
                                            <p className="text-white font-black text-sm">{client.name}</p>
                                            <p className="text-zinc-600 text-xs">{client.industry}</p>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                    {([
                                            { service: "meta" as const, label: "Facebook + Instagram", icon: "📘", color: "#1877f2", hint: "Meta Ads — Facebook + Instagram + Messenger" },
                                            { service: "google" as const, label: "Google Ads", icon: "🔍", color: "#4285f4", hint: "Search + Shopping + Display + YouTube Ads" },
                                            { service: "tiktok" as const, label: "TikTok Ads", icon: "🎵", color: "#ff0050", hint: "TikTok for Business access token" },
                                            { service: "youtube" as const, label: "YouTube", icon: "▶️", color: "#ff0000", hint: "YouTube Data API — métricas orgánicas" },
                                        ]).map(({ service, label, icon, color, hint }) => {
                                            const conn = client.apiConnections.find(a => a.service === service);
                                            const statusKey = `${client.id}-${service}`;
                                            const apiStatus = apiStatuses[statusKey] || (conn?.connected ? "connected" : "idle");
                                            return (
                                                <div key={service} className="rounded-xl overflow-hidden" style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${apiStatus === "connected" ? color + "30" : "rgba(255,255,255,0.05)"}` }}>
                                                    <div className="flex items-center gap-3 p-3">
                                                        <span className="text-base flex-shrink-0">{icon}</span>
                                                        <div className="flex-grow min-w-0">
                                                            <p className="text-white text-xs font-black">{label}</p>
                                                            {conn?.accountName
                                                                ? <p className="text-zinc-600 text-[9px]">{conn.accountName}</p>
                                                                : <p className="text-zinc-700 text-[9px]">{hint}</p>
                                                            }
                                                        </div>
                                                        {apiStatus === "connected" ? (
                                                            <span className="flex items-center gap-1 text-emerald-400 text-[9px] font-black flex-shrink-0">
                                                                <CheckCircle className="w-3 h-3" /> {t.connected}
                                                            </span>
                                                        ) : apiStatus === "testing" ? (
                                                            <span className="flex items-center gap-1 text-yellow-400 text-[9px] font-black flex-shrink-0">
                                                                <Loader2 className="w-3 h-3 animate-spin" /> {t.connecting}
                                                            </span>
                                                        ) : apiStatus === "failed" ? (
                                                            <span className="flex items-center gap-1 text-red-400 text-[9px] font-black flex-shrink-0">
                                                                <XCircle className="w-3 h-3" /> {lang === "es" ? "Error" : "Failed"}
                                                            </span>
                                                        ) : (
                                                            <button
                                                                onClick={() => handleTestApi(service, String(client.id))}
                                                                className="text-[9px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full transition-all hover:text-white flex-shrink-0"
                                                                style={{ color, border: `1px solid ${color}40`, background: `${color}10` }}
                                                            >
                                                                {lang === "es" ? "Conectar" : "Connect"}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}

                            {/* Add NEW company button directly in Connection Step */}
                            {selectedWs.type === "agency" && (
                                <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                                    onClick={() => setShowRegister(true)}
                                    className="w-full p-6 rounded-2xl border-2 border-dashed border-white/5 bg-white/[0.02] hover:bg-white/[0.04] hover:border-purple-500/40 transition-all flex flex-col items-center justify-center gap-2 group"
                                >
                                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 group-hover:bg-purple-500 group-hover:text-white transition-all">
                                        <Plus className="w-6 h-6" />
                                    </div>
                                    <p className="text-white font-black text-xs uppercase tracking-widest">{lang === 'es' ? 'Añadir Nueva Empresa / Cliente' : 'Add New Company / Client'}</p>
                                    <p className="text-zinc-600 text-[9px] font-bold uppercase">{lang === 'es' ? 'Extrae datos de otra cuenta publicitaria' : 'Extract data from another ad account'}</p>
                                </motion.button>
                            )}
                        </div>

                        <div className="flex items-center gap-3">
                            <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                                onClick={handleEnter}
                                className="flex-grow py-4 rounded-2xl font-black uppercase tracking-wider text-sm text-white flex items-center justify-center gap-3 relative overflow-hidden"
                                style={{ background: "linear-gradient(135deg, #7c3aed, #8b5cf6, #a78bfa)", boxShadow: "0 10px 40px rgba(139,92,246,0.4)" }}>
                                <Sparkles className="w-4 h-4" />
                                {lang === "es" ? "Entrar al Dashboard" : "Enter Dashboard"}
                                <ArrowRight className="w-4 h-4" />
                            </motion.button>
                        </div>
                        <div className="text-center">
                            <button onClick={() => setStep("workspace-select")} className="text-zinc-600 text-xs hover:text-white transition-colors">← {t.back}</button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {showRegister && (
                <RegisterWorkspaceModal onClose={handleRegisterClose} />
            )}
        </div>
    );
}
