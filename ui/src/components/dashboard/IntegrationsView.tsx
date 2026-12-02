"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import axios from "axios";
import {
    CheckCircle, XCircle, Loader2, RefreshCw, ExternalLink,
    Eye, EyeOff, ChevronDown, ChevronRight, BarChart3,
    TrendingUp, MousePointer, DollarSign, ShoppingCart,
    AlertTriangle, Info, Clock, Wifi, WifiOff, Plus
} from "lucide-react";

// Meta Ads account status codes
const META_ACCOUNT_STATUS: Record<number, { label: string; color: string }> = {
    1: { label: "Activa", color: "#10b981" },
    2: { label: "Deshabilitada", color: "#ef4444" },
    3: { label: "Sin confirmar", color: "#f59e0b" },
    7: { label: "En revisión", color: "#f59e0b" },
    9: { label: "Cerrada", color: "#6b7280" },
    100: { label: "Pendiente cierre", color: "#f59e0b" },
    101: { label: "Pendiente migración", color: "#8b5cf6" },
    201: { label: "Temporal deshabilitada", color: "#f59e0b" },
};

interface AdAccount {
    id: string;
    account_id: string;
    name: string;
    status?: number;
    currency?: string;
    timezone?: string;
    amount_spent?: number;
    business?: string;
}

interface SyncedData {
    platform: "meta" | "google";
    account_id: string;
    period: string;
    metrics: {
        spend: number;
        impressions: number;
        clicks: number;
        ctr: number;
        cpm: number;
        conversions: number;
        revenue: number;
        roas: number;
        cpa: number;
        reach?: number;
        frequency?: number;
    };
    campaigns: Array<{
        id: string;
        name: string;
        status: string;
        spend: number;
        impressions: number;
        clicks: number;
        ctr: number;
        conversions: number;
        revenue: number;
        roas: number;
    }>;
    synced_at: string;
}

const KERNEL = "";

// ─────────── META PANEL ───────────
function MetaIntegrationPanel({ clientId }: { clientId: number }) {
    const { t, lang } = useLang();
    const { activeClient, setActiveClient, activeWorkspace } = useWorkspace();
    const [token, setToken] = useState("");
    const [showToken, setShowToken] = useState(false);
    const [step, setStep] = useState<"input" | "accounts" | "syncing" | "synced" | "error">("input");
    const [userInfo, setUserInfo] = useState<any>(null);
    const [accounts, setAccounts] = useState<AdAccount[]>([]);
    const [selectedAccount, setSelectedAccount] = useState<AdAccount | null>(null);
    const [syncedData, setSyncedData] = useState<SyncedData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Check if already connected from workspace context
    const existingConn = activeClient.apiConnections.find(a => a.service === "meta");
    const isConnected = existingConn?.connected;

    const handleValidate = async () => {
        if (!token.trim()) return;
        setLoading(true);
        setError("");
        try {
            const res = await axios.post(`${KERNEL}/api/integrations/meta/validate`, { access_token: token });
            setUserInfo(res.data);
            // Fetch accounts
            const accRes = await axios.post(`${KERNEL}/api/integrations/meta/accounts`, { access_token: token });
            setAccounts(accRes.data.accounts || []);
            setStep("accounts");
        } catch (err: any) {
            setError(err.response?.data?.detail || "Token inválido o error de conexión");
            setStep("error");
        } finally {
            setLoading(false);
        }
    };

    const handleSync = async (account: AdAccount) => {
        setSelectedAccount(account);
        setStep("syncing");
        setLoading(true);
        try {
            const res = await axios.post(`${KERNEL}/api/integrations/meta/sync`, {
                access_token: token,
                account_id: account.id,
                days: 30,
            });
            setSyncedData(res.data);
            setStep("synced");

            // Update the active client's connection status and metrics in context
            const updatedClient = {
                ...activeClient,
                apiConnections: activeClient.apiConnections.map(a =>
                    a.service === "meta"
                        ? {
                            ...a,
                            connected: true,
                            accountName: account.name,
                            accountId: account.account_id,
                            lastSync: "ahora mismo",
                            currency: account.currency,
                            impressions: res.data.metrics.impressions,
                            spend: res.data.metrics.spend,
                        }
                        : a
                ),
                // Merge real API metrics into the client metrics
                metrics: {
                    ...activeClient.metrics,
                    roas: res.data.metrics.roas,
                    dailySpend: res.data.metrics.spend / 30,
                    cpa: res.data.metrics.cpa,
                    ctr: res.data.metrics.ctr,
                    cpm: res.data.metrics.cpm,
                    conversions: res.data.metrics.conversions,
                    revenue: res.data.metrics.revenue,
                    impressions: res.data.metrics.impressions,
                    clicks: res.data.metrics.clicks,
                    frequency: res.data.metrics.frequency || activeClient.metrics.frequency,
                },
            };
            setActiveClient(updatedClient);
        } catch (err: any) {
            setError(err.response?.data?.detail || "Error sincronizando datos");
            setStep("error");
        } finally {
            setLoading(false);
        }
    };

    const color = isConnected ? "#10b981" : "#1877f2";
    const statusText = isConnected
        ? `${existingConn?.accountName} · ${lang === "es" ? "Última sync" : "Last sync"}: ${existingConn?.lastSync}`
        : null;

    return (
        <div className="rounded-2xl border overflow-hidden" style={{ background: "rgba(10,10,16,0.9)", borderColor: isConnected ? "#10b98120" : "rgba(255,255,255,0.08)" }}>
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-white/5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl" style={{ background: "#1877f210" }}>📘</div>
                    <div>
                        <p className="text-white font-black text-sm">Meta Ads</p>
                        <p className="text-zinc-600 text-xs">Facebook · Instagram · Messenger</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {isConnected ? (
                        <>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="text-emerald-400 text-[9px] font-black uppercase tracking-wider">{t.connected}</span>
                        </>
                    ) : (
                        <>
                            <span className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
                            <span className="text-zinc-600 text-[9px] font-black uppercase tracking-wider">{t.disconnected}</span>
                        </>
                    )}
                </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
                <AnimatePresence mode="wait">
                    {/* STEP: token input */}
                    {(step === "input" || step === "error") && (
                        <motion.div key="input" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                            {isConnected && (
                                <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: "#10b98108", border: "1px solid #10b98120" }}>
                                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                                    <span className="text-emerald-400 text-[10px] font-bold">{statusText}</span>
                                </div>
                            )}

                            {/* How to get the token */}
                            <div className="p-3 rounded-xl" style={{ background: "rgba(24,119,242,0.06)", border: "1px solid rgba(24,119,242,0.15)" }}>
                                <div className="flex items-start gap-2">
                                    <Info className="w-3.5 h-3.5 text-blue-400 flex-shrink-0 mt-0.5" />
                                    <div className="text-[10px] text-zinc-400 space-y-1">
                                        <p className="font-black text-blue-400">{lang === "es" ? "¿Cómo obtener tu token?" : "How to get your token?"}</p>
                                        <p>1. Ve a <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noopener noreferrer" className="text-blue-400 underline">Meta Graph API Explorer <ExternalLink className="inline w-2.5 h-2.5" /></a></p>
                                        <p>2. {lang === "es" ? "Selecciona tu App → 'Generate Access Token'" : "Select your App → 'Generate Access Token'"}</p>
                                        <p>3. {lang === "es" ? "Permisos necesarios: ads_read, ads_management, business_management" : "Required permissions: ads_read, ads_management, business_management"}</p>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <button
                                    onClick={() => window.location.href = `/api/auth/meta/connect?company_id=${clientId}`}
                                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-black text-white hover:-translate-y-0.5 transition-transform"
                                    style={{ background: "#1877f2", boxShadow: "0 4px 20px -4px rgba(24,119,242,0.4)" }}
                                >
                                    <ExternalLink className="w-4 h-4" />
                                    {lang === "es" ? "Conectar con Meta Ads (OAuth v25.0)" : "Connect to Meta Ads"}
                                </button>
                                
                                <div className="flex items-center gap-3 my-4">
                                    <div className="h-px bg-white/10 flex-grow" />
                                    <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">{lang === "es" ? "O token manual" : "OR MANUAL TOKEN"}</span>
                                    <div className="h-px bg-white/10 flex-grow" />
                                </div>

                                <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1.5">{t.apiToken}</label>
                                <div className="flex gap-2">
                                    <div className="relative flex-grow">
                                        <input
                                            type={showToken ? "text" : "password"}
                                            value={token}
                                            onChange={e => setToken(e.target.value)}
                                            placeholder="EAABxxxxx..."
                                            onKeyDown={e => e.key === "Enter" && handleValidate()}
                                            className="w-full px-4 py-2.5 rounded-xl text-white text-sm font-mono focus:outline-none pr-10 transition-all placeholder:text-zinc-700"
                                            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}
                                        />
                                        <button onClick={() => setShowToken(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-white transition-colors">
                                            {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                        </button>
                                    </div>
                                    <button onClick={handleValidate} disabled={!token.trim() || loading}
                                        className="px-4 py-2.5 rounded-xl font-black text-sm text-white disabled:opacity-40 flex items-center gap-2"
                                        style={{ background: "#27272a border" }}>
                                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Validar"}
                                    </button>
                                </div>
                            </div>

                            {step === "error" && (
                                <div className="flex items-start gap-2 p-3 rounded-xl" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>
                                    <XCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5" />
                                    <p className="text-red-400 text-[10px]">{error}</p>
                                </div>
                            )}
                        </motion.div>
                    )}

                    {/* STEP: account selection */}
                    {step === "accounts" && (
                        <motion.div key="accounts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                            {userInfo && (
                                <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: "#10b98108", border: "1px solid #10b98120" }}>
                                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                                    <span className="text-emerald-400 text-[10px] font-bold">Token válido — {userInfo.user_name} ({userInfo.token_type})</span>
                                </div>
                            )}
                            <div>
                                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-2">
                                    {accounts.length} {lang === "es" ? "cuentas publicitarias encontradas" : "ad accounts found"} — {lang === "es" ? "Selecciona una:" : "Select one:"}
                                </p>
                                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                                    {accounts.map(acc => {
                                        const st = META_ACCOUNT_STATUS[acc.status || 1] || { label: "Desconocido", color: "#6b7280" };
                                        return (
                                            <button key={acc.id} onClick={() => handleSync(acc)}
                                                className="w-full p-3 rounded-xl text-left flex items-center justify-between hover:bg-white/4 transition-all border border-white/5">
                                                <div>
                                                    <p className="text-white font-black text-xs">{acc.name}</p>
                                                    <p className="text-zinc-600 text-[9px]">ID: {acc.account_id} · {acc.currency} · {acc.timezone?.split("/")[1] || acc.timezone}</p>
                                                    {acc.business && <p className="text-zinc-700 text-[8px]">Business: {acc.business}</p>}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[8px] font-black px-2 py-0.5 rounded-full" style={{ color: st.color, background: `${st.color}15` }}>{st.label}</span>
                                                    <ChevronRight className="w-3 h-3 text-zinc-600" />
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                            <button onClick={() => setStep("input")} className="text-zinc-600 text-[10px] hover:text-white transition-colors">← {t.back}</button>
                        </motion.div>
                    )}

                    {/* STEP: syncing */}
                    {step === "syncing" && (
                        <motion.div key="syncing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-6 space-y-3">
                            <Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-400" />
                            <p className="text-white font-black text-sm">{lang === "es" ? `Sincronizando ${selectedAccount?.name}...` : `Syncing ${selectedAccount?.name}...`}</p>
                            <p className="text-zinc-600 text-[10px]">{lang === "es" ? "Descargando campañas, métricas y datos de rendimiento..." : "Downloading campaigns, metrics and performance data..."}</p>
                            <div className="flex items-center justify-center gap-3 text-[9px] text-zinc-700">
                                {["Validando token", "Obteniendo campañas", "Calculando ROAS", "Datos por día"].map(s => (
                                    <motion.span key={s} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-1">
                                        <span className="w-1 h-1 rounded-full bg-blue-500" /> {s}
                                    </motion.span>
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {/* STEP: synced — show real data */}
                    {step === "synced" && syncedData && (
                        <motion.div key="synced" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                            <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: "#10b98108", border: "1px solid #10b98120" }}>
                                <CheckCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                                <div>
                                    <p className="text-emerald-400 text-[10px] font-black">{selectedAccount?.name} — {lang === "es" ? "Sincronizado exitosamente" : "Synced successfully"}</p>
                                    <p className="text-zinc-600 text-[8px]">{syncedData.period} · {lang === "es" ? "Actualizado" : "Updated"}: {new Date(syncedData.synced_at).toLocaleTimeString()}</p>
                                </div>
                                <button onClick={() => handleSync(selectedAccount!)} className="ml-auto text-zinc-600 hover:text-white transition-colors" title="Re-sync">
                                    <RefreshCw className="w-3.5 h-3.5" />
                                </button>
                            </div>

                            {/* Real metrics grid */}
                            <div className="grid grid-cols-4 gap-2">
                                {[
                                    { label: "ROAS", value: `${syncedData.metrics.roas.toFixed(2)}x`, icon: TrendingUp, color: syncedData.metrics.roas >= 3 ? "#10b981" : "#f59e0b" },
                                    { label: "Gasto", value: `$${syncedData.metrics.spend.toLocaleString()}`, icon: DollarSign, color: "#06b6d4" },
                                    { label: "CTR", value: `${syncedData.metrics.ctr.toFixed(2)}%`, icon: MousePointer, color: "#8b5cf6" },
                                    { label: "Conv.", value: syncedData.metrics.conversions.toLocaleString(), icon: ShoppingCart, color: "#f59e0b" },
                                    { label: "CPA", value: `$${syncedData.metrics.cpa.toFixed(2)}`, icon: BarChart3, color: "#ec4899" },
                                    { label: "Alcance", value: (syncedData.metrics.reach || 0).toLocaleString(), icon: Wifi, color: "#10b981" },
                                    { label: "Impresiones", value: syncedData.metrics.impressions.toLocaleString(), icon: BarChart3, color: "#06b6d4" },
                                    { label: "Revenue", value: `$${syncedData.metrics.revenue.toLocaleString()}`, icon: TrendingUp, color: "#10b981" },
                                ].map((m, i) => (
                                    <div key={i} className="p-2.5 rounded-xl text-left" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                                        <m.icon className="w-3 h-3 mb-1" style={{ color: m.color }} />
                                        <p className="text-[10px] font-black" style={{ color: m.color }}>{m.value}</p>
                                        <p className="text-[7px] text-zinc-600 font-bold uppercase tracking-wider">{m.label}</p>
                                    </div>
                                ))}
                            </div>

                            {/* Real campaigns */}
                            {syncedData.campaigns.length > 0 && (
                                <div>
                                    <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-2">
                                        {syncedData.campaigns.length} {lang === "es" ? "campañas sincronizadas" : "synced campaigns"}
                                    </p>
                                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                                        {syncedData.campaigns.map(c => (
                                            <div key={c.id} className="flex items-center justify-between p-2.5 rounded-xl border border-white/5" style={{ background: "rgba(255,255,255,0.02)" }}>
                                                <div className="min-w-0 flex-grow">
                                                    <p className="text-white text-[10px] font-black truncate">{c.name}</p>
                                                    <p className="text-zinc-600 text-[8px]">{c.status} · ${c.spend.toFixed(0)} {lang === "es" ? "gasto" : "spent"}</p>
                                                </div>
                                                <div className="flex items-center gap-2 flex-shrink-0">
                                                    <span className="text-[10px] font-black" style={{ color: c.roas >= 3 ? "#10b981" : c.roas >= 1 ? "#f59e0b" : "#ef4444" }}>
                                                        {c.roas.toFixed(1)}x
                                                    </span>
                                                    <span className="text-[8px] text-zinc-600">{c.conversions} conv</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <button onClick={() => setStep("input")} className="text-zinc-600 text-[10px] hover:text-white transition-colors">
                                {lang === "es" ? "Cambiar token o cuenta" : "Change token or account"}
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}

// ─────────── GOOGLE ADS PANEL ───────────
function GoogleIntegrationPanel({ clientId }: { clientId: number }) {
    const { t, lang } = useLang();
    const { activeClient, setActiveClient } = useWorkspace();
    const [creds, setCreds] = useState({ developerToken: "", clientId: "", clientSecret: "", refreshToken: "" });
    const [showSecrets, setShowSecrets] = useState(false);
    const [step, setStep] = useState<"input" | "accounts" | "syncing" | "synced" | "error">("input");
    const [accounts, setAccounts] = useState<any[]>([]);
    const [selectedAccount, setSelectedAccount] = useState<any>(null);
    const [syncedData, setSyncedData] = useState<SyncedData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const existingConn = activeClient.apiConnections.find(a => a.service === "google");
    const isConnected = existingConn?.connected;

    const handleValidate = async () => {
        if (!creds.developerToken || !creds.clientId || !creds.clientSecret || !creds.refreshToken) {
            setError(lang === "es" ? "Completa todos los campos" : "Fill in all fields");
            return;
        }
        setLoading(true);
        setError("");
        try {
            const res = await axios.post(`${KERNEL}/api/integrations/google/accounts`, {
                developer_token: creds.developerToken,
                client_id: creds.clientId,
                client_secret: creds.clientSecret,
                refresh_token: creds.refreshToken,
            });
            setAccounts(res.data.accounts || []);
            setStep("accounts");
        } catch (err: any) {
            setError(err.response?.data?.detail || "Error de credenciales Google Ads");
            setStep("error");
        } finally {
            setLoading(false);
        }
    };

    const handleSync = async (account: any) => {
        setSelectedAccount(account);
        setStep("syncing");
        setLoading(true);
        try {
            const res = await axios.post(`${KERNEL}/api/integrations/google/sync`, {
                developer_token: creds.developerToken,
                client_id: creds.clientId,
                client_secret: creds.clientSecret,
                refresh_token: creds.refreshToken,
                customer_id: account.id,
                days: 30,
            });
            setSyncedData(res.data);
            setStep("synced");

            const updatedClient = {
                ...activeClient,
                apiConnections: activeClient.apiConnections.map(a =>
                    a.service === "google"
                        ? { ...a, connected: true, accountName: account.name, accountId: account.id, lastSync: "ahora mismo", currency: account.currency }
                        : a
                ),
                metrics: {
                    ...activeClient.metrics,
                    spend: (activeClient.metrics.dailySpend * 30) + res.data.metrics.spend,
                },
            };
            setActiveClient(updatedClient);
        } catch (err: any) {
            setError(err.response?.data?.detail || "Error sincronizando Google Ads");
            setStep("error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="rounded-2xl border overflow-hidden" style={{ background: "rgba(10,10,16,0.9)", borderColor: isConnected ? "#10b98120" : "rgba(255,255,255,0.08)" }}>
            <div className="flex items-center justify-between p-5 border-b border-white/5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl" style={{ background: "#4285f410" }}>🔍</div>
                    <div>
                        <p className="text-white font-black text-sm">Google Ads</p>
                        <p className="text-zinc-600 text-xs">Search · Shopping · YouTube · Display</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {isConnected ? (
                        <><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /><span className="text-emerald-400 text-[9px] font-black uppercase tracking-wider">{t.connected}</span></>
                    ) : (
                        <><span className="w-1.5 h-1.5 rounded-full bg-zinc-600" /><span className="text-zinc-600 text-[9px] font-black uppercase tracking-wider">{t.disconnected}</span></>
                    )}
                </div>
            </div>

            <div className="p-5 space-y-4">
                <AnimatePresence mode="wait">
                    {(step === "input" || step === "error") && (
                        <motion.div key="input" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                            {/* Instructions */}
                            <div className="p-3 rounded-xl" style={{ background: "rgba(66,133,244,0.06)", border: "1px solid rgba(66,133,244,0.15)" }}>
                                <div className="flex items-start gap-2">
                                    <Info className="w-3.5 h-3.5 text-blue-400 flex-shrink-0 mt-0.5" />
                                    <div className="text-[10px] text-zinc-400 space-y-1">
                                        <p className="font-black text-blue-400">{lang === "es" ? "Credenciales Google Ads OAuth 2.0" : "Google Ads OAuth 2.0 Credentials"}</p>
                                        <p>1. <a href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer" className="text-blue-400 underline">Google Cloud Console <ExternalLink className="inline w-2.5 h-2.5" /></a> → Crear proyecto → Habilitar Google Ads API</p>
                                        <p>2. OAuth 2.0 → Client ID + Client Secret</p>
                                        <p>3. <a href="https://developers.google.com/oauthplayground" target="_blank" rel="noopener noreferrer" className="text-blue-400 underline">OAuth Playground <ExternalLink className="inline w-2.5 h-2.5" /></a> → Obtener Refresh Token</p>
                                        <p>4. Developer Token: <a href="https://ads.google.com/nav/selectaccount?authuser=0&dst=%2Faw%2Napicenter%2Fapicenter" target="_blank" rel="noopener noreferrer" className="text-blue-400 underline">Google Ads API Center <ExternalLink className="inline w-2.5 h-2.5" /></a></p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between">
                                <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{lang === "es" ? "Credenciales OAuth" : "OAuth Credentials"}</label>
                                <button onClick={() => setShowSecrets(s => !s)} className="text-[9px] text-zinc-600 hover:text-white transition-colors flex items-center gap-1">
                                    {showSecrets ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />} {showSecrets ? "Ocultar" : "Mostrar"}
                                </button>
                            </div>
                            <div className="space-y-2">
                                {[
                                    { key: "developerToken", label: "Developer Token", placeholder: "ABcDeFgHiJkLmNo-PQRSTUVW" },
                                    { key: "clientId", label: "Client ID", placeholder: "123456789.apps.googleusercontent.com" },
                                    { key: "clientSecret", label: "Client Secret", placeholder: "GOCSPX-xxx..." },
                                    { key: "refreshToken", label: "Refresh Token", placeholder: "1//0exx..." },
                                ].map(field => (
                                    <div key={field.key}>
                                        <label className="text-[8px] text-zinc-600 font-bold block mb-1">{field.label}</label>
                                        <input
                                            type={showSecrets ? "text" : "password"}
                                            value={creds[field.key as keyof typeof creds]}
                                            onChange={e => setCreds(c => ({ ...c, [field.key]: e.target.value }))}
                                            placeholder={field.placeholder}
                                            className="w-full px-3 py-2 rounded-xl text-white text-xs font-mono focus:outline-none transition-all placeholder:text-zinc-800"
                                            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                                        />
                                    </div>
                                ))}
                            </div>

                            {step === "error" && (
                                <div className="flex items-start gap-2 p-3 rounded-xl" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>
                                    <XCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5" />
                                    <p className="text-red-400 text-[10px]">{error}</p>
                                </div>
                            )}

                            <button
                                onClick={() => window.location.href = `/api/auth/google/connect?company_id=${clientId}`}
                                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-black text-white hover:-translate-y-0.5 transition-transform"
                                style={{ background: "#4285f4", boxShadow: "0 4px 20px -4px rgba(66,133,244,0.4)" }}
                            >
                                <ExternalLink className="w-4 h-4" />
                                {lang === "es" ? "Conectar con Google Ads (OAuth v23.0)" : "Connect to Google Ads"}
                            </button>

                            <div className="flex items-center gap-3 my-4">
                                <div className="h-px bg-white/10 flex-grow" />
                                <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">{lang === "es" ? "O token manual" : "OR MANUAL CREDENTIALS"}</span>
                                <div className="h-px bg-white/10 flex-grow" />
                            </div>

                            <button onClick={handleValidate} disabled={loading || !creds.developerToken}
                                className="w-full py-2.5 rounded-xl font-black text-sm text-white disabled:opacity-40 flex items-center justify-center gap-2"
                                style={{ background: "#27272a" }}>
                                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Validando...</> : lang === "es" ? "Validar credenciales manuales" : "Manual validation"}
                            </button>
                        </motion.div>
                    )}

                    {step === "accounts" && (
                        <motion.div key="accounts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                            <div className="p-2.5 rounded-xl" style={{ background: "#10b98108", border: "1px solid #10b98120" }}>
                                <p className="text-emerald-400 text-[10px] font-black">✓ OAuth válido — {accounts.length} {lang === "es" ? "cuentas encontradas" : "accounts found"}</p>
                            </div>
                            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                {accounts.map(acc => (
                                    <button key={acc.id} onClick={() => handleSync(acc)}
                                        className="w-full p-3 rounded-xl text-left flex items-center justify-between hover:bg-white/4 transition-all border border-white/5">
                                        <div>
                                            <p className="text-white font-black text-xs">{acc.name}</p>
                                            <p className="text-zinc-600 text-[9px]">ID: {acc.id} · {acc.currency} · {acc.status}</p>
                                        </div>
                                        <ChevronRight className="w-3 h-3 text-zinc-600" />
                                    </button>
                                ))}
                            </div>
                            <button onClick={() => setStep("input")} className="text-zinc-600 text-[10px] hover:text-white transition-colors">← {t.back}</button>
                        </motion.div>
                    )}

                    {step === "syncing" && (
                        <motion.div key="syncing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-6 space-y-3">
                            <Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-400" />
                            <p className="text-white font-black text-sm">{lang === "es" ? "Sincronizando Google Ads..." : "Syncing Google Ads..."}</p>
                            <p className="text-zinc-600 text-[10px]">{lang === "es" ? "Ejecutando GAQL queries — campañas, métricas, conversiones..." : "Running GAQL queries — campaigns, metrics, conversions..."}</p>
                        </motion.div>
                    )}

                    {step === "synced" && syncedData && (
                        <motion.div key="synced" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                            <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: "#10b98108", border: "1px solid #10b98120" }}>
                                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                                <div>
                                    <p className="text-emerald-400 text-[10px] font-black">{selectedAccount?.name} — {lang === "es" ? "Datos sincronizados" : "Data synced"}</p>
                                    <p className="text-zinc-600 text-[8px]">{syncedData.period}</p>
                                </div>
                                <button onClick={() => handleSync(selectedAccount)} className="ml-auto text-zinc-600 hover:text-white transition-colors"><RefreshCw className="w-3.5 h-3.5" /></button>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                                {[
                                    { label: "ROAS", value: `${syncedData.metrics.roas.toFixed(2)}x`, color: syncedData.metrics.roas >= 3 ? "#10b981" : "#f59e0b" },
                                    { label: "Gasto", value: `$${syncedData.metrics.spend.toLocaleString()}`, color: "#06b6d4" },
                                    { label: "CTR", value: `${syncedData.metrics.ctr.toFixed(2)}%`, color: "#8b5cf6" },
                                    { label: "Conv.", value: syncedData.metrics.conversions.toString(), color: "#f59e0b" },
                                    { label: "CPA", value: `$${syncedData.metrics.cpa.toFixed(2)}`, color: "#ec4899" },
                                    { label: "Clics", value: syncedData.metrics.clicks.toLocaleString(), color: "#10b981" },
                                    { label: "Impresiones", value: syncedData.metrics.impressions.toLocaleString(), color: "#06b6d4" },
                                    { label: "Revenue", value: `$${syncedData.metrics.revenue.toLocaleString()}`, color: "#10b981" },
                                ].map((m, i) => (
                                    <div key={i} className="p-2.5 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                                        <p className="text-[10px] font-black" style={{ color: m.color }}>{m.value}</p>
                                        <p className="text-[7px] text-zinc-600 font-bold uppercase tracking-wider">{m.label}</p>
                                    </div>
                                ))}
                            </div>
                            {syncedData.campaigns.length > 0 && (
                                <div>
                                    <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-2">{syncedData.campaigns.length} {lang === "es" ? "campañas" : "campaigns"}</p>
                                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                                        {syncedData.campaigns.map(c => (
                                            <div key={c.id} className="flex items-center justify-between p-2.5 rounded-xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
                                                <div className="min-w-0 flex-grow">
                                                    <p className="text-white text-[10px] font-black truncate">{c.name}</p>
                                                    <p className="text-zinc-600 text-[8px]">{c.status} · ${c.spend.toFixed(0)}</p>
                                                </div>
                                                <span className="text-[10px] font-black flex-shrink-0" style={{ color: c.roas >= 3 ? "#10b981" : "#f59e0b" }}>{c.roas.toFixed(1)}x</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}

// ─────────── NETWORK CATALOG ───────────
const NETWORK_CATALOG = [
    { key: "meta", label: "Meta Ads", emoji: "📘", color: "#1877f2", desc: "Facebook + Instagram + Messenger — un solo Business Manager", authType: "OAuth" },
    { key: "google", label: "Google Ads", emoji: "🔍", color: "#fbbc05", desc: "Search, Shopping, Display, YouTube Ads — Google Ads Manager", authType: "OAuth" },
    { key: "tiktok", label: "TikTok Ads", emoji: "🎵", color: "#ff0050", desc: "TikTok for Business Ads Manager", authType: "Token" },
    { key: "linkedin", label: "LinkedIn Ads", emoji: "💼", color: "#0a66c2", desc: "LinkedIn Campaign Manager — B2B targeting", authType: "OAuth" },
    { key: "twitter", label: "X / Twitter", emoji: "𝕏", color: "#1da1f2", desc: "X Ads API v11", authType: "OAuth 2.0" },
    { key: "youtube", label: "YouTube", emoji: "▶️", color: "#ff0000", desc: "YouTube Data API — métricas orgánicas del canal", authType: "OAuth" },
    { key: "whatsapp", label: "WhatsApp Biz", emoji: "💬", color: "#25d366", desc: "WhatsApp Business API — mensajería y CRM", authType: "Token" },
];

function NetworkCard({ network, connection, color }: { network: typeof NETWORK_CATALOG[0]; connection?: { connected: boolean; impressions?: number; spend?: number }; color: string }) {
    const [showCredentials, setShowCredentials] = useState(false);
    const [token, setToken] = useState("");
    const [accountId, setAccountId] = useState("");
    const connected = connection?.connected ?? false;

    return (
        <motion.div
            whileHover={{ y: -2 }}
            className="rounded-2xl overflow-hidden"
            style={{ background: "rgba(10,10,16,0.95)", border: `1px solid ${connected ? network.color + "30" : "rgba(255,255,255,0.05)"}` }}
        >
            {/* Header */}
            <div className="flex items-center gap-3 p-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ background: `${network.color}15`, border: `1px solid ${network.color}25` }}>
                    {network.emoji}
                </div>
                <div className="flex-grow min-w-0">
                    <div className="flex items-center gap-2">
                        <p className="text-white font-black text-sm">{network.label}</p>
                        {connected ? (
                            <span className="text-[7px] font-black px-2 py-0.5 rounded-full" style={{ background: "rgba(16,185,129,0.12)", color: "#10b981", border: "1px solid rgba(16,185,129,0.2)" }}>● CONECTADO</span>
                        ) : (
                            <span className="text-[7px] font-black px-2 py-0.5 rounded-full" style={{ background: "rgba(107,114,128,0.12)", color: "#6b7280", border: "1px solid rgba(107,114,128,0.2)" }}>○ SIN CONECTAR</span>
                        )}
                    </div>
                    <p className="text-zinc-600 text-[9px] truncate mt-0.5">{network.desc}</p>
                </div>
                <div className="text-[8px] font-bold text-zinc-600 flex-shrink-0 px-2 py-1 rounded-lg" style={{ background: "rgba(255,255,255,0.03)" }}>
                    {network.authType}
                </div>
            </div>

            {/* Stats when connected */}
            {connected && connection && (
                <div className="grid grid-cols-2 gap-2 px-4 pb-3">
                    <div className="p-2 rounded-xl text-center" style={{ background: "rgba(255,255,255,0.02)" }}>
                        <p className="text-white font-black text-sm">{(connection.impressions || 0) >= 1000 ? `${((connection.impressions || 0) / 1000).toFixed(0)}K` : (connection.impressions || 0)}</p>
                        <p className="text-[7px] text-zinc-600 uppercase tracking-wider">Impresiones</p>
                    </div>
                    <div className="p-2 rounded-xl text-center" style={{ background: "rgba(255,255,255,0.02)" }}>
                        <p className="text-white font-black text-sm">${(connection.spend || 0).toLocaleString()}</p>
                        <p className="text-[7px] text-zinc-600 uppercase tracking-wider">Gasto</p>
                    </div>
                </div>
            )}

            {/* Action button */}
            <div className="px-4 pb-4">
                {connected ? (
                    <button
                        onClick={() => setShowCredentials(!showCredentials)}
                        className="w-full flex items-center justify-between py-2.5 px-3 rounded-xl text-xs font-black transition-all"
                        style={{ background: `${network.color}10`, color: network.color, border: `1px solid ${network.color}20` }}
                    >
                        <span>⚙ Gestionar credenciales</span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showCredentials ? "rotate-180" : ""}`} />
                    </button>
                ) : (
                    <button
                        onClick={() => setShowCredentials(!showCredentials)}
                        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-black text-white transition-all hover:opacity-90"
                        style={{ background: `linear-gradient(135deg, ${network.color}cc, ${network.color})` }}
                    >
                        <Plus className="w-3.5 h-3.5" /> Conectar cuenta
                    </button>
                )}

                {/* Credentials form */}
                <AnimatePresence>
                    {showCredentials && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                        >
                            <div className="pt-3 space-y-2">
                                <div>
                                    <label className="text-[8px] font-black text-zinc-500 uppercase tracking-widest block mb-1">{network.authType === "OAuth" ? "Access Token" : "API Token"}</label>
                                    <input
                                        type="password" value={token} onChange={e => setToken(e.target.value)}
                                        placeholder={`Bearer token de ${network.label}...`}
                                        className="w-full px-3 py-2 rounded-lg text-xs text-white bg-zinc-900 border border-zinc-700 focus:outline-none focus:border-zinc-500"
                                    />
                                </div>
                                <div>
                                    <label className="text-[8px] font-black text-zinc-500 uppercase tracking-widest block mb-1">Account ID / App ID</label>
                                    <input
                                        type="text" value={accountId} onChange={e => setAccountId(e.target.value)}
                                        placeholder={`ID de cuenta ${network.label}...`}
                                        className="w-full px-3 py-2 rounded-lg text-xs text-white bg-zinc-900 border border-zinc-700 focus:outline-none focus:border-zinc-500"
                                    />
                                </div>
                                <button
                                    className="w-full py-2 rounded-lg text-[10px] font-black text-white hover:opacity-90 transition-opacity"
                                    style={{ background: network.color }}
                                >
                                    {connected ? "Actualizar conexión" : "Validar y conectar"}
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
}

// ─────────── MAIN COMPONENT ───────────
export default function IntegrationsView() {
    const { activeClient, activeWorkspace } = useWorkspace();
    const { t, lang } = useLang();
    const [kernelOnline, setKernelOnline] = useState<boolean | null>(null);

    // Check kernel status on load
    useEffect(() => {
        axios.get(`${KERNEL}/api/health`, { timeout: 5000 })
            .then(() => setKernelOnline(true))
            .catch(() => setKernelOnline(false));
    }, []);

    const connections = activeClient.apiConnections || [];
    const connectedCount = connections.filter(a => a.connected).length;

    return (
        <div className="space-y-6">
            {/* Page header */}
            <div className="flex items-start justify-between">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="h-px w-8 rounded-full" style={{ background: activeClient.color }} />
                        <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{t.connectAccounts}</p>
                    </div>
                    <h2 className="text-2xl font-black text-white tracking-tighter">{activeClient.name}</h2>
                    <p className="text-zinc-600 text-sm mt-1">
                        {connectedCount}/{NETWORK_CATALOG.length} {lang === "es" ? "plataformas conectadas" : "platforms connected"}
                    </p>
                </div>

                {/* Kernel status */}
                <div className="flex items-center gap-2 px-4 py-2 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    {kernelOnline === null ? (
                        <Loader2 className="w-3 h-3 animate-spin text-zinc-600" />
                    ) : kernelOnline ? (
                        <><Wifi className="w-3 h-3 text-emerald-400" /><span className="text-emerald-400 text-[9px] font-black">Kernel Online</span></>
                    ) : (
                        <><WifiOff className="w-3 h-3 text-red-400" /><span className="text-red-400 text-[9px] font-black">Kernel Offline</span></>
                    )}
                </div>
            </div>

            {kernelOnline === false && (
                <div className="flex items-start gap-3 p-4 rounded-2xl" style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)" }}>
                    <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-red-400 font-black text-sm">{lang === "es" ? "Kernel NanoAI no detectado" : "NanoAI Kernel not detected"}</p>
                        <p className="text-zinc-500 text-xs mt-0.5">{lang === "es" ? "Para conectar cuentas reales, inicia el kernel:" : "To connect real accounts, start the kernel:"}</p>
                        <code className="text-[10px] text-zinc-400 mt-1 block bg-black/30 px-3 py-1.5 rounded-lg w-fit mt-2">
                            uvicorn kernel.orchestrator:app --reload --port 2001
                        </code>
                    </div>
                </div>
            )}

            {/* Info note */}
            <div className="flex items-start gap-3 p-4 rounded-2xl" style={{ background: "rgba(139,92,246,0.06)", border: "1px solid rgba(139,92,246,0.15)" }}>
                <Info className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
                <p className="text-zinc-400 text-xs leading-relaxed">
                    {lang === "es"
                        ? "Conecta tus cuentas de anuncios para sincronizar campañas, extraer métricas reales y activar la optimización automática con IA. Los tokens se almacenan localmente de forma segura."
                        : "Connect your ad accounts to sync campaigns, pull real metrics, and enable AI auto-optimization. Tokens are stored securely on your local kernel."}
                </p>
            </div>

            {/* Meta + Google full panels */}
            <div className="space-y-4">
                <MetaIntegrationPanel clientId={activeClient.id} />
                <GoogleIntegrationPanel clientId={activeClient.id} />
            </div>

            {/* All other networks grid */}
            <div>
                <div className="flex items-center gap-3 mb-4">
                    <div className="h-px w-8" style={{ background: `linear-gradient(to right, ${activeClient.color}, transparent)` }} />
                    <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Otras Plataformas</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {NETWORK_CATALOG.filter(n => !["meta", "google"].includes(n.key)).map(network => {
                        const connection = connections.find(c => c.service === network.key);
                        return (
                            <NetworkCard
                                key={network.key}
                                network={network}
                                connection={connection}
                                color={activeClient.color}
                            />
                        );
                    })}
                </div>
            </div>

            {/* Connected summary strip */}
            {connectedCount > 0 && (
                <div className="p-4 rounded-2xl" style={{ background: `${activeClient.color}08`, border: `1px solid ${activeClient.color}20` }}>
                    <p className="text-[9px] font-black uppercase tracking-widest mb-3" style={{ color: activeClient.color }}>
                        {lang === "es" ? "Resumen de conexiones activas" : "Active connections summary"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {connections.filter(a => a.connected).map(api => {
                            const catalog = NETWORK_CATALOG.find(n => n.key === api.service);
                            return (
                                <div key={api.service} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black"
                                    style={{ background: `${catalog?.color || activeClient.color}15`, color: catalog?.color || activeClient.color, border: `1px solid ${catalog?.color || activeClient.color}25` }}>
                                    <span>{catalog?.emoji || "🔗"}</span>
                                    <span>{catalog?.label || api.service}</span>
                                    {api.spend ? <span className="text-[8px] opacity-70">${api.spend.toLocaleString()}</span> : null}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
