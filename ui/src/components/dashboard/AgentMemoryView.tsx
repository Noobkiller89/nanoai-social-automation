"use client";

import { useState, useEffect } from "react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
    Brain, Database, Plus, Trash2, Save, Sparkles, AlertCircle,
    FileText, CheckCircle, Tag, Key, RefreshCw, Layers, ShieldAlert,
    HelpCircle, BookOpen, Image, HeartHandshake, Eye
} from "lucide-react";

const KERNEL = "";

interface MemoryEntry {
    id: number;
    role: string;
    content: string;
    tags: string[];
    importance: number;
    created_at: string;
}

export default function AgentMemoryView() {
    const { activeClient } = useWorkspace();
    const { t } = useLang();

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [savingEntry, setSavingEntry] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    // Brand DNA fields
    const [voice, setVoice] = useState("");
    const [tone, setTone] = useState("");
    const [audience, setAudience] = useState("");
    const [values, setValues] = useState("");
    const [prohibitedWords, setProhibitedWords] = useState("");

    // KPIs targets
    const [targetRoas, setTargetRoas] = useState("4.5");
    const [targetCpa, setTargetCpa] = useState("40");

    // Insights and Entries lists
    const [insights, setInsights] = useState<any[]>([]);
    const [entries, setEntries] = useState<MemoryEntry[]>([]);

    // New custom entry form
    const [newEntryContent, setNewEntryContent] = useState("");
    const [newEntryTag, setNewEntryTag] = useState("regla");
    const [newEntryImportance, setNewEntryImportance] = useState(0.8);

    const clientColor = activeClient?.color || "#8b5cf6";
    const clientName = activeClient?.name || "Client";

    // Load Memory Data
    const loadMemory = async () => {
        if (!clientName) return;
        setLoading(true);
        setError(null);
        try {
            const res = await axios.get(`${KERNEL}/api/v10/memory/${encodeURIComponent(clientName)}`);
            const data = res.data;

            // Load brand dna
            const dna = data.brand_dna || {};
            setVoice(dna.voice || "");
            setTone(dna.tone || "");
            setAudience(dna.audience || "");
            setValues(dna.values || "");
            setProhibitedWords(dna.prohibited_words || "");

            // Load kpis
            const kpi = data.kpi_targets || {};
            setTargetRoas(kpi.target_roas || "4.5");
            setTargetCpa(kpi.target_cpa || "40");

            // Load insights & entries
            setInsights(data.insights || []);
            setEntries(data.entries || []);
        } catch (err: any) {
            console.error("Error loading memory:", err);
            setError("No se pudo cargar la memoria del agente. Revisa la conexión con el kernel.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadMemory();
    }, [clientName]);

    // Save Brand DNA and KPIs
    const handleSaveMemory = async () => {
        if (!clientName) return;
        setSaving(true);
        setError(null);
        setSuccessMsg(null);
        try {
            await axios.post(`${KERNEL}/api/v10/memory/${encodeURIComponent(clientName)}`, {
                brand_dna: {
                    voice,
                    tone,
                    audience,
                    values,
                    prohibited_words: prohibitedWords
                },
                kpi_targets: {
                    target_roas: targetRoas,
                    target_cpa: targetCpa
                },
                insights: insights
            });
            setSuccessMsg("Memoria de marca guardada correctamente.");
            setTimeout(() => setSuccessMsg(null), 3000);
        } catch (err) {
            setError("Error al guardar la memoria del agente.");
        } finally {
            setSaving(false);
        }
    };

    // Add Custom Memory Entry (KB or Rule)
    const handleAddEntry = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newEntryContent.trim() || !clientName) return;

        setSavingEntry(true);
        setError(null);
        try {
            await axios.post(`${KERNEL}/api/v10/memory/${encodeURIComponent(clientName)}/entry`, {
                content: newEntryContent,
                role: "system",
                tags: [newEntryTag],
                importance: newEntryImportance
            });
            setNewEntryContent("");
            setSuccessMsg("Entrada de memoria inyectada con éxito.");
            setTimeout(() => setSuccessMsg(null), 3000);
            // Refresh list
            loadMemory();
        } catch (err) {
            setError("Error al inyectar entrada de memoria.");
        } finally {
            setSavingEntry(false);
        }
    };

    return (
        <div className="space-y-6 pb-12" style={{ fontFamily: "var(--font-geist-sans, Inter, sans-serif)" }}>
            {/* Header Area */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-zinc-950/40 p-6 rounded-3xl border border-white/5 backdrop-blur-md">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg"
                         style={{ background: `linear-gradient(135deg, ${clientColor}, #000)`, border: `1px solid ${clientColor}40` }}>
                        <Brain className="text-white w-6 h-6 animate-pulse" />
                    </div>
                    <div>
                        <h2 className="text-white font-black text-xl tracking-tight uppercase">Memoria de Agente</h2>
                        <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mt-0.5">
                            Inyección de Bases de Conocimiento, Manual de Marca y Reglas para los Agentes Autónomos.
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={loadMemory}
                        disabled={loading}
                        className="px-4 py-2 bg-white/5 border border-white/5 text-zinc-400 hover:text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 hover:bg-white/10"
                    >
                        <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
                        Sincronizar
                    </button>
                    <button
                        onClick={handleSaveMemory}
                        disabled={saving}
                        className="px-5 py-2 text-black rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 hover:scale-105 active:scale-95 shadow-md shadow-purple-500/20"
                        style={{ background: clientColor }}
                    >
                        {saving ? (
                            <RefreshCw size={12} className="animate-spin" />
                        ) : (
                            <Save size={12} />
                        )}
                        Guardar Cambios
                    </button>
                </div>
            </div>

            {/* Error / Success Alerts */}
            <AnimatePresence>
                {error && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                                className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-3 text-red-400 text-xs">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        <span>{error}</span>
                    </motion.div>
                )}
                {successMsg && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                                className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 text-emerald-400 text-xs">
                        <CheckCircle className="w-4 h-4 flex-shrink-0" />
                        <span>{successMsg}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Columns - Configuration and Manuals */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Manual de Marca y DNA */}
                    <div className="bg-[#0b0b0f] border border-white/5 rounded-3xl p-6 space-y-4">
                        <div className="flex items-center gap-2.5 border-b border-white/5 pb-3">
                            <BookOpen className="w-4 h-4" style={{ color: clientColor }} />
                            <h3 className="text-white font-black text-sm uppercase tracking-tight">Manual de Marca y Guidelines</h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Voz de la Marca</label>
                                <textarea
                                    value={voice}
                                    onChange={(e) => setVoice(e.target.value)}
                                    placeholder="Ej: Innovadora, empática, profesional pero cercana."
                                    rows={3}
                                    className="w-full bg-zinc-950/60 border border-white/5 rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-purple-500/40 focus:ring-1 focus:ring-purple-500/20 transition-all resize-none"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Tono del Mensaje</label>
                                <textarea
                                    value={tone}
                                    onChange={(e) => setTone(e.target.value)}
                                    placeholder="Ej: Entusiasta, directo a los beneficios, sin tecnicismos innecesarios."
                                    rows={3}
                                    className="w-full bg-zinc-950/60 border border-white/5 rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-purple-500/40 focus:ring-1 focus:ring-purple-500/20 transition-all resize-none"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Público Objetivo (Audience)</label>
                            <input
                                type="text"
                                value={audience}
                                onChange={(e) => setAudience(e.target.value)}
                                placeholder="Ej: Emprendedores de tecnología, startups en fase semilla, directores de marketing"
                                className="w-full bg-zinc-950/60 border border-white/5 rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-purple-500/40 transition-all"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Valores Clave (Keywords)</label>
                                <textarea
                                    value={values}
                                    onChange={(e) => setValues(e.target.value)}
                                    placeholder="Ej: Automatización, Eficiencia, Retorno de inversión (ROAS)"
                                    rows={2}
                                    className="w-full bg-zinc-950/60 border border-white/5 rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-purple-500/40 transition-all resize-none"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider text-amber-500">Palabras Prohibidas / Restricciones</label>
                                <textarea
                                    value={prohibitedWords}
                                    onChange={(e) => setProhibitedWords(e.target.value)}
                                    placeholder="Ej: Garantizado, Gratis (prohibido por políticas), Falso"
                                    rows={2}
                                    className="w-full bg-zinc-950/60 border border-amber-500/10 rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-amber-500/40 transition-all resize-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Inyección Manual de Memorias */}
                    <div className="bg-[#0b0b0f] border border-white/5 rounded-3xl p-6">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
                            <div className="flex items-center gap-2.5">
                                <Database className="w-4 h-4" style={{ color: clientColor }} />
                                <h3 className="text-white font-black text-sm uppercase tracking-tight">Inyectar Memoria al Agente</h3>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[7px] font-black uppercase bg-purple-500/10 text-purple-400">
                                SQLite persistent
                            </span>
                        </div>

                        <form onSubmit={handleAddEntry} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                                    Hecho o Regla (KB / Contexto)
                                </label>
                                <textarea
                                    value={newEntryContent}
                                    onChange={(e) => setNewEntryContent(e.target.value)}
                                    placeholder="Ingresa especificaciones del producto, reglas de negocio o manuales. Los agentes leerán esto para redactar copys o diseñar imágenes.
Ej: 'El sorteo de Fairdraw cuesta 5 USD y el bot dibuja ganadores automáticamente en posts de Instagram.'"
                                    rows={3}
                                    required
                                    className="w-full bg-zinc-950/60 border border-white/5 rounded-xl px-4 py-3 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-purple-500/40 focus:ring-1 focus:ring-purple-500/20 transition-all resize-none"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Categoría / Tag</label>
                                    <select
                                        value={newEntryTag}
                                        onChange={(e) => setNewEntryTag(e.target.value)}
                                        className="w-full bg-zinc-950 border border-white/5 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-purple-500/40 transition-all"
                                    >
                                        <option value="regla">Regla de Negocio / Restricción</option>
                                        <option value="kb">Base de Conocimiento (Producto/FAQ)</option>
                                        <option value="audiencia">Audiencia e Intereses</option>
                                        <option value="asset">Especificación de Asset / Enlace</option>
                                        <option value="manual">Manual de Marca</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                                        Importancia de Retención: {newEntryImportance.toFixed(1)}
                                    </label>
                                    <input
                                        type="range"
                                        min="0.1"
                                        max="1.0"
                                        step="0.1"
                                        value={newEntryImportance}
                                        onChange={(e) => setNewEntryImportance(parseFloat(e.target.value))}
                                        className="w-full accent-purple-500 bg-zinc-950 h-2 rounded-lg cursor-pointer mt-3"
                                    />
                                    <div className="flex justify-between text-[8px] text-zinc-600 font-bold uppercase">
                                        <span>Efímero (0.1)</span>
                                        <span>Crítico (1.0)</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end pt-2">
                                <button
                                    type="submit"
                                    disabled={savingEntry || !newEntryContent.trim()}
                                    className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all border border-white/5 flex items-center gap-2"
                                >
                                    {savingEntry ? (
                                        <RefreshCw size={12} className="animate-spin" />
                                    ) : (
                                        <Plus size={12} />
                                    )}
                                    Inyectar en Memoria
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Insights de Performance e Inteligencia */}
                    <div className="bg-[#0b0b0f] border border-white/5 rounded-3xl p-6">
                        <div className="flex items-center gap-2.5 border-b border-white/5 pb-3 mb-4">
                            <Sparkles className="w-4 h-4 text-amber-400" />
                            <h3 className="text-white font-black text-sm uppercase tracking-tight">AI Insights (Aprendizaje Continuo)</h3>
                        </div>

                        {insights.length === 0 ? (
                            <div className="py-8 text-center text-zinc-600 text-xs">
                                No hay insights autogenerados por el momento. Los insights se crean dinámicamente cuando finaliza el pipeline del Autopilot o el PerformanceGuard detecta patrones.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {insights.map((insight, idx) => (
                                    <div key={idx} className="p-3 bg-amber-500/[0.02] border border-amber-500/10 rounded-xl space-y-1">
                                        <div className="flex items-center justify-between">
                                            <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-400">
                                                {insight.category || "General"}
                                            </span>
                                            <span className="text-[8px] text-zinc-600 font-bold">
                                                {insight.added_at ? new Date(insight.added_at).toLocaleString() : ""}
                                            </span>
                                        </div>
                                        <p className="text-zinc-300 text-xs">{insight.text}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Column - KPI config & Recent Memory Logs */}
                <div className="space-y-6">
                    {/* KPI Targets Card */}
                    <div className="bg-[#0b0b0f] border border-white/5 rounded-3xl p-6 space-y-4">
                        <div className="flex items-center gap-2.5 border-b border-white/5 pb-3">
                            <Layers className="w-4 h-4 text-emerald-400" />
                            <h3 className="text-white font-black text-sm uppercase tracking-tight">Objetivos KPI Estratégicos</h3>
                        </div>

                        <div className="space-y-3">
                            <div className="space-y-1.5">
                                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">ROAS Objetivo (Mínimo)</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        step="0.1"
                                        value={targetRoas}
                                        onChange={(e) => setTargetRoas(e.target.value)}
                                        className="w-full bg-zinc-950/60 border border-white/5 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-purple-500/40 transition-all"
                                    />
                                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-600 text-xs font-bold">x</span>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">CPA Objetivo Máximo (USD)</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={targetCpa}
                                        onChange={(e) => setTargetCpa(e.target.value)}
                                        className="w-full bg-zinc-950/60 border border-white/5 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-purple-500/40 transition-all"
                                    />
                                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-600 text-xs font-bold">$</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Memory Entries Console */}
                    <div className="bg-[#0b0b0f] border border-white/5 rounded-3xl p-6 flex flex-col h-[520px]">
                        <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4 flex-shrink-0">
                            <div className="flex items-center gap-2.5">
                                <Tag className="w-4 h-4 text-purple-400" />
                                <h3 className="text-white font-black text-sm uppercase tracking-tight">Consola de Memorias</h3>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase bg-zinc-900 text-zinc-500">
                                {entries.length} registros
                            </span>
                        </div>

                        {/* Logs container */}
                        <div className="flex-grow overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                            {entries.length === 0 ? (
                                <div className="h-full flex items-center justify-center text-center text-zinc-700 text-xs py-8">
                                    No hay registros de memoria almacenados en SQLite.
                                </div>
                            ) : (
                                entries.map((entry) => (
                                    <div key={entry.id} className="p-3 bg-zinc-950 border border-white/5 rounded-2xl space-y-2 relative group hover:border-white/10 transition-all">
                                        <div className="flex items-center justify-between">
                                            <div className="flex gap-1.5">
                                                {entry.tags.map((t, idx) => (
                                                    <span key={idx} className="px-1.5 py-0.5 rounded text-[6px] font-black uppercase bg-purple-500/10 text-purple-400">
                                                        {t}
                                                    </span>
                                                ))}
                                                <span className="px-1.5 py-0.5 rounded text-[6px] font-bold bg-zinc-900 text-zinc-500">
                                                    imp: {entry.importance}
                                                </span>
                                            </div>
                                            <span className="text-[7px] text-zinc-600 font-bold">
                                                {entry.created_at ? new Date(entry.created_at).toLocaleTimeString() : ""}
                                            </span>
                                        </div>
                                        <p className="text-zinc-400 text-[10px] leading-relaxed break-words">{entry.content}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
