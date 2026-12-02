"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Sparkles, Zap, Copy, RefreshCw, MessageSquare, CheckCircle,
    ChevronRight, AlertCircle, Star, Search, Plus, Trash2, Eye, Download
} from "lucide-react";
import { SovereignAPI } from "@/services/api";
import { useWorkspace } from "@/context/WorkspaceContext";

// ─── Constants ───────────────────────────────────────────────────────────────
const PLATFORMS = ["Meta", "Instagram", "Google", "TikTok", "LinkedIn"];
const INDUSTRIES = ["E-commerce", "SaaS", "Restauración", "Fitness", "Real Estate", "Tech"];
const MAX_HEADLINES = 15;
const MAX_DESCRIPTIONS = 4;
const HEADLINE_MAX = 30;
const DESC_MAX = 90;

const TONE_OPTIONS = [
    { id: "urgency",    label: "🔥 Urgencia",    desc: "Escasez y FOMO" },
    { id: "authority",  label: "👑 Autoridad",    desc: "Posicionamiento experto" },
    { id: "emotion",    label: "❤️ Emoción",      desc: "Empatía y conexión" },
    { id: "curiosity",  label: "🧠 Curiosidad",   desc: "Ganchos de loop abierto" },
];

const OBJECTIVE_LABELS: Record<string, string> = {
    SALES: "Ventas / ROAS",
    LEAD_GENERATION: "Prospectos / CPA",
    OUTBOUND_TRAFFIC: "Tráfico / CTR",
    BRAND_AWARENESS: "Marca / CPM",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const charColor = (len: number, max: number) =>
    len > max ? "text-rose-400" : len > max * 0.9 ? "text-amber-400" : "text-emerald-400";

// ─── Google Search Preview ────────────────────────────────────────────────────
function GoogleSearchPreview({ headlines, descriptions, displayUrl }: {
    headlines: string[];
    descriptions: string[];
    displayUrl: string;
}) {
    const filled = headlines.filter(h => h.trim());
    const descs  = descriptions.filter(d => d.trim());
    const h1 = filled[0] || "Titular Principal del Anuncio";
    const h2 = filled[1] || "Segunda Propuesta de Valor";
    const h3 = filled[2] || "CTA Claro y Directo";
    const d1 = descs[0] || "Descripción del beneficio principal que ofrece tu producto o servicio.";
    const d2 = descs[1] || "";

    return (
        <div className="p-5 rounded-2xl space-y-2" style={{ background: "#fff", border: "1px solid #e0e0e0" }}>
            <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-3">Preview · Anuncio de Búsqueda de Google</p>
            <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] px-1.5 py-0.5 rounded font-black text-emerald-700 bg-emerald-50 border border-emerald-200">An</span>
                <span className="text-[11px] text-zinc-500">{displayUrl || "www.tusitio.com"}</span>
            </div>
            <div className="text-[17px] font-semibold leading-snug" style={{ color: "#1558d6" }}>
                {h1}{filled[1] ? ` | ${h2}` : ""}{filled[2] ? ` | ${h3}` : ""}
            </div>
            <div className="text-[13px] leading-relaxed" style={{ color: "#4d5156" }}>
                {d1}{d2 ? " " + d2 : ""}
            </div>
        </div>
    );
}

// ─── RSA Builder (Google Mode) ────────────────────────────────────────────────
function RSABuilder({ objective, onGenerate, generating }: {
    objective: string;
    onGenerate: (headlines: string[], descriptions: string[]) => void;
    generating: boolean;
}) {
    const [headlines, setHeadlines] = useState<string[]>(Array(5).fill(""));
    const [descriptions, setDescriptions] = useState<string[]>(Array(2).fill(""));
    const [displayUrl, setDisplayUrl] = useState("www.tusitio.com");

    const setH = (i: number, v: string) => {
        const n = [...headlines]; n[i] = v; setHeadlines(n);
    };
    const setD = (i: number, v: string) => {
        const n = [...descriptions]; n[i] = v; setDescriptions(n);
    };
    const addHeadline = () => {
        if (headlines.length < MAX_HEADLINES) setHeadlines([...headlines, ""]);
    };
    const addDescription = () => {
        if (descriptions.length < MAX_DESCRIPTIONS) setDescriptions([...descriptions, ""]);
    };
    const removeH = (i: number) => setHeadlines(headlines.filter((_, idx) => idx !== i));
    const removeD = (i: number) => setDescriptions(descriptions.filter((_, idx) => idx !== i));

    return (
        <div className="space-y-6">
            {/* Mission badge */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest"
                style={{ background: "rgba(6,182,212,0.08)", border: "1px solid rgba(6,182,212,0.2)", color: "#67e8f9" }}>
                <Zap className="w-3 h-3" />
                Misión Activa: {OBJECTIVE_LABELS[objective] || objective}
            </div>

            {/* Display URL */}
            <div>
                <label className="block text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-2">URL de Visualización</label>
                <input
                    value={displayUrl}
                    onChange={e => setDisplayUrl(e.target.value)}
                    className="w-full rounded-xl py-2.5 px-4 text-white text-xs focus:outline-none"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
                    placeholder="www.tusitio.com/producto"
                />
            </div>

            {/* Headlines */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                        Titulares <span className="text-zinc-700">({headlines.length}/{MAX_HEADLINES})</span>
                    </label>
                    {headlines.length < MAX_HEADLINES && (
                        <button onClick={addHeadline}
                            className="flex items-center gap-1 text-[8px] font-black text-cyan-400 uppercase tracking-wider hover:text-cyan-300 transition-colors">
                            <Plus className="w-3 h-3" /> Añadir
                        </button>
                    )}
                </div>
                <div className="space-y-2">
                    {headlines.map((h, i) => (
                        <div key={i} className="flex items-center gap-2">
                            <span className="text-[8px] font-black text-zinc-700 w-4 text-right flex-shrink-0">{i + 1}</span>
                            <div className="relative flex-1">
                                <input
                                    value={h}
                                    onChange={e => setH(i, e.target.value)}
                                    maxLength={HEADLINE_MAX}
                                    placeholder={`Titular ${i + 1}...`}
                                    className="w-full rounded-xl py-2 px-3 pr-12 text-white text-xs focus:outline-none"
                                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
                                />
                                <span className={`absolute right-2 top-1/2 -translate-y-1/2 text-[8px] font-black ${charColor(h.length, HEADLINE_MAX)}`}>
                                    {h.length}
                                </span>
                            </div>
                            {headlines.length > 3 && (
                                <button onClick={() => removeH(i)} className="text-zinc-700 hover:text-rose-400 transition-colors flex-shrink-0">
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Descriptions */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                        Descripciones <span className="text-zinc-700">({descriptions.length}/{MAX_DESCRIPTIONS})</span>
                    </label>
                    {descriptions.length < MAX_DESCRIPTIONS && (
                        <button onClick={addDescription}
                            className="flex items-center gap-1 text-[8px] font-black text-cyan-400 uppercase tracking-wider hover:text-cyan-300 transition-colors">
                            <Plus className="w-3 h-3" /> Añadir
                        </button>
                    )}
                </div>
                <div className="space-y-2">
                    {descriptions.map((d, i) => (
                        <div key={i} className="flex items-start gap-2">
                            <span className="text-[8px] font-black text-zinc-700 w-4 text-right flex-shrink-0 mt-2.5">{i + 1}</span>
                            <div className="relative flex-1">
                                <textarea
                                    value={d}
                                    onChange={e => setD(i, e.target.value)}
                                    maxLength={DESC_MAX}
                                    rows={2}
                                    placeholder={`Descripción ${i + 1} (max 90 chars)...`}
                                    className="w-full rounded-xl py-2 px-3 text-white text-xs focus:outline-none resize-none"
                                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
                                />
                                <span className={`absolute right-2 bottom-2 text-[8px] font-black ${charColor(d.length, DESC_MAX)}`}>
                                    {d.length}
                                </span>
                            </div>
                            {descriptions.length > 1 && (
                                <button onClick={() => removeD(i)} className="text-zinc-700 hover:text-rose-400 transition-colors flex-shrink-0 mt-2.5">
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* AI Generate */}
            <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => onGenerate(headlines, descriptions)}
                disabled={generating || headlines.filter(h => h.trim()).length === 0}
                className="w-full py-4 rounded-xl font-black text-[11px] uppercase tracking-widest text-white flex items-center justify-center gap-2 disabled:opacity-40"
                style={{ background: "linear-gradient(135deg, #1e40af, #1558d6)", boxShadow: "0 10px 30px rgba(21,88,214,0.25)" }}
            >
                {generating
                    ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Generando RSA...</>
                    : <><Search className="w-3.5 h-3.5" /> Generar Variantes con IA</>
                }
            </motion.button>

            {/* Preview */}
            <div>
                <div className="flex items-center gap-2 mb-3">
                    <Eye className="w-3 h-3 text-zinc-600" />
                    <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Vista Previa en Vivo</span>
                </div>
                <GoogleSearchPreview headlines={headlines} descriptions={descriptions} displayUrl={displayUrl} />
            </div>
        </div>
    );
}

// ─── Standard Copy Result Card ────────────────────────────────────────────────
function CopyResultCard({ result, onCopy }: { result: any; onCopy: (text: string) => void }) {
    const [copied, setCopied] = useState(false);
    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text).catch(() => { });
        setCopied(true);
        onCopy(text);
        setTimeout(() => setCopied(false), 2000);
    };

    const triggerColor: Record<string, string> = {
        scarcity: "#fb923c", social_proof: "#10b981",
        curiosity: "#8b5cf6", authority: "#facc15", emotion: "#ec4899",
    };

    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="p-5 rounded-2xl space-y-3 relative" style={{ background: "rgba(139,92,246,0.06)", border: "1px solid rgba(139,92,246,0.15)" }}>
                <div className="flex justify-between items-start">
                    <div>
                        <span className="text-[9px] font-black text-purple-400 uppercase tracking-widest">Copy Principal</span>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full text-white"
                                style={{ background: (triggerColor[result.psychological_trigger] || "#8b5cf6") + "22", color: triggerColor[result.psychological_trigger] || "#8b5cf6" }}>
                                {result.psychological_trigger}
                            </span>
                            <span className="text-[8px] font-black text-zinc-600">{result.generated_by}</span>
                        </div>
                    </div>
                    <button onClick={() => handleCopy(result.primary_copy)}
                        className="p-2 rounded-lg hover:bg-white/10 transition-colors text-zinc-500 hover:text-white">
                        {copied ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                </div>
                <p className="text-white text-sm leading-relaxed font-medium">"{result.primary_copy}"</p>
                <div className="flex justify-between items-center pt-2 border-t border-white/10">
                    <span className="text-[9px] text-zinc-600 font-bold">Hook: <span className="text-zinc-400">"{result.hook}"</span></span>
                    <span className={`text-[9px] font-black ${result.primary_copy?.length > result.char_limit ? "text-rose-400" : "text-emerald-400"}`}>
                        {result.primary_copy?.length}/{result.char_limit} chars
                    </span>
                </div>
            </div>

            <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest w-20">CTA</span>
                <span className="px-4 py-1.5 rounded-full text-[10px] font-black text-white"
                    style={{ background: "linear-gradient(135deg, #7c3aed, #9333ea)" }}>{result.cta}</span>
                <button onClick={() => handleCopy(result.cta)} className="ml-auto text-zinc-600 hover:text-white transition-colors">
                    <Copy className="w-3 h-3" />
                </button>
            </div>

            {result.secondary_copy !== result.primary_copy && (
                <div className="p-4 rounded-xl space-y-2" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
                    <div className="flex justify-between">
                        <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Variación B</span>
                        <button onClick={() => handleCopy(result.secondary_copy)} className="text-zinc-600 hover:text-white transition-colors">
                            <Copy className="w-3 h-3" />
                        </button>
                    </div>
                    <p className="text-zinc-400 text-xs leading-relaxed italic">"{result.secondary_copy}"</p>
                </div>
            )}
        </motion.div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function CopywriterStudio({ projectId, industry: defaultIndustry = "E-commerce" }: {
    projectId?: number;
    industry?: string;
}) {
    const { activeObjective, activeClient } = useWorkspace();
    const [platform, setPlatform] = useState("Meta");
    const [industry, setIndustry] = useState(defaultIndustry || activeClient?.industry || "E-commerce");
    const [headline, setHeadline] = useState("");
    const [generating, setGenerating] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [useAI, setUseAI] = useState(false);
    const [critique, setCritique] = useState<any>(null);
    const [currentCopy, setCurrentCopy] = useState("");
    const [critiquing, setCritiquing] = useState(false);
    const [error, setError] = useState("");

    const isGoogleMode = platform === "Google";
    const objective = activeObjective || activeClient?.kpiConfig?.mainObjective || "SALES";

    // Auto-sync industry from active client
    useEffect(() => {
        if (activeClient?.industry) setIndustry(activeClient.industry);
    }, [activeClient]);

    const handleGenerate = async () => {
        if (!headline.trim()) { setError("Escribe un mensaje clave o titular primero."); return; }
        setError("");
        setGenerating(true);
        setResult(null);
        try {
            const data = await SovereignAPI.generateCopy({
                industry,
                platform,
                headline,
                use_ai: useAI,
                objective
            });
            setResult(data);
        } catch {
            setError("Backend offline — verifica que el kernel esté activo.");
        }
        setGenerating(false);
    };

    const handleRSAGenerate = async (headlines: string[], descriptions: string[]) => {
        setGenerating(true);
        setResult(null);
        try {
            const filled = headlines.filter(h => h.trim());
            const filledD = descriptions.filter(d => d.trim());
            const data = await SovereignAPI.generateCopy({
                industry,
                platform: "Google",
                headline: filled[0] || "Google RSA",
                use_ai: useAI,
                objective,
                rsa_headlines: filled,
                rsa_descriptions: filledD,
            });
            setResult({ ...data, mode: "rsa", headlines: filled, descriptions: filledD });
        } catch {
            setError("Backend offline — verifica que el kernel esté activo.");
        }
        setGenerating(false);
    };

    const handleCritique = async () => {
        if (!currentCopy.trim()) return;
        setCritiquing(true);
        try {
            const data = await SovereignAPI.critiqueCopy({ copy: currentCopy, platform });
            setCritique(data);
        } catch { }
        setCritiquing(false);
    };

    const gradeColor = (grade: string) => grade === "A" ? "#10b981" : grade === "B" ? "#f59e0b" : "#ef4444";

    return (
        <div className="space-y-8 px-4">
            {/* Header */}
            <div className="flex items-center gap-4">
                <div className="h-px w-12 bg-gradient-to-r from-fuchsia-500 to-transparent" />
                <div>
                    <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500">
                        Sovereign AI — Creative Module
                    </h2>
                    <p className="text-white font-black text-xl tracking-tight mt-0.5">
                        {isGoogleMode ? "Google Ads RSA Studio" : "Copywriter Studio V10"}
                    </p>
                </div>
                {isGoogleMode && (
                    <div className="ml-auto flex items-center gap-2 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest"
                        style={{ background: "rgba(21,88,214,0.15)", border: "1px solid rgba(21,88,214,0.3)", color: "#93c5fd" }}>
                        <Search className="w-3 h-3" />
                        RSA Search Mode
                    </div>
                )}
            </div>

            {/* Platform Selector */}
            <div className="flex flex-wrap gap-2">
                {PLATFORMS.map(p => (
                    <button
                        key={p}
                        onClick={() => { setPlatform(p); setResult(null); setError(""); }}
                        className="px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-wider transition-all"
                        style={{
                            background: platform === p
                                ? p === "Google" ? "rgba(21,88,214,0.2)" : "rgba(139,92,246,0.2)"
                                : "rgba(255,255,255,0.03)",
                            border: platform === p
                                ? p === "Google" ? "1px solid rgba(21,88,214,0.5)" : "1px solid rgba(139,92,246,0.5)"
                                : "1px solid rgba(255,255,255,0.06)",
                            color: platform === p
                                ? p === "Google" ? "#93c5fd" : "#c4b5fd"
                                : "#52525b"
                        }}
                    >{p}</button>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* LEFT: Input Panel */}
                <div className="space-y-6">
                    <div className="p-6 rounded-[2rem] space-y-5" style={{ background: "rgba(12,12,16,0.9)", border: "1px solid rgba(255,255,255,0.05)" }}>

                        {isGoogleMode ? (
                            /* ── GOOGLE RSA MODE ── */
                            <RSABuilder objective={objective} onGenerate={handleRSAGenerate} generating={generating} />
                        ) : (
                            /* ── STANDARD MODE (Meta / TikTok / etc.) ── */
                            <>
                                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">1. Configurar Misión</p>

                                {/* Objective badge */}
                                <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest"
                                    style={{ background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.15)", color: "#c4b5fd" }}>
                                    <Sparkles className="w-3 h-3" />
                                    Misión: {OBJECTIVE_LABELS[objective] || objective}
                                </div>

                                {/* Industry */}
                                <div>
                                    <label className="block text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-2">Industria / Vertical</label>
                                    <div className="flex flex-wrap gap-2">
                                        {INDUSTRIES.map(ind => (
                                            <button key={ind} onClick={() => setIndustry(ind)}
                                                className="px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-wider transition-all"
                                                style={{
                                                    background: industry === ind ? "rgba(6,182,212,0.15)" : "rgba(255,255,255,0.03)",
                                                    border: industry === ind ? "1px solid rgba(6,182,212,0.4)" : "1px solid rgba(255,255,255,0.06)",
                                                    color: industry === ind ? "#67e8f9" : "#52525b"
                                                }}>{ind}</button>
                                        ))}
                                    </div>
                                </div>

                                {/* Headline input */}
                                <div>
                                    <label className="block text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-2">Mensaje Clave / Titular</label>
                                    <textarea
                                        value={headline}
                                        onChange={e => setHeadline(e.target.value)}
                                        placeholder="ej: 'Nueva colección otoño con lana orgánica' o 'Prueba SaaS gratis 14 días'"
                                        rows={3}
                                        className="w-full rounded-xl py-3 px-4 text-white text-sm focus:outline-none resize-none"
                                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
                                    />
                                </div>

                                {/* AI toggle */}
                                <div className="flex items-center justify-between p-3 rounded-xl"
                                    style={{ background: "rgba(139,92,246,0.06)", border: "1px solid rgba(139,92,246,0.1)" }}>
                                    <div className="flex items-center gap-2">
                                        <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                                        <div>
                                            <p className="text-[9px] font-black text-zinc-300 uppercase tracking-wider">Modo Gemini AI</p>
                                            <p className="text-[8px] text-zinc-600">Requiere GEMINI_KEY en el backend</p>
                                        </div>
                                    </div>
                                    <button onClick={() => setUseAI(!useAI)}
                                        className="w-10 h-5 rounded-full transition-all relative"
                                        style={{ background: useAI ? "rgba(139,92,246,0.6)" : "rgba(255,255,255,0.1)" }}>
                                        <div className="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all"
                                            style={{ left: useAI ? "calc(100% - 1.1rem)" : "0.1rem" }} />
                                    </button>
                                </div>

                                {error && (
                                    <div className="flex items-center gap-2 text-[10px] text-rose-400 font-bold">
                                        <AlertCircle className="w-3.5 h-3.5" /> {error}
                                    </div>
                                )}

                                <motion.button
                                    whileTap={{ scale: 0.97 }}
                                    onClick={handleGenerate}
                                    disabled={generating}
                                    className="w-full py-4 rounded-xl font-black text-[11px] uppercase tracking-widest text-white flex items-center justify-center gap-2"
                                    style={{ background: "linear-gradient(135deg, #7c3aed, #a21caf)", boxShadow: "0 10px 30px rgba(139,92,246,0.25)" }}>
                                    {generating
                                        ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Escribiendo...</>
                                        : <><Zap className="w-3.5 h-3.5 text-yellow-300" /> Generar Copy Creativo</>
                                    }
                                </motion.button>
                            </>
                        )}
                    </div>

                    {/* Copy Critique Panel (universal) */}
                    {!isGoogleMode && (
                        <div className="p-6 rounded-[2rem] space-y-4" style={{ background: "rgba(12,12,16,0.9)", border: "1px solid rgba(255,255,255,0.05)" }}>
                            <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                                <Star className="w-3.5 h-3.5 text-yellow-400" /> Analizar Copy Existente
                            </p>
                            <textarea
                                value={currentCopy}
                                onChange={e => setCurrentCopy(e.target.value)}
                                placeholder="Pega tu copy actual para recibir un score de IA e ideas de mejora..."
                                rows={3}
                                className="w-full rounded-xl py-3 px-4 text-white text-sm focus:outline-none resize-none"
                                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
                            />
                            <button
                                onClick={handleCritique}
                                disabled={critiquing || !currentCopy.trim()}
                                className="w-full py-3 rounded-xl font-black text-[10px] uppercase tracking-widest text-zinc-400 hover:text-white transition-colors"
                                style={{ border: "1px solid rgba(255,255,255,0.08)" }}>
                                {critiquing ? "Analizando..." : "Puntuar Este Copy →"}
                            </button>
                            <AnimatePresence>
                                {critique && (
                                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                                        className="rounded-xl p-4 space-y-3"
                                        style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
                                        <div className="flex items-center justify-between">
                                            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Score</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-2xl font-black" style={{ color: gradeColor(critique.grade) }}>{critique.copy_score}</span>
                                                <span className="text-sm font-black px-2 py-0.5 rounded-full"
                                                    style={{ background: gradeColor(critique.grade) + "22", color: gradeColor(critique.grade) }}>
                                                    Grado {critique.grade}
                                                </span>
                                            </div>
                                        </div>
                                        {critique.suggestions?.map((s: string, i: number) => (
                                            <div key={i} className="flex gap-2 text-[9px] text-zinc-400">
                                                <ChevronRight className="w-3 h-3 text-purple-400 flex-shrink-0 mt-0.5" />
                                                {s}
                                            </div>
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                </div>

                {/* RIGHT: Output Panel */}
                <div className="space-y-4">
                    {!result && !generating && (
                        <div className="h-80 flex flex-col items-center justify-center text-center rounded-[2rem] space-y-4"
                            style={{ background: "rgba(8,8,12,0.6)", border: "1px dashed rgba(255,255,255,0.06)" }}>
                            <div className="p-6 rounded-full" style={{ background: isGoogleMode ? "rgba(21,88,214,0.08)" : "rgba(139,92,246,0.08)" }}>
                                {isGoogleMode
                                    ? <Search className="w-10 h-10 text-blue-500/40" />
                                    : <MessageSquare className="w-10 h-10 text-purple-500/40" />
                                }
                            </div>
                            <div>
                                <p className="text-zinc-600 font-black uppercase tracking-widest text-[10px]">
                                    {isGoogleMode ? "Completa los titulares y genera variantes" : "Awaiting Copywriting Brief"}
                                </p>
                                <p className="text-zinc-700 text-[9px] mt-1">
                                    {isGoogleMode ? "El preview se actualiza en tiempo real" : "Fill in the form and click Generate"}
                                </p>
                            </div>
                        </div>
                    )}

                    {generating && (
                        <div className="h-80 flex flex-col items-center justify-center rounded-[2rem] gap-4"
                            style={{ background: "rgba(8,8,12,0.6)", border: `1px solid ${isGoogleMode ? "rgba(21,88,214,0.1)" : "rgba(139,92,246,0.1)"}` }}>
                            <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1, repeat: Infinity }}
                                className="p-5 rounded-full"
                                style={{ background: isGoogleMode ? "rgba(21,88,214,0.1)" : "rgba(139,92,246,0.1)" }}>
                                {isGoogleMode
                                    ? <Search className="w-8 h-8 text-blue-400" />
                                    : <Sparkles className="w-8 h-8 text-purple-400" />
                                }
                            </motion.div>
                            <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">Sovereign Writer crafting...</p>
                        </div>
                    )}

                    {result && !generating && (
                        <div className="p-6 rounded-[2rem] space-y-4" style={{ background: "rgba(12,12,16,0.9)", border: "1px solid rgba(255,255,255,0.05)" }}>
                            <div className="flex justify-between items-center mb-2">
                                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                                    {result.mode === "rsa" ? "Google RSA Generado" : `Copy Generado — ${result.platform}`}
                                </p>
                                <button onClick={isGoogleMode ? () => {} : handleGenerate}
                                    className="flex items-center gap-1 text-[9px] font-black text-zinc-500 hover:text-white uppercase tracking-wider transition-colors">
                                    <RefreshCw className="w-3 h-3" /> Regenerar
                                </button>
                            </div>

                            {result.mode === "rsa" ? (
                                /* RSA Result */
                                <div className="space-y-4">
                                    <div className="p-4 rounded-xl space-y-3" style={{ background: "rgba(21,88,214,0.06)", border: "1px solid rgba(21,88,214,0.15)" }}>
                                        <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest">Titulares RSA Aprobados</p>
                                        {result.headlines?.map((h: string, i: number) => (
                                            <div key={i} className="flex items-center justify-between gap-2">
                                                <span className="text-[8px] font-black text-zinc-700 w-4">{i + 1}</span>
                                                <span className="flex-1 text-xs text-white font-medium">"{h}"</span>
                                                <span className={`text-[8px] font-black ${charColor(h.length, HEADLINE_MAX)}`}>{h.length}</span>
                                                <button onClick={() => navigator.clipboard.writeText(h)} className="text-zinc-600 hover:text-white transition-colors">
                                                    <Copy className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex justify-between items-center p-4 rounded-xl" style={{ background: "rgba(21,88,214,0.04)", border: "1px solid rgba(21,88,214,0.1)" }}>
                                        <div className="flex items-center gap-2">
                                            <Download className="w-3.5 h-3.5 text-blue-400" />
                                            <p className="text-[9px] font-black text-white uppercase tracking-widest">Planilla para Google Ads</p>
                                        </div>
                                        <button 
                                            onClick={() => {
                                                const csv = [
                                                    ["Type", "Headline", "Description", "Display URL"],
                                                    ...result.headlines.map((h: string) => ["Headline", h, "", activeClient?.website || ""]),
                                                    ...result.descriptions.map((d: string) => ["Description", "", d, activeClient?.website || ""])
                                                ].map(row => row.join(",")).join("\n");
                                                const blob = new Blob([csv], { type: 'text/csv' });
                                                const url = window.URL.createObjectURL(blob);
                                                const a = document.createElement('a');
                                                a.href = url;
                                                a.download = `NanoAI_RSA_${activeClient?.name}_${new Date().toISOString().slice(0,10)}.csv`;
                                                a.click();
                                            }}
                                            className="px-4 py-2 rounded-lg bg-blue-500/20 text-blue-400 text-[8px] font-black uppercase tracking-widest hover:bg-blue-500/30 transition-all border border-blue-500/30"
                                        >
                                            Exportar CSV
                                        </button>
                                    </div>
                                    <GoogleSearchPreview headlines={result.headlines || []} descriptions={result.descriptions || []} displayUrl={activeClient?.website || "www.tusitio.com"} />
                                </div>
                            ) : (
                                <CopyResultCard result={result} onCopy={setCurrentCopy} />
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
