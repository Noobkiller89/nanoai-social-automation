"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkspace, Workspace, ClientProfile, EMPTY_WORKSPACES } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import {
    Plus, ChevronDown, ChevronRight, CheckCircle, XCircle,
    Wifi, WifiOff, RefreshCw, Loader2, Settings, Eye, EyeOff,
    Building2, Users, AlertTriangle, ExternalLink, Info,
    TrendingUp, DollarSign, BarChart3, MousePointer, ShoppingCart,
    Trash2, Edit3, Download, Search
} from "lucide-react";
import { RegisterWorkspaceModal } from "./RegisterWorkspaceModal";
import axios from "axios";

// Proxied via next.config.js
const KERNEL = "";

type Panel = "none" | "meta" | "google" | "tiktok" | "youtube";

interface ClientRowState {
    expanded: boolean;
    activePanel: Panel;
    metaToken: string;
    metaAccountId: string;      // e.g. act_123456789
    tiktokToken: string;
    tiktokAccountId: string;    // e.g. 7123456789
    youtubeToken: string;
    youtubeAccountId: string;
    googleCreds: { developerToken: string; clientId: string; clientSecret: string; refreshToken: string; managerAccountId: string };
    showSecrets: boolean;
    status: "idle" | "validating" | "fetching_accounts" | "syncing" | "synced" | "error";
    error: string;
    accounts: any[];
    syncedData: any | null;
}

const DEFAULT_ROW: ClientRowState = {
    expanded: false,
    activePanel: "none",
    metaToken: "",
    metaAccountId: "",
    tiktokToken: "",
    tiktokAccountId: "",
    youtubeToken: "",
    youtubeAccountId: "",
    googleCreds: { developerToken: "", clientId: "", clientSecret: "", refreshToken: "", managerAccountId: "" },
    showSecrets: false,
    status: "idle",
    error: "",
    accounts: [],
    syncedData: null,
};

export default function AccountsManagerView() {
    const { workspaces, activeWorkspace, activeClient, setActiveWorkspace, setActiveClient, updateWorkspace, updateClient, syncClientWithApi, deleteWorkspace } = useWorkspace();
    const { t, lang } = useLang();
    const [showRegister, setShowRegister] = useState(false);
    const [showAddClientTo, setShowAddClientTo] = useState<Workspace | null>(null);
    const [kernelOnline, setKernelOnline] = useState<boolean | null>(null);
    const [rowStates, setRowStates] = useState<Record<string, ClientRowState>>({});
    const [syncingAll, setSyncingAll] = useState(false);

    // Check kernel on mount
    useEffect(() => {
        axios.get(`${KERNEL}/api/health`, { timeout: 5000 })
            .then(() => setKernelOnline(true))
            .catch(() => setKernelOnline(false));
    }, []);

    // Listen for direct open requests (from Dashboard + Add Client button)
    useEffect(() => {
        const handler = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail?.openAddClient && activeWorkspace?.id) {
                setShowAddClientTo(activeWorkspace);
            }
        };
        window.addEventListener("nanoai:navigate", handler);
        return () => window.removeEventListener("nanoai:navigate", handler);
    }, [activeWorkspace]);

    const getRow = (clientId: number): ClientRowState => rowStates[clientId] ?? { ...DEFAULT_ROW };
    const setRow = (clientId: number, patch: Partial<ClientRowState>) => {
        setRowStates(prev => ({ ...prev, [clientId]: { ...getRow(clientId), ...patch } }));
    };

    const handleMetaConnect = async (client: ClientProfile, workspace: Workspace) => {
        const token = (workspace.platformTokens as any)?.meta;
        if (!token) { setRow(client.id, { error: "Falta configurar Token de Meta a nivel Agencia" }); return; }
        setRow(client.id, { status: "validating", error: "" });
        try {
            await axios.post(`${KERNEL}/api/integrations/meta/validate`, { access_token: token });
            setRow(client.id, { status: "fetching_accounts" });
            const accRes = await axios.post(`${KERNEL}/api/integrations/meta/accounts`, { access_token: token });
            setRow(client.id, { accounts: accRes.data.accounts || [], status: "idle" });
        } catch (err: any) {
            setRow(client.id, { status: "error", error: err.response?.data?.detail || "Error de conexión Meta" });
        }
    };

    const handleMetaSync = async (client: ClientProfile, account: any, workspace: Workspace) => {
        const token = (workspace.platformTokens as any)?.meta;
        if (!token) return;
        setRow(client.id, { status: "syncing" });
        try {
            const res = await axios.post(`${KERNEL}/api/integrations/meta/sync`, {
                access_token: token,
                account_id: account.id,
                days: 30,
            });
            await syncClientWithApi({
                ...client,
                apiConnections: [...client.apiConnections.filter(a => a.service !== "meta"), { service: "meta", connected: true, accountId: account.id }]
            }, workspace);
            setRow(client.id, { status: "synced", syncedData: { ...res.data, platform: "meta", account } });
        } catch (err: any) {
            setRow(client.id, { status: "error", error: err.response?.data?.detail || "Error sincronizando" });
        }
    };

    const handleGoogleConnect = async (client: ClientProfile, workspace: Workspace) => {
        const token = (workspace.platformTokens as any)?.google;
        if (!token) { setRow(client.id, { error: "Falta configurar Google Ads a nivel Agencia" }); return; }
        setRow(client.id, { status: "validating", error: "" });
        try {
            const res = await axios.post(`${KERNEL}/api/integrations/google/accounts`, {
                developer_token: token, client_id: "demo",
                client_secret: "demo", refresh_token: token,
            });
            setRow(client.id, { accounts: res.data.accounts || [], status: "idle" });
        } catch (err: any) {
            setRow(client.id, { status: "error", error: err.response?.data?.detail || "Error Google Ads" });
        }
    };

    const handleGoogleSync = async (client: ClientProfile, account: any, workspace: Workspace) => {
        const token = (workspace.platformTokens as any)?.google;
        if (!token) return;
        setRow(client.id, { status: "syncing" });
        try {
            const res = await axios.post(`${KERNEL}/api/integrations/google/sync`, {
                developer_token: token, client_id: "demo",
                client_secret: "demo", refresh_token: token,
                customer_id: account.id, days: 30,
            });
            await syncClientWithApi({
                ...client,
                apiConnections: [...client.apiConnections.filter(a => a.service !== "google"), { service: "google", connected: true, accountId: account.id }]
            }, workspace);
            setRow(client.id, { status: "synced", syncedData: { ...res.data, platform: "google", account } });
        } catch (err: any) {
            setRow(client.id, { status: "error", error: err.response?.data?.detail || "Error sync Google" });
        }
    };

    const handleSyncAll = async () => {
        setSyncingAll(true);
        // For each connected client, re-trigger a background sync
        for (const ws of workspaces) {
            for (const client of ws.clients) {
                const meta = client.apiConnections.find(a => a.service === "meta" && a.connected);
                // In demo mode we can't re-sync without a token, so just show loading
            }
        }
        await new Promise(r => setTimeout(r, 2000));
        setSyncingAll(false);
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <div className="h-px w-6 rounded-full bg-purple-500" />
                        <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest leading-none">
                            {t.accountManagement}
                        </p>
                    </div>
                    <h2 className="text-xl font-black text-white tracking-tighter leading-tight">
                        {t.agenciesAndClients}
                    </h2>
                    <p className="text-zinc-700 text-[11px] mt-0.5 font-medium">
                        {workspaces.length} workspaces · {workspaces.reduce((n, w) => n + w.clients.length, 0)} {t.clients.toLowerCase()} · <span className="text-emerald-500/80">{workspaces.reduce((n, w) => n + w.clients.reduce((m, c) => m + c.apiConnections.filter(a => a.connected).length, 0), 0)} APIs {t.connected.toLowerCase()}</span>
                    </p>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/[0.02] border border-white/5">
                        {kernelOnline === null ? <Loader2 className="w-2.5 h-2.5 animate-spin text-zinc-700" />
                            : kernelOnline ? <><Wifi className="w-2.5 h-2.5 text-emerald-500/70" /><span className="text-emerald-500/70 text-[8px] font-black uppercase tracking-tight">Online</span></>
                                : <><WifiOff className="w-2.5 h-2.5 text-rose-500/70" /><span className="text-rose-500/70 text-[8px] font-black uppercase tracking-tight">Offline</span></>}
                    </div>
                    <button onClick={handleSyncAll} disabled={syncingAll}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black text-zinc-400 hover:text-white transition-all bg-white/[0.03] border border-white/5">
                        <RefreshCw className={`w-2.5 h-2.5 ${syncingAll ? "animate-spin" : ""}`} />
                        {t.syncAll}
                    </button>
                    <button onClick={() => setShowRegister(true)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[9px] font-black text-white transition-all bg-gradient-to-br from-purple-600 to-indigo-600 shadow-lg">
                        <Plus className="w-3 h-3" />
                        {t.newAgency}
                    </button>
                </div>
            </div>

            {/* Kernel offline banner */}
            {kernelOnline === false && (
                <div className="flex items-start gap-3 p-4 rounded-2xl" style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)" }}>
                    <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-red-400 font-black text-sm">{t.startKernelRealApis}</p>
                        <code className="text-[10px] text-zinc-400 bg-black/40 px-3 py-1.5 rounded-lg block w-fit mt-1.5">
                            uvicorn kernel.orchestrator:app --reload --port 2001
                        </code>
                    </div>
                </div>
            )}

            {/* Workspace list */}
            <div className="space-y-6">
                {[activeWorkspace].filter(Boolean).map(ws => (
                    <WorkspaceSection key={ws.id}
                        workspace={ws}
                        lang={lang}
                        t={t}
                        activeClientId={activeClient.id}
                        rowStates={rowStates}
                        getRow={getRow}
                        setRow={setRow}
                        setActiveWorkspace={setActiveWorkspace}
                        setActiveClient={setActiveClient}
                        handleMetaConnect={(c: ClientProfile) => handleMetaConnect(c, ws)}
                        handleMetaSync={(c: ClientProfile, a: any) => handleMetaSync(c, a, ws)}
                        handleGoogleConnect={(c: ClientProfile) => handleGoogleConnect(c, ws)}
                        handleGoogleSync={(c: ClientProfile, a: any) => handleGoogleSync(c, a, ws)}
                        onAddClient={() => setShowAddClientTo(ws)}
                        onUpdateWorkspace={updateWorkspace}
                        onDeleteWorkspace={() => {
                            if (window.confirm(t.confirmDeleteAgency.replace("{name}", ws.name))) {
                                deleteWorkspace(ws.id);
                                // The delete is instantly local, but since there's no useEffect syncing down deletes,
                                // WorkspaceContext handles setting state and triggers saveToBackend automatically.
                            }
                        }}
                    />
                ))}

                {/* Add New Agency Card */}
                <button 
                    onClick={() => setShowRegister(true)}
                    className="w-full p-6 rounded-3xl border-2 border-dashed border-white/5 bg-white/[0.01] hover:bg-white/[0.03] hover:border-purple-500/30 transition-all flex flex-col items-center justify-center gap-3 group"
                >
                    <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
                        <Plus className="w-6 h-6" />
                    </div>
                    <div className="text-center">
                        <p className="text-white font-black text-base uppercase tracking-tight">
                            {t.registerNewAgencyOrCompany}
                        </p>
                        <p className="text-zinc-700 text-[8px] font-black uppercase tracking-widest mt-1 opacity-50">
                            {t.createNewProjectDesc}
                        </p>
                    </div>
                </button>
            </div>

            {showRegister && <RegisterWorkspaceModal onClose={() => setShowRegister(false)} />}
            {showAddClientTo && <AddClientModal workspace={showAddClientTo} onClose={() => setShowAddClientTo(null)} lang={lang} t={t} />}
        </div>
    );
}

// ─── Workspace section ───
function WorkspaceSection({ workspace, lang, t, activeClientId, rowStates, getRow, setRow, setActiveWorkspace, setActiveClient, handleMetaConnect, handleMetaSync, handleGoogleConnect, handleGoogleSync, onAddClient, onUpdateWorkspace, onDeleteWorkspace }: any) {
    const { syncClientWithApi } = useWorkspace();
    const [collapsed, setCollapsed] = useState(false);
    const connectedApis = workspace.clients.reduce((n: number, c: ClientProfile) => n + c.apiConnections.filter((a: any) => a.connected).length, 0);
    const totalApis = workspace.clients.length * 3;

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onloadend = () => {
            onUpdateWorkspace({ ...workspace, logo: reader.result as string });
        };
        reader.readAsDataURL(file);
    };

    return (
        <div className="rounded-xl border border-white/5 overflow-hidden" style={{ background: "rgba(8,8,12,0.95)" }}>
            {/* Workspace header row */}
            <div className="flex items-center gap-3 p-3 border-b border-white/5 cursor-pointer hover:bg-white/2 transition-all" onClick={() => setCollapsed(c => !c)}>
                <div className="relative group/logo w-8 h-8 rounded-lg overflow-hidden border border-white/10 flex-shrink-0 shadow-inner" onClick={e => e.stopPropagation()}>
                    <img src={workspace.logo} alt={workspace.name} className="w-full h-full object-cover" />
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" title="Cambiar logo agencia" />
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover/logo:opacity-100 transition-opacity">
                        <Edit3 className="w-2.5 h-2.5 text-white" />
                    </div>
                </div>
                <div className="flex-grow">
                    <div className="flex items-center gap-2">
                        <span className="text-white font-black text-sm">{workspace.name}</span>
                        <button onClick={(e) => {
                            e.stopPropagation();
                            const newName = prompt("Nuevo nombre de la agencia:", workspace.name);
                            if (newName) onUpdateWorkspace({ ...workspace, name: newName });
                        }} className="text-zinc-700 hover:text-white transition-all">
                            <Edit3 className="w-2.5 h-2.5" />
                        </button>
                        <span className="text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full" style={{ background: workspace.type === "agency" ? "#8b5cf620" : "#10b98120", color: workspace.type === "agency" ? "#a78bfa" : "#34d399" }}>
                            {workspace.type === "agency" ? t.agency : "Solo"}
                        </span>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                        <p className="text-zinc-600 text-[9px]">{workspace.ownerName} · {workspace.clients.length} {t.clients.toLowerCase()}</p>
                        <div className="flex items-center gap-1">
                            <div className="w-12 h-1 rounded-full bg-white/5 overflow-hidden">
                                <div className="h-full rounded-full" style={{ background: workspace.color, width: `${(connectedApis / Math.max(totalApis, 1)) * 100}%` }} />
                            </div>
                            <span className="text-[7px] text-zinc-600">{connectedApis}/{totalApis} APIs</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-1.5">
                    <button onClick={e => { e.stopPropagation(); onAddClient(); }}
                        className="flex items-center gap-1 px-2 py-1.5 rounded text-[8px] font-black text-zinc-600 hover:text-white transition-colors border border-white/5 hover:bg-white/5">
                        <Plus className="w-2 h-2" /> {t.addClient}
                    </button>
                    <button onClick={e => { e.stopPropagation(); setCollapsed(false); setRow("tokens", { expanded: !rowStates["tokens"]?.expanded }); }}
                        className="p-1.5 rounded text-zinc-600 hover:text-white transition-colors border border-transparent hover:bg-white/5" title={t.globalOauthConfig}>
                        <Settings className="w-3 h-3 shrink-0" />
                    </button>
                    <button onClick={e => { e.stopPropagation(); onDeleteWorkspace(); }}
                        className="p-1.5 rounded text-zinc-600 hover:text-rose-500 transition-colors border border-transparent hover:bg-rose-500/10" title={t.deleteAgency}>
                        <Trash2 className="w-3 h-3 shrink-0" />
                    </button>
                    <ChevronDown className={`w-3.5 h-3.5 ml-0.5 text-zinc-700 transition-transform ${collapsed ? "" : "rotate-180"}`} />
                </div>
            </div>

            {/* Global Context Agency Config panel */}
            <AnimatePresence>
                {rowStates["tokens"]?.expanded && !collapsed && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-b border-white/5 bg-black/40">
                        <div className="p-5 space-y-4">
                            <div className="flex items-center gap-2 border-b border-white/5 pb-2 mb-2">
                                <Settings className="w-3.5 h-3.5 text-blue-400" />
                                <p className="text-xs font-black text-blue-400 uppercase tracking-widest">{t.centralizedAgencyOauth}</p>
                            </div>
                            <p className="text-[10px] text-zinc-500">
                                {t.connectBusinessManagerDesc}
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                <div>
                                    <label className="text-[9px] text-blue-400 font-bold block mb-1.5 uppercase flex items-center gap-1"><span className="w-1.5 h-1.5 bg-blue-400 rounded-full inline-block" /> Meta Business Manager (Token)</label>
                                    <input value={workspace.platformTokens?.meta || ""} onChange={e => onUpdateWorkspace({ ...workspace, platformTokens: { ...workspace.platformTokens, meta: e.target.value }})} placeholder="EAABxxxx..." className="w-full px-3 py-2 rounded-xl text-white text-[10px] font-mono focus:outline-none placeholder:text-zinc-800" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                                </div>
                                <div>
                                    <label className="text-[9px] text-emerald-400 font-bold block mb-1.5 uppercase flex items-center gap-1"><span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block" /> Google MCC (Developer Token)</label>
                                    <input value={workspace.platformTokens?.google || ""} onChange={e => onUpdateWorkspace({ ...workspace, platformTokens: { ...workspace.platformTokens, google: e.target.value }})} placeholder="OAuth..." className="w-full px-3 py-2 rounded-xl text-white text-[10px] font-mono focus:outline-none placeholder:text-zinc-800" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                                </div>
                                <div>
                                    <label className="text-[9px] text-pink-400 font-bold block mb-1.5 uppercase flex items-center gap-1"><span className="w-1.5 h-1.5 bg-pink-400 rounded-full inline-block" /> TikTok Business (Access Token)</label>
                                    <input value={workspace.platformTokens?.tiktok || ""} onChange={e => onUpdateWorkspace({ ...workspace, platformTokens: { ...workspace.platformTokens, tiktok: e.target.value }})} placeholder="74xxx-xxxx..." className="w-full px-3 py-2 rounded-xl text-white text-[10px] font-mono focus:outline-none placeholder:text-zinc-800" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Clients */}
            {!collapsed && (
                <div className="divide-y divide-white/4">
                    {workspace.clients.map((client: ClientProfile) => (
                        <ClientRow key={client.id}
                            client={client}
                            workspace={workspace}
                            lang={lang}
                            t={t}
                            isActive={client.id === activeClientId}
                            row={getRow(client.id)}
                            setRow={(p: any) => setRow(client.id, p)}
                            setActiveWorkspace={setActiveWorkspace}
                            setActiveClient={setActiveClient}
                            handleMetaConnect={handleMetaConnect}
                            handleMetaSync={handleMetaSync}
                            handleGoogleConnect={handleGoogleConnect}
                            handleGoogleSync={handleGoogleSync}
                            onUpdateClient={(c: any) => {
                                setActiveClient(c);
                                onUpdateWorkspace({
                                    ...workspace,
                                    clients: workspace.clients.map((cli: any) => cli.id === c.id ? c : cli)
                                });
                            }}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

// ─── Individual client row ───
function ClientRow({ client, workspace, lang, t, isActive, row, setRow, setActiveWorkspace, setActiveClient, handleMetaConnect, handleMetaSync, handleGoogleConnect, handleGoogleSync, onUpdateClient }: any) {
    const { syncClientWithApi } = useWorkspace();
    const metaConn = client.apiConnections.find((a: any) => a.service === "meta");
    const googleConn = client.apiConnections.find((a: any) => a.service === "google");
    const tiktokConn = client.apiConnections.find((a: any) => a.service === "tiktok");
    const youtubeConn = client.apiConnections.find((a: any) => a.service === "youtube");

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onloadend = () => {
            onUpdateClient({ ...client, logo: reader.result as string });
        };
        reader.readAsDataURL(file);
    };

    return (
        <div>
            {/* Client header */}
            <div className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer hover:bg-white/[0.03] transition-all border-l-2 ${isActive ? "bg-white/[0.03] border-purple-500" : "border-transparent"}`}
                onClick={() => setRow({ expanded: !row.expanded, activePanel: "none" })}>
                <div className="relative group/logo w-6 h-6 rounded overflow-hidden border border-white/5 flex-shrink-0" onClick={e => e.stopPropagation()}>
                    <img src={client.logo} alt={client.name} className="w-full h-full object-cover" />
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="absolute inset-0 opacity-0 cursor-pointer z-10" title="Cambiar logo cliente" />
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover/logo:opacity-100 transition-opacity">
                        <Edit3 className="w-2 h-2 text-white" />
                    </div>
                </div>
                <div className="flex-grow min-w-0">
                    <div className="flex items-center gap-2">
                        <p className="text-white text-xs font-black truncate">{client.name}</p>
                        {isActive && <span className="text-[7px] text-emerald-400 font-black px-1.5 py-0.5 rounded-full bg-emerald-400/10">activo</span>}
                    </div>
                    <p className="text-zinc-600 text-[9px] truncate">{client.industry} · ${client.monthlyBudget.toLocaleString()}/mes</p>
                </div>
                {/* API status dots */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                    {[
                        { label: "M", conn: metaConn, color: "#1877f2" },
                        { label: "G", conn: googleConn, color: "#4285f4" },
                        { label: "T", conn: tiktokConn, color: "#000" },
                    ].map(({ label, conn, color }) => (
                        <div key={label} title={label === "M" ? "Meta" : label === "G" ? "Google" : "TikTok"}
                            className="w-5 h-5 rounded-md flex items-center justify-center text-[7px] font-black"
                            style={{ background: conn?.connected ? `${color}20` : "rgba(255,255,255,0.04)", color: conn?.connected ? color : "#3f3f46", border: `1px solid ${conn?.connected ? `${color}30` : "rgba(255,255,255,0.06)"}` }}>
                            {label}
                        </div>
                    ))}
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                    {/* KPI pill */}
                    <span className="text-[8px] font-black px-1.5 py-0.5 rounded-full border" style={{ color: client.color, background: `${client.color}10`, borderColor: `${client.color}20` }}>
                        {client.metrics.roas.toFixed(1)}x ROAS
                    </span>
                    <button onClick={e => { e.stopPropagation(); setActiveWorkspace(workspace); setActiveClient(client); }}
                        className="text-zinc-700 hover:text-white p-1 rounded-md hover:bg-white/5 transition-all" title={t.activateClient}>
                        <ChevronRight className="w-2.5 h-2.5" />
                    </button>
                    <ChevronDown className={`w-3 h-3 text-zinc-700 transition-transform ${row.expanded ? "rotate-180" : ""}`} />
                </div>
            </div>

            {/* Expanded: API config section */}
            <AnimatePresence>
                {row.expanded && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden border-t border-white/4">
                        <div className="p-4 space-y-3" style={{ background: "rgba(255,255,255,0.01)" }}>

                            {/* Synced data summary */}
                            {row.syncedData && (
                                <div className="p-3 rounded-xl" style={{ background: "#10b98108", border: "1px solid #10b98120" }}>
                                    <div className="flex items-center justify-between mb-2">
                                        <p className="text-emerald-400 text-[9px] font-black uppercase tracking-widest">
                                            ✓ {row.syncedData.platform?.toUpperCase()} — {row.syncedData.account?.name}
                                        </p>
                                        <p className="text-zinc-600 text-[8px]">{row.syncedData.period}</p>
                                    </div>
                                    <div className="grid grid-cols-5 gap-2">
                                        {[
                                            { l: "ROAS", v: `${row.syncedData.metrics?.roas?.toFixed(2)}x`, c: "#10b981" },
                                            { l: "Gasto", v: `$${row.syncedData.metrics?.spend?.toLocaleString()}`, c: "#06b6d4" },
                                            { l: "Conv.", v: row.syncedData.metrics?.conversions, c: "#f59e0b" },
                                            { l: "CTR", v: `${row.syncedData.metrics?.ctr?.toFixed(2)}%`, c: "#8b5cf6" },
                                            { l: "CPA", v: `$${row.syncedData.metrics?.cpa?.toFixed(0)}`, c: "#ec4899" },
                                        ].map((m, i) => (
                                            <div key={i} className="text-center p-1.5 rounded-lg" style={{ background: "rgba(255,255,255,0.03)" }}>
                                                <p className="text-[10px] font-black" style={{ color: m.c }}>{m.v}</p>
                                                <p className="text-[7px] text-zinc-600">{m.l}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Connected APIs status grid – 4 platforms */}
                            <div className="grid grid-cols-4 gap-2">
                                {[
                                    { service: "meta", label: "Facebook + Instagram", icon: "📘", conn: metaConn, color: "#1877f2" },
                                    { service: "google", label: "Google Ads", icon: "🔍", conn: googleConn, color: "#4285f4" },
                                    { service: "tiktok", label: "TikTok Ads", icon: "🎵", conn: tiktokConn, color: "#ff0050" },
                                    { service: "youtube", label: "YouTube", icon: "▶️", conn: youtubeConn, color: "#ff0000" },
                                ].map(({ service, label, icon, conn, color }) => {
                                    const isPanel = row.activePanel === service;
                                    return (
                                        <button key={service}
                                            onClick={() => setRow({ activePanel: isPanel ? "none" : service as Panel, status: "idle", error: "" })}
                                            className={`p-2.5 rounded-xl text-left transition-all hover:border-white/15 cursor-pointer`}
                                            style={{ background: isPanel ? `${color}10` : "rgba(255,255,255,0.03)", border: `1px solid ${isPanel ? `${color}30` : "rgba(255,255,255,0.07)"}` }}>
                                            <div className="flex items-center justify-between mb-1">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-sm">{icon}</span>
                                                    <div className={`w-1.5 h-1.5 rounded-full ${conn?.connected ? "bg-emerald-400 animate-pulse" : "bg-zinc-700"}`} />
                                                </div>
                                                <ChevronDown className={`w-3 h-3 text-zinc-600 transition-transform ${isPanel ? "rotate-180" : ""}`} />
                                            </div>
                                            <p className="text-white text-[9px] font-black leading-tight">{label}</p>
                                            {conn?.connected ? (
                                                <p className="text-emerald-400 text-[7px] font-bold truncate mt-0.5">{conn.accountName || "Conectado ✓"}</p>
                                            ) : (
                                                <p className="text-zinc-600 text-[7px] mt-0.5">{t.clickToConnect}</p>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* META config panel */}
                            <AnimatePresence>
                                {row.activePanel === "meta" && (
                                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                                        className="rounded-xl p-4 space-y-3" style={{ background: "#1877f208", border: "1px solid #1877f220" }}>
                                        <div className="flex items-center gap-2">
                                            <span className="text-base">📘</span>
                                            <p className="text-white font-black text-xs">Meta Ads — {client.name}</p>
                                            <a href="https://developers.facebook.com/tools/explorer/" target="_blank" rel="noopener noreferrer"
                                                className="ml-auto text-[8px] text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1">
                                                Graph Explorer <ExternalLink className="w-2.5 h-2.5" />
                                            </a>
                                        </div>
                                        <div className="p-3 mb-2 rounded-xl" style={{ border: "1px solid rgba(24,119,242,0.15)", background: "rgba(24,119,242,0.03)" }}>
                                            <p className="text-[10px] font-black text-[#1877f2] flex items-center gap-2 mb-1">
                                                <CheckCircle className="w-3 h-3" />
                                                Global OAuth Configurado
                                            </p>
                                            <p className="text-[9px] text-zinc-400 font-mono">
                                                Usa el Manager Token de la agencia
                                            </p>
                                        </div>

                                        {/* Account ID row */}
                                        <div className="flex gap-2 items-center">
                                            <div className="flex-grow relative">
                                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                    <span className="text-zinc-500 text-xs font-mono">act_</span>
                                                </div>
                                                <input
                                                    value={row.metaAccountId?.replace(/^act_/, '')}
                                                    onChange={e => setRow(client.id, { metaAccountId: 'act_' + e.target.value.replace(/^act_/, '') })}
                                                    placeholder={lang === "es" ? "123456789" : "123456789"}
                                                    className="w-full pl-10 pr-3 py-2 rounded-xl text-white text-xs font-mono focus:outline-none placeholder:text-zinc-700"
                                                    style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }} />
                                            </div>
                                            <button onClick={() => {
                                                const token = (workspace.platformTokens as any)?.meta;
                                                const accId = row.metaAccountId;
                                                if (!token || !accId) return;
                                                handleMetaSync(client, { id: accId, name: accId }, workspace);
                                            }} disabled={!row.metaAccountId || row.status === "syncing"}
                                                className="px-4 py-2 rounded-xl text-xs font-black text-white disabled:opacity-40 flex items-center gap-1.5 whitespace-nowrap"
                                                style={{ background: "#1877f2" }}>
                                                {row.status === "syncing"
                                                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                    : <CheckCircle className="w-3.5 h-3.5" />}
                                                {t.connectId}
                                            </button>
                                            <button onClick={() => handleMetaConnect(client, workspace)} disabled={row.status === "fetching_accounts"}
                                                className="px-3 py-2 rounded-xl text-xs font-black text-white disabled:opacity-40 flex items-center gap-1.5 whitespace-nowrap transition-colors"
                                                style={{ background: "rgba(24,119,242,0.15)", color: "#1877f2" }} title={t.findAccounts}>
                                                {row.status === "fetching_accounts"
                                                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                    : <Search className="w-3.5 h-3.5" />}
                                            </button>
                                        </div>

                                        {row.error && row.activePanel === "meta" && (
                                            <p className="text-red-400 text-[9px]">⚠ {row.error}</p>
                                        )}

                                        {/* Ad accounts list */}
                                        {row.accounts.length > 0 && (
                                            <div>
                                                <p className="text-[8px] text-zinc-500 font-black uppercase tracking-widest mb-1.5">
                                                    {row.accounts.length} {t.availableAccounts}
                                                </p>
                                                <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                                                    {row.accounts.map((acc: any) => (
                                                        <button key={acc.id} onClick={() => handleMetaSync(client, acc, workspace)} disabled={row.status === "syncing"}
                                                            className="w-full flex items-center justify-between p-2 rounded-lg text-left hover:bg-white/5 transition-all"
                                                            style={{ border: "1px solid rgba(255,255,255,0.06)" }}>
                                                            <div>
                                                                <p className="text-white text-[10px] font-black">{acc.name}</p>
                                                                <p className="text-zinc-600 text-[8px]">ID: {acc.account_id} · {acc.currency}</p>
                                                            </div>
                                                            {row.status === "syncing" ? <Loader2 className="w-3 h-3 animate-spin text-blue-400" />
                                                                : <span className="text-[8px] text-blue-400 font-black">{lang === "es" ? "Sync →" : "Sync →"}</span>}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        {row.status === "synced" && row.syncedData?.platform === "meta" && (
                                            <p className="text-emerald-400 text-[9px] font-black">✓ {t.dataSyncedCorrectly}</p>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* GOOGLE config panel */}
                            <AnimatePresence>
                                {row.activePanel === "google" && (
                                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                                        className="rounded-xl p-4 space-y-3" style={{ background: "#4285f408", border: "1px solid #4285f420" }}>
                                        <div className="flex items-center gap-2">
                                            <span className="text-base">🔍</span>
                                            <p className="text-white font-black text-xs">Google Ads — {client.name}</p>
                                            <a href="https://developers.google.com/oauthplayground" target="_blank" rel="noopener noreferrer"
                                                className="ml-auto text-[8px] text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1">
                                                OAuth Playground <ExternalLink className="w-2.5 h-2.5" />
                                            </a>
                                        </div>
                                        <div className="flex items-center justify-end">
                                            <button onClick={() => setRow({ showSecrets: !row.showSecrets })} className="text-[8px] text-zinc-600 hover:text-white flex items-center gap-1">
                                                {row.showSecrets ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />} {row.showSecrets ? t.hideLabel : t.showLabel}
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            {[
                                                { key: "developerToken", label: "Developer Token", ph: "ABcDe..." },
                                                { key: "clientId", label: "OAuth Client ID", ph: "123.apps.googleusercontent.com" },
                                                { key: "clientSecret", label: "Client Secret", ph: "GOCSPX-..." },
                                                { key: "refreshToken", label: "Refresh Token", ph: "1//0e..." },
                                                { key: "managerAccountId", label: lang === "es" ? "MCC Account ID (cliente)" : "MCC Account ID (client)", ph: "123-456-7890" },
                                            ].map(f => (
                                                <div key={f.key}>
                                                    <label className="text-[7px] text-zinc-600 font-bold block mb-1">{f.label}</label>
                                                    <input type={row.showSecrets ? "text" : "password"}
                                                        value={row.googleCreds[f.key as keyof typeof row.googleCreds]}
                                                        onChange={e => setRow({ googleCreds: { ...row.googleCreds, [f.key]: e.target.value } })}
                                                        placeholder={f.ph}
                                                        className="w-full px-2.5 py-1.5 rounded-lg text-white text-[10px] font-mono focus:outline-none placeholder:text-zinc-800"
                                                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                                                </div>
                                            ))}
                                        </div>
                                        {row.error && row.activePanel === "google" && (
                                            <p className="text-red-400 text-[9px]">⚠ {row.error}</p>
                                        )}
                                        <button onClick={() => handleGoogleConnect(client)} disabled={row.status === "validating"}
                                            className="w-full py-2 rounded-xl text-xs font-black text-white flex items-center justify-center gap-2 disabled:opacity-40"
                                            style={{ background: "#4285f4" }}>
                                            {row.status === "validating" ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                                            {t.validateAndFindAccounts}
                                        </button>
                                        {row.accounts.length > 0 && (
                                            <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                                                {row.accounts.map((acc: any) => (
                                                    <button key={acc.id} onClick={() => handleGoogleSync(client, acc)} disabled={row.status === "syncing"}
                                                        className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-white/5 transition-all"
                                                        style={{ border: "1px solid rgba(255,255,255,0.06)" }}>
                                                        <div>
                                                            <p className="text-white text-[10px] font-black">{acc.name}</p>
                                                            <p className="text-zinc-600 text-[8px]">ID: {acc.id}</p>
                                                        </div>
                                                        {row.status === "syncing" ? <Loader2 className="w-3 h-3 animate-spin text-blue-400" />
                                                            : <span className="text-[8px] text-blue-400 font-black">Sync →</span>}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        {row.status === "synced" && row.syncedData?.platform === "google" && (
                                            <p className="text-emerald-400 text-[9px] font-black">✓ Google Ads sincronizado correctamente</p>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            {/* TIKTOK config panel */}
                            <AnimatePresence>
                                {row.activePanel === "tiktok" && (
                                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                                        className="rounded-xl p-4 space-y-3" style={{ background: "#ff005008", border: "1px solid #ff005025" }}>
                                        <div className="flex items-center gap-2">
                                            <span className="text-base">🎵</span>
                                            <p className="text-white font-black text-xs">TikTok Ads — {client.name}</p>
                                            <a href="https://business-api.tiktok.com/portal/" target="_blank" rel="noopener noreferrer"
                                                className="ml-auto text-[8px] text-pink-400 hover:text-pink-300 transition-colors flex items-center gap-1">
                                                TikTok Business <ExternalLink className="w-2.5 h-2.5" />
                                            </a>
                                        </div>
                                        <div className="p-3 mb-2 rounded-xl" style={{ border: "1px solid rgba(255,0,80,0.15)", background: "rgba(255,0,80,0.03)" }}>
                                            <p className="text-[10px] font-black text-[#ff0050] flex items-center gap-2 mb-1">
                                                <CheckCircle className="w-3 h-3" />
                                                Global OAuth Configurado
                                            </p>
                                            <p className="text-[9px] text-zinc-400 font-mono">
                                                Usa el Access Token del Business Center
                                            </p>
                                        </div>
                                        {/* TikTok account ID */}
                                        <div className="flex gap-2 items-center">
                                            <div className="flex-grow">
                                                <input
                                                    value={row.tiktokAccountId}
                                                    onChange={e => setRow(client.id, { tiktokAccountId: e.target.value })}
                                                    placeholder={lang === "es" ? "Ad Account ID (7123456789...)" : "Ad Account ID (7123456789...)"}
                                                    className="w-full px-3 py-2 rounded-xl text-white text-xs font-mono focus:outline-none placeholder:text-zinc-700"
                                                    style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }} />
                                            </div>
                                            <button 
                                                onClick={async () => {
                                                    const token = workspace.platformTokens?.tiktok;
                                                    if (!token || !row.tiktokAccountId) return;
                                                    setRow(client.id, { status: "syncing" });
                                                    try {
                                                        const res = await axios.post(`${KERNEL}/api/integrations/tiktok/sync`, {
                                                            access_token: token, advertiser_id: row.tiktokAccountId, days: 30
                                                        });
                                                        await syncClientWithApi({ ...client, apiConnections: [...client.apiConnections.filter(a => a.service !== "tiktok"), { service: "tiktok", connected: true, accountId: row.tiktokAccountId }] }, workspace);
                                                        setRow(client.id, { status: "synced", syncedData: { ...res.data, platform: "tiktok", account: { name: row.tiktokAccountId } } });
                                                    } catch (err: any) {
                                                        setRow(client.id, { status: "error", error: err.response?.data?.detail || "Error sincronizando TikTok" });
                                                    }
                                                }} 
                                                disabled={!row.tiktokAccountId || row.status === "syncing"}
                                                className="px-4 py-2 rounded-xl text-xs font-black text-white disabled:opacity-40 flex items-center gap-1.5 whitespace-nowrap"
                                                style={{ background: "#ff0050" }}>
                                                {row.status === "syncing"
                                                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                    : <CheckCircle className="w-3.5 h-3.5" />}
                                                {t.connectId}
                                            </button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* YOUTUBE config panel */}
                            <AnimatePresence>
                                {row.activePanel === "youtube" && (
                                    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                                        className="rounded-xl p-4 space-y-3" style={{ background: "#ff000008", border: "1px solid #ff000025" }}>
                                        <div className="flex items-center gap-2">
                                            <span className="text-base">▶️</span>
                                            <p className="text-white font-black text-xs">YouTube Analytics — {client.name}</p>
                                            <a href="https://developers.google.com/oauthplayground" target="_blank" rel="noopener noreferrer"
                                                className="ml-auto text-[8px] text-red-400 hover:text-red-300 transition-colors flex items-center gap-1">
                                                OAuth Playground <ExternalLink className="w-2.5 h-2.5" />
                                            </a>
                                        </div>
                                        <div className="p-2.5 rounded-lg text-[9px] text-zinc-500" style={{ background: "rgba(255,0,0,0.05)" }}>
                                            {lang === "es" ? "OAuth Access Token con alcance: youtube.readonly, yt-analytics.readonly" : "OAuth Access Token with scopes: youtube.readonly, yt-analytics.readonly"}
                                        </div>
                                        <div className="flex gap-2">
                                            <div className="relative flex-grow">
                                                <input type={row.showSecrets ? "text" : "password"}
                                                    value={row.youtubeToken}
                                                    onChange={e => setRow({ youtubeToken: e.target.value })}
                                                    placeholder="ya29.xxxx..."
                                                    className="w-full px-3 py-2 rounded-xl text-white text-xs font-mono focus:outline-none pr-8 placeholder:text-zinc-700"
                                                    style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }} />
                                                <button onClick={() => setRow({ showSecrets: !row.showSecrets })} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-600">
                                                    {row.showSecrets ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                                </button>
                                            </div>
                                            <button
                                                onClick={async () => {
                                                    if (!row.youtubeToken.trim()) return;
                                                    setRow({ status: "validating", error: "" });
                                                    try {
                                                        const res = await axios.post(`${KERNEL}/api/integrations/youtube/channels`, { access_token: row.youtubeToken });
                                                        setRow({ accounts: res.data.channels || [], status: "idle" });
                                                    } catch (err: any) {
                                                        setRow({ status: "error", error: err.response?.data?.detail || "Error YouTube" });
                                                    }
                                                }}
                                                disabled={!row.youtubeToken || row.status === "validating"}
                                                className="px-3 py-2 rounded-xl text-xs font-black text-white disabled:opacity-40 flex items-center gap-1.5"
                                                style={{ background: "#ff0000" }}>
                                                {row.status === "validating" ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3 h-3" />}
                                                {t.validate}
                                            </button>
                                        </div>
                                        {row.error && row.activePanel === "youtube" && (
                                            <p className="text-red-400 text-[9px]">⚠ {row.error}</p>
                                        )}
                                        {row.accounts.length > 0 && (
                                            <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                                                {row.accounts.map((ch: any) => (
                                                    <button key={ch.id}
                                                        onClick={async () => {
                                                            setRow({ status: "syncing" });
                                                            try {
                                                                const res = await axios.post(`${KERNEL}/api/integrations/youtube/sync`, { access_token: row.youtubeToken, channel_id: ch.id, days: 30 });
                                                                setRow({ status: "synced", syncedData: { ...res.data, platform: "youtube", account: ch } });
                                                            } catch (err: any) {
                                                                setRow({ status: "error", error: err.response?.data?.detail || "Error sync YouTube" });
                                                            }
                                                        }}
                                                        disabled={row.status === "syncing"}
                                                        className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-white/5 transition-all"
                                                        style={{ border: "1px solid rgba(255,255,255,0.06)" }}>
                                                        <div className="flex items-center gap-2">
                                                            {ch.thumbnail && <img src={ch.thumbnail} alt={ch.name} className="w-6 h-6 rounded-full object-cover" />}
                                                            <div>
                                                                <p className="text-white text-[10px] font-black">{ch.name}</p>
                                                                <p className="text-zinc-600 text-[8px]">{Number(ch.subscribers || 0).toLocaleString()} subs · {ch.video_count} videos</p>
                                                            </div>
                                                        </div>
                                                        {row.status === "syncing" ? <Loader2 className="w-3 h-3 animate-spin text-red-400" />
                                                            : <span className="text-[8px] text-red-400 font-black">Sync →</span>}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

// ─── Add Client Modal (add client to existing agency) ───
function AddClientModal({ workspace, onClose, lang, t }: any) {
    const { addClient, syncClientWithApi } = useWorkspace();
    const [name, setName] = useState("");
    const [industry, setIndustry] = useState("");
    const [budget, setBudget] = useState("");
    const [description, setDescription] = useState("");
    const [color, setColor] = useState("#8b5cf6");
    const [secondaryColor, setSecondaryColor] = useState("#000000");
    const [targetRoas, setTargetRoas] = useState("4.0");
    const [targetCpa, setTargetCpa] = useState("50");
    const [saving, setSaving] = useState(false);

    const handleCreate = async () => {
        if (!name.trim()) return;
        setSaving(true);
        await new Promise(r => setTimeout(r, 1000));

        const newClient: ClientProfile = {
            id: Date.now(), key: name.toLowerCase().replace(/\s+/g, "-"), name, industry: industry || "Digital",
            logo: "/assets/techpro/ad_01.jpg", color, secondaryColor,
            website: "", monthlyBudget: parseInt(budget) || 3000, description: description || name,
            platforms: ["Meta", "Instagram"],
            apiConnections: [
                { service: "meta", connected: false },
                { service: "google", connected: false },
                { service: "tiktok", connected: false },
                { service: "youtube", connected: false },
            ],
            kpiConfig: { targetRoas: parseFloat(targetRoas) || 4.0, targetCpa: parseFloat(targetCpa) || 50, maxDailySpend: 300, monthlyBudgetCap: parseInt(budget) || 3000, minCtr: 1.5, maxCpm: 10, freqCap: 4, scaleRoasTrigger: 4.5 },
            metrics: { roas: 0, dailySpend: 0, cpa: 0, ctr: 0, cpm: 0, frequency: 0, conversions: 0, revenue: 0, impressions: 0, clicks: 0, weeklyChange: { roas: 0, cpa: 0, ctr: 0, spend: 0 }, chartData: [] },
            campaigns: [], 
            topAssets: [], 
            contentGrid: [], 
            copyHistory: [], 
            brandAssets: { logos: [], fonts: ["Geist Sans"], colors: [color, secondaryColor] },
            drafts: [],
            nextActions: [
                { priority: "high", type: "platform", title: "Conectar Meta Ads", description: "Conecta tu cuenta de Meta Ads para comenzar.", expectedImpact: "Datos reales en el dashboard" },
            ]
        };

        addClient(workspace.id, newClient);
        setSaving(false);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-black/80 backdrop-blur-xl" onClick={onClose} />
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="relative w-full max-w-sm rounded-2xl p-6 space-y-4"
                style={{ background: "rgba(10,10,14,0.98)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <p className="text-white font-black text-lg">{t.newClientIn.replace("{name}", workspace.name)}</p>
                {[
                    { label: t.clientName, value: name, set: setName, ph: "Ej: Mi Restaurante" },
                    { label: t.industry, value: industry, set: setIndustry, ph: "E-commerce, SaaS..." },
                    { label: t.monthlyBudget$, value: budget, set: setBudget, ph: "3000" },
                ].map(f => (
                    <div key={f.label}>
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">{f.label}</label>
                        <input value={f.value} onChange={e => f.set(e.target.value)} placeholder={f.ph}
                            className="w-full px-4 py-2.5 rounded-xl text-white text-sm focus:outline-none placeholder:text-zinc-700"
                            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                    </div>
                ))}

                <div className="grid grid-cols-2 gap-4">
                    {[
                        { label: t.targetRoas, value: targetRoas, set: setTargetRoas, ph: "4.0" },
                        { label: t.targetCpa$, value: targetCpa, set: setTargetCpa, ph: "50" },
                    ].map(f => (
                        <div key={f.label}>
                            <label className="block text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-1">{f.label}</label>
                            <input value={f.value} onChange={e => f.set(e.target.value)} placeholder={f.ph}
                                className="w-full px-4 py-2.5 rounded-xl text-white text-sm focus:outline-none placeholder:text-zinc-700"
                                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                        </div>
                    ))}
                </div>
                
                <div>
                    <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">
                        {t.brandDna}
                    </label>
                    <textarea value={description} onChange={e => setDescription(e.target.value)}
                        placeholder={t.brandDnaPh}
                        className="w-full px-4 py-2.5 rounded-xl text-white text-xs focus:outline-none placeholder:text-zinc-700 h-20 resize-none"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">
                            {t.primaryColor}
                        </label>
                        <div className="flex gap-2">
                            <input type="color" value={color} onChange={e => setColor(e.target.value)} className="w-8 h-8 rounded-lg bg-transparent border-none cursor-pointer" />
                            <input value={color} onChange={e => setColor(e.target.value)} className="flex-grow px-3 py-1.5 rounded-lg text-white text-[10px] font-mono" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                        </div>
                    </div>
                    <div>
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-1">
                            {t.accentSecondary}
                        </label>
                        <div className="flex gap-2">
                            <input type="color" value={secondaryColor} onChange={e => setSecondaryColor(e.target.value)} className="w-8 h-8 rounded-lg bg-transparent border-none cursor-pointer" />
                            <input value={secondaryColor} onChange={e => setSecondaryColor(e.target.value)} className="flex-grow px-3 py-1.5 rounded-lg text-white text-[10px] font-mono" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                        </div>
                    </div>
                </div>
                <div className="flex gap-3 pt-1">
                    <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-black text-zinc-500 border border-white/8">
                        {t.cancel}
                    </button>
                    <button onClick={handleCreate} disabled={!name || saving}
                        className="flex-1 py-2.5 rounded-xl text-sm font-black text-white disabled:opacity-40"
                        style={{ background: "linear-gradient(135deg,#7c3aed,#8b5cf6)" }}>
                        {saving ? t.creating : t.createClient}
                    </button>
                </div>
            </motion.div>
        </div>
    );
}
