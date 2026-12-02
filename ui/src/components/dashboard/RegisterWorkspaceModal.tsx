"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkspace, Workspace, ClientProfile, ApiConnection } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import { X, Building2, Users, Loader2, CheckCircle, ExternalLink, Sparkles, Copy, Search, Circle } from "lucide-react";
import axios from "axios";

const KERNEL = "";

const INDUSTRIES = [
    "E-commerce", "SaaS", "Restauración & Food", "Real Estate", "Fitness & Wellness",
    "Moda & Lifestyle", "Fintech", "Salud & Belleza", "Educación", "Turismo", "Otro"
];

const MOCK_ACCOUNTS: Record<string, { id: string, name: string }[]> = {
    meta: [
        { id: "act_eco_99", name: "EcoStyle Apparel" },
        { id: "act_tp_11", name: "TechPro Software" },
        { id: "act_lh_55", name: "Local Hero Cafe" }
    ],
    google: [
        { id: "act_eco_99", name: "EcoStyle Apparel" },
        { id: "act_tp_11", name: "TechPro Software" },
        { id: "act_lh_55", name: "Local Hero Cafe" }
    ],
    tiktok: [
        { id: "act_eco_99", name: "EcoStyle Apparel" },
        { id: "act_tp_11", name: "TechPro Software" },
        { id: "act_lh_55", name: "Local Hero Cafe" }
    ]
};

export function RegisterWorkspaceModal({ onClose }: { onClose: (ws?: Workspace) => void }) {
    const { t, lang } = useLang();
    const { addWorkspace, syncClientWithApi, workspaces } = useWorkspace();
    
    const [type, setType] = useState<"solo" | "agency">("agency");
    const [name, setName] = useState("");
    const [industry, setIndustry] = useState("");
    const [apiTokens, setApiTokens] = useState<Record<string, string>>({ meta: "", google: "", tiktok: "" });
    const [apiAccountIds, setApiAccountIds] = useState<Record<string, string[]>>({ meta: [], google: [], tiktok: [] });
    const [budget, setBudget] = useState("3000");
    const [targetRoas, setTargetRoas] = useState("4.0");
    const [targetCpa, setTargetCpa] = useState("50");
    const [saving, setSaving] = useState(false);
    const [searchingPlatform, setSearchingPlatform] = useState<string | null>(null);
    const [discoveredAccounts, setDiscoveredAccounts] = useState<Record<string, {id: string, name: string}[]>>({});
    const [enabledPlatforms, setEnabledPlatforms] = useState<Record<string, boolean>>({ meta: true, google: true, tiktok: true });
    
    const togglePlatform = (platform: string) => {
        setEnabledPlatforms(prev => ({ ...prev, [platform]: !prev[platform] }));
    };

    const toggleAccountId = (platform: string, id: string) => {
        setApiAccountIds(prev => {
            const current = prev[platform] || [];
            if (current.includes(id)) return { ...prev, [platform]: current.filter(x => x !== id) };
            return { ...prev, [platform]: [...current, id] };
        });
    };

    const handleSelectAll = (platform: string) => {
        if (!discoveredAccounts[platform]) return;
        setApiAccountIds(prev => ({ 
            ...prev, 
            [platform]: discoveredAccounts[platform].map(a => a.id) 
        }));
    };
    
    const handleCopyDemo = (platform: "meta" | "google" | "tiktok", token: string, accId: string) => {
        setApiTokens(prev => ({ ...prev, [platform]: token }));
        setApiAccountIds(prev => ({ ...prev, [platform]: [accId] }));
    };

    const handleSearchAccounts = async (platform: string) => {
        if (!apiTokens[platform]) {
            alert(lang === "es" ? "Por favor ingresa primero el OAuth Token de la Agencia" : "Please enter the Agency OAuth Token first");
            return;
        }
        setSearchingPlatform(platform);
        try {
            let endpoint = "";
            let payload = {};
            if (apiTokens[platform].includes("DEMO")) {
                endpoint = `${KERNEL}/api/demo/${platform}/accounts`;
                payload = {}; 
            } else if (platform === "meta") {
                endpoint = `${KERNEL}/api/integrations/meta/accounts`;
                payload = { access_token: apiTokens[platform] };
            } else if (platform === "google") {
                endpoint = `${KERNEL}/api/integrations/google/accounts`;
                payload = { developer_token: apiTokens[platform], client_id: "demo", client_secret: "demo", refresh_token: apiTokens[platform] };
            } else if (platform === "tiktok") {
                endpoint = `${KERNEL}/api/integrations/tiktok/accounts`;
                payload = { access_token: apiTokens[platform] };
            } else {
                setDiscoveredAccounts(prev => ({ ...prev, [platform]: MOCK_ACCOUNTS[platform] }));
                setSearchingPlatform(null);
                return;
            }

            const res = await axios.post(endpoint, payload);
            const rawAccounts = res.data.accounts || [];
            // Map common format
            const mappedAccounts = rawAccounts.map((a: any) => ({
                id: a.id || a.account_id || a.customer_id,
                name: a.name || `Account ${a.id || a.account_id || a.customer_id}`
            }));
            
            if (mappedAccounts.length > 0) {
                setDiscoveredAccounts(prev => ({ ...prev, [platform]: mappedAccounts }));
            } else {
                alert(lang === "es" ? "No se encontraron cuentas con ese token." : "No accounts found with that token.");
                if (apiTokens[platform].includes("DEMO")) {
                   setDiscoveredAccounts(prev => ({ ...prev, [platform]: MOCK_ACCOUNTS[platform] }));
                }
            }
        } catch (err: any) {
            console.error("Error fetching accounts:", err);
            const msg = err.response?.data?.detail || err.message || "Error al conectar";
            alert(`Error (${platform}): ${msg}`);
            if (apiTokens[platform].includes("DEMO")) {
                setDiscoveredAccounts(prev => ({ ...prev, [platform]: MOCK_ACCOUNTS[platform] }));
            } else {
                setDiscoveredAccounts(prev => ({ ...prev, [platform]: [] }));
            }
        } finally {
            setSearchingPlatform(null);
        }
    };

    const handleCreate = async () => {
        if (!name.trim()) return;

        // Prevent duplicate workspaces with the same name
        if (workspaces.some(w => w.name.toLowerCase() === name.trim().toLowerCase())) {
            alert(lang === "es" ? "Ya existe una empresa con ese nombre. Edítala desde el dashboard." : "A workspace with that name already exists.");
            return;
        }

        setSaving(true);

        const colors = ["#10b981", "#8b5cf6", "#f59e0b", "#06b6d4", "#ec4899"];
        const getColor = (i: number) => colors[i % colors.length];
        
        const resolveToken = (platform: string) => apiTokens[platform]?.trim() || "DEMO_TOKEN";

        // Logic to group accounts by name into clients
        const clientsMap: Record<string, ApiConnection[]> = {};
        
        Object.entries(apiAccountIds).forEach(([platform, ids]) => {
            if (!enabledPlatforms[platform]) return;
            ids.forEach(id => {
                // Find name from discovered or use generic
                const found = discoveredAccounts[platform]?.find(a => a.id === id);
                const clientName = found ? found.name : `${name} - ${id}`;
                
                if (!clientsMap[clientName]) clientsMap[clientName] = [];
                clientsMap[clientName].push({ 
                    service: platform as any, 
                    connected: true, 
                    accountId: id 
                });
            });
        });

        // If no clients were explicitly selected via search, add at least the primary one from manual input if it was enabled
        if (Object.keys(clientsMap).length === 0) {
            ["meta", "google", "tiktok"].forEach(p => {
                if (enabledPlatforms[p]) {
                   if (!clientsMap[name]) clientsMap[name] = [];
                   clientsMap[name].push({ service: p as any, connected: true, accountId: "act_eco_99" });
                }
            });
        }

        const newClients: ClientProfile[] = Object.entries(clientsMap).map(([cName, conns], idx) => ({
            id: Date.now() + idx,
            key: cName.toLowerCase().replace(/\s+/g, "-") + "-" + idx,
            name: cName,
            industry: industry || "Digital",
            logo: "/assets/ecostyle/ad_02.jpg",
            color: getColor(idx),
            secondaryColor: "#000",
            website: "misitio.com",
            monthlyBudget: parseInt(budget) || 3000,
            description: cName,
            platforms: conns.map(c => c.service === 'meta' ? 'Meta' : c.service === 'google' ? 'Google' : 'TikTok'),
            apiConnections: conns,
            kpiConfig: { targetRoas: parseFloat(targetRoas) || 4.0, targetCpa: parseFloat(targetCpa) || 50, maxDailySpend: 500, monthlyBudgetCap: parseInt(budget) || 5000, minCtr: 1.5, maxCpm: 10, freqCap: 4, scaleRoasTrigger: 5.0 },
            metrics: { roas: 0, dailySpend: 0, cpa: 0, ctr: 0, cpm: 0, frequency: 0, conversions: 0, revenue: 0, impressions: 0, clicks: 0, weeklyChange: { roas: 0, cpa: 0, ctr: 0, spend: 0 }, chartData: [] },
            campaigns: [],
            topAssets: [],
            contentGrid: [],
            copyHistory: [],
            drafts: [],
            nextActions: [],
            brandAssets: { logos: [], fonts: [], colors: [getColor(idx), "#000", "#fff"] }
        }));

        const newWorkspace: Workspace = {
            id: `ws-${Date.now()}`,
            type,
            name,
            ownerName: "Owner",
            logo: "/assets/ecostyle/ad_02.jpg",
            color: getColor(0),
            clients: newClients,
            platformTokens: {
                meta:    enabledPlatforms.meta ? resolveToken("meta") : "",
                google:  enabledPlatforms.google ? resolveToken("google") : "",
                tiktok:  enabledPlatforms.tiktok ? resolveToken("tiktok") : "",
                youtube: "DEMO_TOKEN",
            },
        };

        // Step 1: Add the workspace first (with empty metrics)
        addWorkspace(newWorkspace);
        let syncedWorkspace = { ...newWorkspace, clients: [] as ClientProfile[] };
        
        // Step 2: Vault tokens securely first (V10 Pro)
        for (const [platform, token] of Object.entries(apiTokens)) {
            if (token && !token.includes("DEMO") && enabledPlatforms[platform]) {
                try {
                    await axios.post(`${KERNEL}/api/v10/vault/token`, {
                        platform,
                        token,
                        project_id: 1, // Simplified for now, should ideally be the new workspace/project id
                        account_id: apiAccountIds[platform]?.[0]
                    });
                } catch (vErr) {
                    console.error(`[V10 VAULT] Failed to vault ${platform} token:`, vErr);
                }
            }
        }

        // Step 3: Call APIs to extract data and sync into the workspace
        let syncErrors = 0;
        for (const client of newClients) {
            const updatedClient = await syncClientWithApi(client, newWorkspace);
            if (!updatedClient) {
                syncErrors++;
                syncedWorkspace.clients.push(client);
            } else {
                syncedWorkspace.clients.push(updatedClient);
            }
        }
        
        setSaving(false);

        if (syncErrors > 0) {
            console.warn(`[register] ${syncErrors} client(s) failed to sync. Workspace was created, data can be retried from the dashboard.`);
        }

        // Pass the created and updated workspace so the caller activates the populated data
        onClose(syncedWorkspace);

    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-black/80 backdrop-blur-xl" onClick={() => onClose()} />

            <motion.div initial={{ opacity: 0, y: 32, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[2rem]"
                style={{ background: "rgba(10,10,14,0.98)", border: "1px solid rgba(255,255,255,0.08)" }}>

                {/* Header */}
                <div className="sticky top-0 z-10 flex items-center justify-between p-6 border-b border-white/5 bg-[#0a0a0e]/95 backdrop-blur">
                    <div>
                        <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                            {lang === "es" ? "Registrar nueva" : "Register new"}
                        </p>
                        <p className="text-white font-black text-xl tracking-tighter mt-0.5">
                            {lang === "es" ? "Configuración de Agencia & Extracción" : "Agency Setup & Extraction"}
                        </p>
                    </div>
                    <button onClick={() => onClose()} className="p-2 rounded-xl text-zinc-600 hover:text-white hover:bg-white/5 transition-all">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    {/* 1. Tipo de Cuenta y Nombre */}
                    <div className="space-y-4">
                        <div className="flex gap-2">
                            <button onClick={() => setType("agency")}
                                className="flex-1 p-3 rounded-xl flex items-center gap-2 justify-center transition-all border"
                                style={{ background: type === "agency" ? "rgba(139,92,246,0.1)" : "transparent", borderColor: type === "agency" ? "#8b5cf6" : "rgba(255,255,255,0.1)" }}>
                                <Users className="w-4 h-4 text-purple-400" />
                                <span className="text-white text-xs font-black">{t.agency}</span>
                            </button>
                            <button onClick={() => setType("solo")}
                                className="flex-1 p-3 rounded-xl flex items-center gap-2 justify-center transition-all border"
                                style={{ background: type === "solo" ? "rgba(16,185,129,0.1)" : "transparent", borderColor: type === "solo" ? "#10b981" : "rgba(255,255,255,0.1)" }}>
                                <Building2 className="w-4 h-4 text-emerald-400" />
                                <span className="text-white text-xs font-black">{t.solo}</span>
                            </button>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5">{lang === "es" ? "Nombre" : "Name"}</label>
                                <input
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    placeholder={lang === "es" ? "Ej: Agencia XYZ" : "Ex: XYZ Agency"}
                                    className="w-full px-4 py-3 rounded-xl text-white text-sm focus:outline-none transition-all"
                                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5">{t.industry}</label>
                                <select
                                    value={industry}
                                    onChange={e => setIndustry(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl text-white text-sm focus:outline-none cursor-pointer"
                                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                                    <option value="" className="bg-zinc-900">{lang === "es" ? "Seleccionar" : "Select"}</option>
                                    {INDUSTRIES.map(i => <option key={i} value={i} className="bg-zinc-900">{i}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            {[
                                { label: lang === "es" ? "Presupuesto ($)" : "Budget ($)", value: budget, set: setBudget, ph: "3000" },
                                { label: lang === "es" ? "ROAS Objetivo" : "Target ROAS", value: targetRoas, set: setTargetRoas, ph: "4.0" },
                                { label: lang === "es" ? "CPA Objetivo ($)" : "Target CPA ($)", value: targetCpa, set: setTargetCpa, ph: "50" },
                            ].map(f => (
                                <div key={f.label}>
                                    <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5">{f.label}</label>
                                    <input value={f.value} onChange={e => f.set(e.target.value)} placeholder={f.ph}
                                        className="w-full px-4 py-3 rounded-xl text-white text-sm focus:outline-none transition-all"
                                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="w-full h-px bg-white/5" />

                    {/* 2. Conexión OAuth de Plataformas */}
                    <div className="space-y-4">
                        <div>
                            <p className="text-white font-black text-sm">{lang === "es" ? "Conexión OAuth de Plataformas" : "Platform OAuth Connection"}</p>
                            <p className="text-zinc-500 text-xs mt-0.5">{lang === "es" ? "Proporciona el OAuth Token (Agencia) para buscar las sub-cuentas, o ingresa el Account ID directamente." : "Provide the OAuth Token (Agency) to find sub-accounts, or enter the Account ID directly."}</p>
                        </div>

                        {[
                            { id: "meta", icon: "📘", title: "Meta Ads", demoToken: "EAAB_DEMO_TOKEN_META_901923", demoId: "act_eco_99" },
                            { id: "google", icon: "🔍", title: "Google Ads", demoToken: "YA29_DEMO_TOKEN_GOOGLE_445", demoId: "act_tp_11" },
                            { id: "tiktok", icon: "🎵", title: "TikTok Ads", demoToken: "TKT_DEMO_TOKEN_889922", demoId: "act_lh_55" }
                        ].map(platform => {
                            const isEnabled = enabledPlatforms[platform.id];
                            return (
                            <div key={platform.id} className={`p-4 rounded-xl border transition-all ${isEnabled ? 'border-white/10' : 'border-white/5 opacity-60'}`} style={{ background: "rgba(255,255,255,0.02)" }}>
                                <div className="flex items-center justify-between mb-3 cursor-pointer select-none" onClick={() => togglePlatform(platform.id)}>
                                    <div className="flex items-center gap-2">
                                        {isEnabled ? <CheckCircle className="w-5 h-5 text-purple-400" /> : <div className="w-5 h-5 rounded-full border border-zinc-600" />}
                                        <span className="text-lg ml-1">{platform.icon}</span>
                                        <p className="text-white font-black text-sm">{platform.title}</p>
                                    </div>
                                    {isEnabled && (
                                        <button onClick={(e) => { e.stopPropagation(); handleCopyDemo(platform.id as "meta" | "google" | "tiktok", platform.demoToken, platform.demoId); }}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 transition-all">
                                            <Copy className="w-3 h-3" />
                                            {lang === "es" ? "PUNTAS DE PRUEBA" : "TEST VALUES"}
                                        </button>
                                    )}
                                </div>
                                {isEnabled && (
                                <div className="grid border-t border-white/5 pt-3 gap-3">
                                    <div className="flex gap-2">
                                        <div className="flex-1">
                                            <label className="text-[10px] text-zinc-500 font-black block mb-1 uppercase">1. OAuth Token {lang === "es" ? "(Agencia)" : "(Agency)"}</label>
                                            <div className="flex gap-2">
                                                <input
                                                    value={apiTokens[platform.id] || ""}
                                                    onChange={e => setApiTokens(prev => ({ ...prev, [platform.id]: e.target.value }))}
                                                    placeholder={`ej. ${platform.demoToken.substring(0, 10)}...`}
                                                    className="w-full px-3 py-2 rounded-lg text-xs font-mono text-white focus:outline-none placeholder:text-zinc-700"
                                                    style={{ background: "rgba(0,0,0,0.2)", border: "1px solid rgba(255,255,255,0.1)" }}
                                                />
                                                <button onClick={(e) => { e.stopPropagation(); handleSearchAccounts(platform.id); }} disabled={searchingPlatform === platform.id || !apiTokens[platform.id]}
                                                    className="px-3 py-2 rounded-lg text-white text-xs font-bold disabled:opacity-40 transition-all flex items-center gap-2 whitespace-nowrap"
                                                    style={{ background: "rgba(255,255,255,0.1)" }}>
                                                    {searchingPlatform === platform.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                                                    {lang === "es" ? "Buscar Cuentas" : "Find Accounts"}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    {/* Account Selection / Manual Input */}
                                    <div className="h-px bg-white/5 w-full my-1"></div>
                                    
                                    <div className="flex-1">
                                        <label className="text-[10px] text-zinc-500 font-black block mb-1 uppercase">2. Account ID {lang === "es" ? "(Cliente Específico)" : "(Specific Client)"}</label>
                                        
                                        {discoveredAccounts[platform.id] ? (
                                            <div className="space-y-3 mt-2">
                                                <div className="flex justify-between items-center px-1">
                                                    <p className="text-[10px] text-zinc-500 font-bold uppercase">{discoveredAccounts[platform.id].length} {lang === "es" ? "Cuentas Encontradas" : "Accounts Found"}</p>
                                                    <button onClick={() => handleSelectAll(platform.id)} className="text-[9px] text-purple-400 hover:text-purple-300 font-black uppercase tracking-wider transition-colors">
                                                        {lang === "es" ? "Seleccionar Todas" : "Select All"}
                                                    </button>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    {discoveredAccounts[platform.id].map(acc => {
                                                        const isSelected = apiAccountIds[platform.id]?.includes(acc.id);
                                                        return (
                                                            <button key={acc.id}
                                                                onClick={() => toggleAccountId(platform.id, acc.id)}
                                                                className="text-left p-2 rounded-lg border transition-all relative overflow-hidden group"
                                                                style={{ 
                                                                    background: isSelected ? "rgba(139,92,246,0.12)" : "rgba(255,255,255,0.02)",
                                                                    borderColor: isSelected ? "#8b5cf6" : "rgba(255,255,255,0.06)"
                                                                }}>
                                                                <div className="flex items-start justify-between">
                                                                    <div className="max-w-[80%]">
                                                                        <p className="text-white text-xs font-black truncate">{acc.name}</p>
                                                                        <p className="text-zinc-500 text-[10px] font-mono truncate">{acc.id}</p>
                                                                    </div>
                                                                    {isSelected && <CheckCircle className="w-3.5 h-3.5 text-purple-400" />}
                                                                </div>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                                <button onClick={() => setDiscoveredAccounts(prev => { const n = {...prev}; delete n[platform.id]; return n; })}
                                                    className="w-full text-[10px] text-zinc-500 hover:text-white p-2 text-center border border-dashed border-white/10 rounded-lg transition-colors">
                                                    {lang === "es" ? "Volver a entrada manual" : "Back to manual input"}
                                                </button>
                                            </div>
                                        ) : (
                                            <input
                                                value={apiAccountIds[platform.id]?.[0] || ""}
                                                onChange={e => setApiAccountIds(prev => ({ ...prev, [platform.id]: [e.target.value] }))}
                                                placeholder={`ej. ${platform.demoId}`}
                                                className="w-full px-3 py-2 rounded-lg text-xs font-mono text-white focus:outline-none placeholder:text-zinc-700"
                                                style={{ background: "rgba(0,0,0,0.2)", border: "1px solid rgba(255,255,255,0.1)" }}
                                            />
                                        )}
                                        <p className="text-[9px] text-zinc-600 mt-1.5">{lang === "es" ? "Usa el buscador arriba para elegir una o varias cuentas." : "Use the search above to select one or multiple accounts."}</p>
                                    </div>
                                </div>
                                )}
                            </div>
                        );})}
                    </div>

                    {/* Creation Button */}
                    <div className="pt-4 flex gap-3">
                        <button onClick={() => onClose()} className="px-6 py-3.5 rounded-xl text-sm font-black text-zinc-400 hover:text-white border border-white/10 transition-all">
                            {t.cancel}
                        </button>
                        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                            onClick={handleCreate} disabled={saving || !name.trim()}
                            className="flex-grow py-3.5 rounded-xl font-black text-sm text-white flex items-center justify-center gap-2 disabled:opacity-50 transition-all"
                            style={{ background: "linear-gradient(135deg, #7c3aed, #8b5cf6)", boxShadow: "0 8px 30px rgba(139,92,246,0.3)" }}>
                            {saving ? (
                                <><Loader2 className="w-5 h-5 animate-spin" /> {lang === "es" ? "Extrayendo información..." : "Extracting data..."}</>
                            ) : (
                                <><Sparkles className="w-5 h-5" /> {lang === "es" ? "Iniciar Extracción y Entrar" : "Start Extraction & Enter"}</>
                            )}
                        </motion.button>
                    </div>

                </div>
            </motion.div>
        </div>
    );
}

