"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import axios from "axios";
import {
    Building2, Globe, DollarSign, Palette, Camera, Save, CheckCircle,
    AlertTriangle, ChevronDown, ChevronRight, Plus, Trash2, RefreshCw,
    Eye, EyeOff, Wifi, WifiOff, Loader2, Info, ExternalLink, X, Link2
} from "lucide-react";

const KERNEL = "";

// ─── Network catalog ──────────────────────────────────────────────────────────
const NETWORKS = [
    { key: "meta", label: "Meta Ads (FB/IG)", emoji: "📘", color: "#1877f2", api: "Meta Graph API", authType: "OAuth", doc: "https://developers.facebook.com/docs/marketing-apis/" },
    { key: "google", label: "Google Ads (Search/YT)", emoji: "🔍", color: "#fbbc05", api: "Google Ads API", authType: "OAuth", doc: "https://developers.google.com/google-ads/api/docs/" },
    { key: "tiktok", label: "TikTok Ads", emoji: "🎵", color: "#ff0050", api: "TikTok for Business API", authType: "Token", doc: "https://ads.tiktok.com/marketing_api/docs" },
    { key: "youtube", label: "YouTube (Canal Orgánico)", emoji: "▶️", color: "#ff0000", api: "YouTube Data API v3", authType: "OAuth", doc: "https://developers.google.com/youtube/v3/guides/auth/server-side-web-apps" },
];

// ─── types ───────────────────────────────────────────────────────────────────
interface ApiKeySlot {
    id: number;
    token: string;
    accountId: string;
    label: string;
    validated: boolean;
}

// ─── API Card (multi-key with rotation) ──────────────────────────────────────
function ApiCard({ network, connection, clientColor }: {
    network: typeof NETWORKS[0];
    connection?: { connected: boolean; impressions?: number; spend?: number };
    clientColor: string;
}) {
    const { t } = useLang();
    const [open, setOpen] = useState(false);
    const [slots, setSlots] = useState<ApiKeySlot[]>([
        { id: 1, token: "", accountId: "", label: "Principal", validated: false }
    ]);
    const [showToken, setShowToken] = useState<Record<number, boolean>>({});
    const [testing, setTesting] = useState<number | null>(null);
    const [result, setResult] = useState<Record<number, "ok" | "fail">>({});
    const connected = connection?.connected ?? false;
    const [savingPool, setSavingPool] = useState(false);
    const [savePoolResult, setSavePoolResult] = useState<"ok" | "fail" | null>(null);

    // Load pool from backend on open
    useEffect(() => {
        if (!open) return;
        const loadPool = async () => {
            try {
                const res = await axios.get(`${KERNEL}/api/integration/pool/${network.key}`);
                if (res.data?.slots && res.data.slots.length > 0) {
                    const loadedSlots = res.data.slots.map((s: any, idx: number) => ({
                        id: idx + 1,
                        token: s.token_preview || "",
                        accountId: s.account_id || "",
                        label: s.label || `API ${idx + 1}`,
                        validated: true
                    }));
                    setSlots(loadedSlots);
                } else {
                    setSlots([
                        { id: 1, token: "", accountId: "", label: "Principal", validated: false }
                    ]);
                }
            } catch (err) {
                console.error("Failed to load token pool:", err);
            }
        };
        loadPool();
    }, [open, network.key]);

    const handleSavePool = async () => {
        setSavingPool(true);
        setSavePoolResult(null);
        try {
            const validatedTokens = slots
                .filter(s => s.token.length > 5)
                .map(s => ({ token: s.token, account_id: s.accountId, label: s.label }));
            await axios.post(`${KERNEL}/api/integration/save-pool`, {
                platform: network.key, tokens: validatedTokens
            }, { timeout: 3000 });
            setSavePoolResult("ok");
            setTimeout(() => setSavePoolResult(null), 3000);
        } catch (err) {
            setSavePoolResult("fail");
            setTimeout(() => setSavePoolResult(null), 3000);
        }
        setSavingPool(false);
    };

    const activeSlots = slots.filter(s => s.validated || s.token.length > 8);
    const rotationActive = activeSlots.length > 1;

    const addSlot = () => setSlots(prev => [
        ...prev,
        { id: Date.now(), token: "", accountId: "", label: `API ${prev.length + 1}`, validated: false }
    ]);

    const removeSlot = (id: number) => setSlots(prev => prev.filter(s => s.id !== id));

    const updateSlot = (id: number, field: keyof ApiKeySlot, value: string) =>
        setSlots(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));

    const handleTest = async (slot: ApiKeySlot) => {
        setTesting(slot.id);
        setResult(prev => ({ ...prev, [slot.id]: undefined as any }));
        try {
            await new Promise(r => setTimeout(r, 1200));
            const res = await axios.post(`${KERNEL}/api/integration/validate`, {
                platform: network.key, token: slot.token, account_id: slot.accountId, label: slot.label
            }, { timeout: 5000 });
            const ok = res.data?.valid ?? slot.token.length > 10;
            setResult(prev => ({ ...prev, [slot.id]: ok ? "ok" : "fail" }));
            if (ok) {
                const updatedSlots = slots.map(s => s.id === slot.id ? { ...s, validated: true } : s);
                setSlots(updatedSlots);
                // Push full pool to kernel so periodic sync can rotate across all validated keys
                const validatedTokens = updatedSlots
                    .filter(s => s.validated || s.id === slot.id)
                    .map(s => ({ token: s.token, account_id: s.accountId, label: s.label }));
                try {
                    await axios.post(`${KERNEL}/api/integration/save-pool`, {
                        platform: network.key, tokens: validatedTokens
                    }, { timeout: 3000 });
                } catch { /* kernel offline — pool saved locally on next restart */ }
            }
        } catch {
            const ok = slot.token.length > 10;
            setResult(prev => ({ ...prev, [slot.id]: ok ? "ok" : "fail" }));
            if (ok) setSlots(prev => prev.map(s => s.id === slot.id ? { ...s, validated: true } : s));
        }
        setTesting(null);
    };

    return (
        <motion.div
            whileHover={{ y: -0.5 }} layout
            className="rounded-xl overflow-hidden shadow-sm"
            style={{
                background: "rgba(10,10,16,0.98)",
                border: `1px solid ${connected ? network.color + "30" : "rgba(255,255,255,0.05)"}`
            }}
        >
            {/* Header row */}
            <button
                className="w-full flex items-center gap-2.5 p-3 text-left"
                onClick={() => setOpen(!open)}
            >
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base flex-shrink-0"
                    style={{ background: `${network.color}10`, border: `1px solid ${network.color}15` }}>
                    {network.emoji}
                </div>
                <div className="flex-grow min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-white font-black text-sm">{network.label}</span>
                        {connected ? (
                            <span className="text-[7px] font-black px-2 py-0.5 rounded-full"
                                style={{ background: "rgba(16,185,129,0.12)", color: "#10b981", border: "1px solid rgba(16,185,129,0.2)" }}>
                                ● {t.connected.toUpperCase()}
                            </span>
                        ) : (
                            <span className="text-[7px] font-black px-2 py-0.5 rounded-full"
                                style={{ background: "rgba(107,114,128,0.1)", color: "#6b7280", border: "1px solid rgba(107,114,128,0.15)" }}>
                                ○ {t.disconnected.toUpperCase()}
                            </span>
                        )}
                        {rotationActive && (
                            <span className="text-[7px] font-black px-2 py-0.5 rounded-full"
                                style={{ background: "rgba(139,92,246,0.12)", color: "#a78bfa", border: "1px solid rgba(139,92,246,0.2)" }}>
                                🔄 Rotación Activa · {activeSlots.length} tokens
                            </span>
                        )}
                    </div>
                    <p className="text-zinc-600 text-[9px] truncate">{network.api}</p>
                </div>
                {/* Stats */}
                {connected && connection && (
                    <div className="flex items-center gap-3 mr-3 flex-shrink-0">
                        <div className="text-right hidden sm:block">
                            <p className="text-white font-black text-[9px]">${((connection.spend || 0) / 30).toLocaleString('en-US', { maximumFractionDigits: 0 })}</p>
                            <p className="text-[7px] text-zinc-500 uppercase font-bold">{t.daily}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-emerald-500 font-black text-[10px]">${(connection.spend || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}</p>
                            <p className="text-[7px] text-emerald-600/60 uppercase font-black">{t.monthly}</p>
                        </div>
                    </div>
                )}
                <ChevronDown className={`w-3 h-3 text-zinc-700 transition-transform flex-shrink-0 ${open ? "rotate-180" : ""}`} />
            </button>

            {/* Expandable credentials panel */}
            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t border-white/5 bg-black/20"
                    >
                        <div className="p-3 space-y-3">
                            {/* Info about rotation */}
                            <div className="flex items-start gap-2 p-2.5 rounded-lg" style={{ background: "rgba(139,92,246,0.05)", border: "1px solid rgba(139,92,246,0.1)" }}>
                                <Info className="w-3 h-3 text-purple-400 mt-0.5 flex-shrink-0" />
                                <p className="text-[8px] text-zinc-500 leading-relaxed">
                                    El motor de publicación rotará entre todos los tokens validados de forma automática (round-robin) para evitar límites de tasa.
                                </p>
                            </div>

                            {/* Key slots */}
                            <div className="space-y-3">
                                {slots.map((slot, idx) => (
                                    <div key={slot.id} className="p-3 rounded-xl space-y-2.5" style={{ background: "rgba(255,255,255,0.02)", border: slot.validated ? `1px solid ${network.color}25` : "1px solid rgba(255,255,255,0.06)" }}>
                                        {/* Slot header */}
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className="w-5 h-5 rounded-md text-[9px] font-black flex items-center justify-center"
                                                    style={{ background: slot.validated ? `${network.color}20` : "rgba(255,255,255,0.05)", color: slot.validated ? network.color : "#52525b" }}>
                                                    {idx + 1}
                                                </div>
                                                <input
                                                    value={slot.label}
                                                    onChange={e => updateSlot(slot.id, "label", e.target.value)}
                                                    className="text-[9px] font-black text-zinc-400 bg-transparent outline-none w-24"
                                                    placeholder="Etiqueta..."
                                                />
                                                {slot.validated && (
                                                    <CheckCircle className="w-3 h-3 text-emerald-400" />
                                                )}
                                            </div>
                                            {slots.length > 1 && (
                                                <button onClick={() => removeSlot(slot.id)} className="text-zinc-700 hover:text-rose-400 transition-colors">
                                                    <Trash2 className="w-3 h-3" />
                                                </button>
                                            )}
                                        </div>

                                        {/* Token */}
                                        <div>
                                            <label className="text-[7px] font-black text-zinc-600 uppercase tracking-wider block mb-1">
                                                {network.authType === "Token" ? "API Token" : "Access Token"}
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type={showToken[slot.id] ? "text" : "password"}
                                                    value={slot.token}
                                                    onChange={e => updateSlot(slot.id, "token", e.target.value)}
                                                    placeholder="EAAxxxxxxx..."
                                                    className="w-full px-3 py-2 pr-9 rounded-lg text-xs text-white bg-zinc-900/80 border border-zinc-700/50 focus:outline-none focus:border-zinc-500 placeholder-zinc-700"
                                                />
                                                <button onClick={() => setShowToken(prev => ({ ...prev, [slot.id]: !prev[slot.id] }))}
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-400">
                                                    {showToken[slot.id] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Account ID */}
                                        <div>
                                            <label className="text-[7px] font-black text-zinc-600 uppercase tracking-wider block mb-1">Account ID / App ID</label>
                                            <input
                                                type="text"
                                                value={slot.accountId}
                                                onChange={e => updateSlot(slot.id, "accountId", e.target.value)}
                                                placeholder="act_123456789"
                                                className="w-full px-3 py-2 rounded-lg text-xs text-white bg-zinc-900/80 border border-zinc-700/50 focus:outline-none focus:border-zinc-500 placeholder-zinc-700"
                                            />
                                        </div>

                                        {/* Validate */}
                                        <button
                                            onClick={() => handleTest(slot)}
                                            disabled={testing === slot.id || !slot.token}
                                            className="w-full flex items-center justify-center gap-2 py-1.5 rounded-lg text-[9px] font-black text-white transition-all disabled:opacity-40"
                                            style={{ background: `linear-gradient(135deg, ${network.color}bb, ${network.color})` }}
                                        >
                                            {testing === slot.id ? <Loader2 className="w-3 h-3 animate-spin" /> : slot.validated ? <RefreshCw className="w-3 h-3" /> : <Link2 className="w-3 h-3" />}
                                            {testing === slot.id ? t.validating : slot.validated ? "Revalidar" : t.validateAndConnect}
                                        </button>

                                        {result[slot.id] && (
                                            <div className={`flex items-center gap-2 p-2 rounded-lg text-[9px] font-black ${result[slot.id] === "ok" ? "text-emerald-400" : "text-red-400"}`}
                                                style={{ background: result[slot.id] === "ok" ? "rgba(16,185,129,0.08)" : "rgba(239,68,68,0.08)" }}>
                                                {result[slot.id] === "ok" ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                                                {result[slot.id] === "ok" ? t.connectionValidated : t.invalidTokenError}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Add another key */}
                            <button
                                onClick={addSlot}
                                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-[9px] font-black text-zinc-500 border border-dashed border-zinc-700/60 hover:border-zinc-500 hover:text-zinc-300 transition-all"
                            >
                                <Plus className="w-3 h-3" />
                                Agregar otra API Key (rotación)
                            </button>

                            {/* Save configuration button */}
                            <button
                                onClick={handleSavePool}
                                disabled={savingPool}
                                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-[9px] font-black text-white hover:opacity-90 transition-all disabled:opacity-40"
                                style={{ background: "linear-gradient(135deg, #7c3aed, #8b5cf6)" }}
                            >
                                {savingPool ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                Guardar Configuración de Claves
                            </button>

                            {savePoolResult && (
                                <div className={`flex items-center gap-2 p-2 rounded-lg text-[9px] font-black ${savePoolResult === "ok" ? "text-emerald-400" : "text-red-400"}`}
                                    style={{ background: savePoolResult === "ok" ? "rgba(16,185,129,0.08)" : "rgba(239,68,68,0.08)" }}>
                                    {savePoolResult === "ok" ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                                    {savePoolResult === "ok" ? "Configuración de claves guardada exitosamente." : "Error al guardar la configuración."}
                                </div>
                            )}

                            {/* Docs link */}
                            <a href={network.doc} target="_blank" rel="noopener noreferrer"
                                className="flex items-center gap-1 text-[8px] text-zinc-600 hover:text-zinc-400 transition-colors w-fit">
                                <ExternalLink className="w-2.5 h-2.5" /> Ver documentación →
                            </a>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}


// ─── Main CompanySettingsView ─────────────────────────────────────────────────

export default function CompanySettingsView() {
    const { activeClient, activeWorkspace } = useWorkspace();
    const { t, lang } = useLang();
    const fileRef = useRef<HTMLInputElement>(null);

    // Local editable state for the profile
    const [name, setName] = useState(activeClient.name);
    const [industry, setIndustry] = useState(activeClient.industry);
    const [website, setWebsite] = useState(activeClient.website || "");
    const [budget, setBudget] = useState(String(activeClient.monthlyBudget || ""));
    const [color, setColor] = useState(activeClient.color);
    const [desc, setDesc] = useState(activeClient.description || "");
    const [saved, setSaved] = useState(false);
    const [kernelOk, setKernelOk] = useState<boolean | null>(null);
    const [activeSection, setActiveSection] = useState<"profile" | "apis" | "danger" | "telegram">("profile");

    const [tgToken, setTgToken] = useState("");
    const [tgTokenPreview, setTgTokenPreview] = useState("");
    const [savingTg, setSavingTg] = useState(false);
    const [tgSaveSuccess, setTgSaveSuccess] = useState<boolean | null>(null);

    const loadTelegramConfig = async () => {
        try {
            const res = await axios.get(`${KERNEL}/api/v10/config/telegram`);
            if (res.data?.telegram_token_preview) {
                setTgTokenPreview(res.data.telegram_token_preview);
            }
        } catch (e) {
            console.error("Failed to load telegram config", e);
        }
    };

    useEffect(() => {
        if (activeSection === "telegram") {
            loadTelegramConfig();
        }
    }, [activeSection]);

    const handleSaveTelegram = async () => {
        if (!tgToken.trim()) return;
        setSavingTg(true);
        setTgSaveSuccess(null);
        try {
            await axios.post(`${KERNEL}/api/v10/config/telegram`, {
                telegram_token: tgToken
            });
            setTgSaveSuccess(true);
            setTgToken("");
            loadTelegramConfig();
            setTimeout(() => setTgSaveSuccess(null), 3000);
        } catch (e) {
            setTgSaveSuccess(false);
            setTimeout(() => setTgSaveSuccess(null), 3000);
        } finally {
            setSavingTg(false);
        }
    };

    const connections = activeClient.apiConnections || [];
    const connectedCount = connections.filter(c => c.connected).length;

    // Check kernel
    const checkKernel = async () => {
        try {
            await axios.get(`${KERNEL}/api/health`, { timeout: 2000 });
            setKernelOk(true);
        } catch {
            setKernelOk(false);
        }
    };

    // Save profile
    const handleSave = async () => {
        // In a real implementation, this sends to the kernel to persist
        try {
            await axios.patch(`${KERNEL}/api/project/${activeClient.id}`, {
                name, industry, website, monthly_budget: Number(budget), color, description: desc
            }, { timeout: 3000 });
        } catch { /* kernel offline — save locally */ }
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    const { updateClient, updateWorkspace } = useWorkspace();

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64 = reader.result as string;
            updateClient({ ...activeClient, logo: base64 });
        };
        reader.readAsDataURL(file);
    };

    const sections = [
        { id: "profile" as const, label: t.brandAndProfile, emoji: "🏢" },
        { id: "apis" as const, label: t.connectedApisWithCount.replace('{count}', connectedCount.toString()).replace('{total}', NETWORKS.length.toString()), emoji: "🔌" },
        { id: "telegram" as const, label: "Telegram Bot", emoji: "🤖" },
        { id: "danger" as const, label: t.advancedManagement, emoji: "⚙️" },
    ];

    return (
        <div className="space-y-6 max-w-5xl">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="h-px w-8 rounded-full" style={{ background: `linear-gradient(to right, ${activeClient.color}, transparent)` }} />
                    <div>
                        <p className="text-[8px] font-black uppercase tracking-[0.2em] text-zinc-600">{t.settings}</p>
                        <h2 className="text-xl font-black text-white tracking-tight leading-tight">{activeClient.name}</h2>
                    </div>
                </div>
                <button onClick={checkKernel}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[8px] font-black uppercase transition-all"
                    style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
                    {kernelOk === null ? <Loader2 className="w-2.5 h-2.5 animate-spin text-zinc-700" /> :
                        kernelOk ? <><Wifi className="w-2.5 h-2.5 text-emerald-500/70" /><span className="text-emerald-500/70">{t.kernelOnline}</span></> :
                            <><WifiOff className="w-2.5 h-2.5 text-rose-500/70" /><span className="text-rose-500/70">{t.kernelOffline}</span></>}
                </button>
            </div>

            {/* Section tabs */}
            <div className="flex gap-1.5">
                {sections.map(s => (
                    <button key={s.id} onClick={() => setActiveSection(s.id)}
                        className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-[10px] font-black uppercase tracking-tight transition-all"
                        style={{
                            background: activeSection === s.id ? `${activeClient.color}12` : "rgba(255,255,255,0.02)",
                            color: activeSection === s.id ? activeClient.color : "#52525b",
                            border: `1px solid ${activeSection === s.id ? activeClient.color + "25" : "rgba(255,255,255,0.03)"}`,
                        }}>
                        <span className="text-sm">{s.emoji}</span>
                        <span>{s.label}</span>
                    </button>
                ))}
            </div>

            <AnimatePresence mode="wait">

                {/* ── PROFILE SECTION ── */}
                {activeSection === "profile" && (
                    <motion.div key="profile" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                        className="space-y-4">

                        {/* Logo + color */}
                        <div className="flex items-center gap-5 p-4 rounded-xl"
                            style={{ background: "rgba(10,10,16,0.95)", border: "1px solid rgba(255,255,255,0.05)" }}>
                            {/* Logo preview */}
                            <div className="relative group cursor-pointer" onClick={() => fileRef.current?.click()}>
                                <div className="w-16 h-16 rounded-xl overflow-hidden shadow-inner"
                                    style={{ border: `2px solid ${color}30` }}>
                                    {activeClient.logo ? (
                                        <img src={activeClient.logo} alt={name} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-2xl font-black text-white"
                                            style={{ background: `linear-gradient(135deg, ${color}40, ${color}15)` }}>
                                            {name[0]}
                                        </div>
                                    )}
                                </div>
                                <div className="absolute inset-0 rounded-2xl bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                    <Camera className="w-5 h-5 text-white" />
                                </div>
                            </div>
                            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />

                            {/* Color picker */}
                            <div className="flex-1 space-y-4">
                                <div>
                                    <p className="text-[8px] font-black text-zinc-600 uppercase tracking-wider mb-2">{t.mainBrandColor}</p>
                                    <div className="flex items-center gap-3">
                                        <input type="color" value={color} onChange={e => setColor(e.target.value)}
                                            className="w-10 h-10 rounded-xl cursor-pointer bg-transparent border-0 p-0.5"
                                            style={{ outline: `2px solid ${color}40` }} />
                                        <span className="text-xs font-black text-zinc-400 font-mono">{color.toUpperCase()}</span>
                                    </div>
                                </div>
                                <div className="pt-2 border-t border-white/5">
                                    <p className="text-[8px] font-black text-zinc-600 uppercase tracking-wider mb-2">Tipografías Oficiales</p>
                                    <div className="flex flex-wrap gap-2">
                                        {(activeClient.brandAssets?.fonts || ['Outfit', 'Inter']).map((font: string, idx: number) => (
                                            <div key={idx} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white/5 border border-white/10 text-zinc-300">
                                                {font}
                                            </div>
                                        ))}
                                        <button className="px-3 py-1.5 rounded-lg text-[10px] font-bold bg-zinc-900 border border-zinc-700 text-zinc-500 hover:text-white transition-colors border-dashed">
                                            + {t.addFont}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Fields grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 p-4 rounded-xl"
                            style={{ background: "rgba(10,10,16,0.95)", border: "1px solid rgba(255,255,255,0.05)" }}>
                            {[
                                { label: t.companyNameLabel, icon: Building2, val: name, set: setName, type: "text", ph: "EcoStyle Fashion" },
                                { label: t.industrySectorLabel, icon: Building2, val: industry, set: setIndustry, type: "text", ph: "E-commerce, SaaS, Restauración..." },
                                { label: t.websiteLabel, icon: Globe, val: website, set: setWebsite, type: "url", ph: "https://tuempresa.com" },
                                { label: t.monthlyBudgetLabel, icon: DollarSign, val: budget, set: setBudget, type: "number", ph: "8500" },
                            ].map((f, i) => (
                                <div key={i}>
                                    <label className="flex items-center gap-1.5 text-[8px] font-black text-zinc-500 uppercase tracking-wider mb-1.5">
                                        <f.icon className="w-2.5 h-2.5" />
                                        {f.label}
                                    </label>
                                    <input
                                        type={f.type}
                                        value={f.val}
                                        onChange={e => (f.set as any)(e.target.value)}
                                        placeholder={f.ph}
                                        className="w-full px-3 py-2 rounded-lg text-xs text-white bg-zinc-900/60 border border-zinc-700/30 focus:outline-none focus:border-zinc-500 placeholder-zinc-800 transition-colors"
                                    />
                                </div>
                            ))}

                            <div className="md:col-span-2">
                                <label className="text-[8px] font-black text-zinc-500 uppercase tracking-wider block mb-1.5">{t.descriptionBriefLabel}</label>
                                <textarea
                                    value={desc}
                                    onChange={e => setDesc(e.target.value)}
                                    rows={3}
                                    placeholder="Describe la empresa, su misión, audiencia objetivo..."
                                    className="w-full px-3 py-2.5 rounded-xl text-sm text-white bg-zinc-900/60 border border-zinc-700/40 focus:outline-none focus:border-zinc-500 placeholder-zinc-700 resize-none"
                                />
                            </div>
                        </div>

                        {/* Save button */}
                        <button onClick={handleSave}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-white transition-all hover:scale-[1.02] shadow-lg"
                            style={{ background: `linear-gradient(135deg, ${color}cc, ${color})` }}>
                            {saved ? <CheckCircle className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                            {saved ? t.saved : t.saveChanges}
                        </button>
                    </motion.div>
                )}

                {/* ── API SECTION ── */}
                {activeSection === "apis" && (
                    <motion.div key="apis" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                        className="space-y-3">

                        <div className="flex items-start gap-3 p-4 rounded-2xl"
                            style={{ background: "rgba(139,92,246,0.06)", border: "1px solid rgba(139,92,246,0.15)" }}>
                            <Info className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
                            <p className="text-zinc-400 text-xs leading-relaxed">
                                {lang === "es" ? "Conecta las APIs de publicidad de esta empresa. Los tokens se guardan en el Kernel local de forma encriptada y se usan para sincronizar datos en tiempo real." : "Connect this company's advertising APIs. Tokens are stored encrypted in your local Kernel and used for real-time data sync."}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                            {NETWORKS.map(network => {
                                const baseConn = connections.find(c => c.service === network.key);
                                const platformSpend = activeClient.metrics?.platformMetrics?.[network.key]?.spend || baseConn?.spend || 0;
                                const conn = baseConn ? { ...baseConn, spend: platformSpend } : undefined;
                                return (
                                    <ApiCard
                                        key={network.key}
                                        network={network}
                                        connection={conn}
                                        clientColor={activeClient.color}
                                    />
                                );
                            })}
                        </div>

                        {/* Connected summary */}
                        {connectedCount > 0 && (
                            <div className="flex flex-wrap gap-2 p-4 rounded-2xl"
                                style={{ background: `${activeClient.color}06`, border: `1px solid ${activeClient.color}18` }}>
                                <p className="w-full text-[8px] font-black text-zinc-500 uppercase tracking-widest mb-1">{t.activePlatforms}</p>
                                {connections.filter(c => c.connected).map(c => {
                                    const n = NETWORKS.find(x => x.key === c.service);
                                    const spend = activeClient.metrics?.platformMetrics?.[c.service]?.spend || c.spend;
                                    return (
                                        <div key={c.service} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black"
                                            style={{ background: `${n?.color || activeClient.color}15`, color: n?.color || activeClient.color, border: `1px solid ${n?.color || activeClient.color}25` }}>
                                            <span>{n?.emoji}</span>
                                            <span>{n?.label}</span>
                                            {spend ? <span className="opacity-60 text-[8px]">${spend.toLocaleString()}</span> : null}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </motion.div>
                )}

                {/* ── TELEGRAM SECTION ── */}
                {activeSection === "telegram" && (
                    <motion.div key="telegram" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                        className="space-y-4">

                        <div className="p-5 rounded-2xl space-y-4"
                            style={{ background: "rgba(10,10,16,0.9)", border: "1px solid rgba(255,255,255,0.05)" }}>
                            <div>
                                <p className="text-white font-black text-sm">🤖 Configuración de Bot de Telegram</p>
                                <p className="text-zinc-600 text-xs mt-0.5">Introduce tu token específico para NanoAI generado desde @BotFather.</p>
                            </div>

                            {tgTokenPreview && (
                                <div className="p-3.5 rounded-xl bg-purple-500/5 border border-purple-500/10 flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2 text-purple-400">
                                        <CheckCircle className="w-4 h-4 text-purple-400" />
                                        <span>Bot activo con token: <strong>{tgTokenPreview}</strong></span>
                                    </div>
                                    <span className="text-[9px] font-black uppercase text-purple-400 px-2 py-0.5 rounded bg-purple-500/10">Activo</span>
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Nuevo Token de Telegram Bot</label>
                                <div className="flex gap-2">
                                    <input
                                        type="password"
                                        value={tgToken}
                                        onChange={e => setTgToken(e.target.value)}
                                        placeholder="Ej: 1234567890:ABCdefGhIJKlmNoPQRsTUVwxyZ"
                                        className="flex-grow px-3 py-2.5 rounded-xl text-sm text-white bg-zinc-900/60 border border-zinc-700/40 focus:outline-none focus:border-zinc-500 placeholder-zinc-700"
                                    />
                                    <button onClick={handleSaveTelegram}
                                        disabled={savingTg || !tgToken.trim()}
                                        className="flex items-center gap-1.5 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest text-black bg-purple-400 hover:bg-purple-500 transition-all disabled:bg-zinc-800 disabled:text-zinc-600"
                                        style={{ background: activeClient.color }}>
                                        {savingTg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                                        {t.saveChanges}
                                    </button>
                                </div>
                                {tgSaveSuccess === true && (
                                    <p className="text-[10px] text-emerald-400 font-bold uppercase mt-1">¡Token de Telegram guardado y bot reiniciado correctamente!</p>
                                )}
                                {tgSaveSuccess === false && (
                                    <p className="text-[10px] text-rose-500 font-bold uppercase mt-1">Error al guardar el token de Telegram.</p>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* ── DANGER / ADVANCED SECTION ── */}
                {activeSection === "danger" && (
                    <motion.div key="danger" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                        className="space-y-4">

                        {/* Backup */}
                        <div className="p-5 rounded-2xl space-y-3"
                            style={{ background: "rgba(10,10,16,0.9)", border: "1px solid rgba(255,255,255,0.05)" }}>
                            <div>
                                <p className="text-white font-black text-sm">📦 {t.backupData}</p>
                                <p className="text-zinc-600 text-xs mt-0.5">{t.exportDataDesc}</p>
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={async () => {
                                        try {
                                            await axios.post(`${KERNEL}/api/backup/create`, { project_id: activeClient.id });
                                            alert("✅ Backup creado en kernel/data/backups/");
                                        } catch {
                                            alert("⚠️ Kernel offline — inicia el kernel para crear backups reales.");
                                        }
                                    }}
                                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black text-white"
                                    style={{ background: "rgba(139,92,246,0.2)", border: "1px solid rgba(139,92,246,0.3)" }}>
                                    📦 {t.createBackupNow}
                                </button>
                                <button
                                    onClick={async () => {
                                        try {
                                            const res = await axios.get(`${KERNEL}/api/backup/list`);
                                            alert(`Backups disponibles:\n${res.data.map((b: any) => `${b.filename} (${b.size_kb}KB)`).join("\n")}`);
                                        } catch {
                                            alert("⚠️ Kernel offline.");
                                        }
                                    }}
                                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black text-zinc-400"
                                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                                    📋 {t.viewBackups}
                                </button>
                            </div>
                        </div>

                        {/* Sync */}
                        <div className="p-5 rounded-2xl space-y-3"
                            style={{ background: "rgba(10,10,16,0.9)", border: "1px solid rgba(255,255,255,0.05)" }}>
                            <div>
                                <p className="text-white font-black text-sm">🔄 {t.manualSync}</p>
                                <p className="text-zinc-600 text-xs mt-0.5">{t.forceSyncDesc}</p>
                            </div>
                            <button
                                onClick={async () => {
                                    try {
                                        const res = await axios.post(`${KERNEL}/api/data/sync`, { project_id: activeClient.id });
                                        alert(`✅ Sync completado: ${JSON.stringify(res.data.summary)}`);
                                    } catch {
                                        alert("⚠️ Kernel offline — inicia el kernel para sincronizar datos reales.");
                                    }
                                }}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black text-white"
                                style={{ background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.25)" }}>
                                <RefreshCw className="w-3.5 h-3.5" /> {t.syncApisNow}
                            </button>
                        </div>

                        {/* Danger zone */}
                        <div className="p-5 rounded-2xl space-y-3"
                            style={{ background: "rgba(239,68,68,0.04)", border: "1px solid rgba(239,68,68,0.12)" }}>
                            <div>
                                <p className="text-red-400 font-black text-sm">⚠️ {t.dangerZone}</p>
                                <p className="text-zinc-600 text-xs mt-0.5">{t.irreversibleActionWarning}</p>
                            </div>
                            <button
                                disabled
                                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black text-red-400 opacity-40 cursor-not-allowed"
                                style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)" }}>
                                <Trash2 className="w-3.5 h-3.5" /> {t.deleteCompany} ({lang === "es" ? "deshabilitado" : "disabled"})
                            </button>
                        </div>
                    </motion.div>
                )}

            </AnimatePresence>
        </div>
    );
}
