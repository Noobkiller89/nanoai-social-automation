"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type WorkspaceType = "solo" | "agency";

export interface ApiConnection {
    service: "meta" | "google" | "tiktok" | "youtube" | "linkedin" | "twitter" | "whatsapp" | "instagram" | "facebook";
    connected: boolean;
    accountId?: string;      // The client-specific ad account ID
    accountName?: string;
    lastSync?: string;
    currency?: string;
    impressions?: number;
    spend?: number;
    // NOTE: tokens are NOT stored here — they live at the Workspace level (platformTokens)
}

/** Agency-level platform tokens — ONE token per platform manages ALL client accounts */
export interface PlatformTokens {
    meta?: string;     // Meta Business Manager token
    google?: string;   // Google Ads MCC / refresh token
    tiktok?: string;   // TikTok Business Center token
    youtube?: string;  // YouTube OAuth token
    linkedin?: string;
}

export interface Post {
    id: string;
    date: string;
    platform: string;
    type: "Reel" | "Story" | "Carousel" | "Image" | "Video" | "Post" | "Short";
    status: "published" | "scheduled" | "draft";
    title: string;
    copy: string;
    image: string;
    time: string;
    metrics: {
        reach: number;
        impressions: number;
        engagements: number;
        clicks: number;
        conversions: number;
        ctr: number;
        roas: number;
        cost?: number;
        likes?: number;
        comments?: number;
        shares?: number;
        saves?: number;
        video_views?: number;
    };
    aiSuggestion?: string;
    feedback?: string;
    network_id?: string;
    api_payload?: any;
}

export interface HistoricalCampaign {
    id: string;
    name: string;
    platform: string;
    status: "active" | "paused" | "scheduled" | "completed";
    budget: number;
    spend: number;
    roas: number;
    cpa: number;
    cpc?: number;
    cpm?: number;
    ctr: number;
    impressions: number;
    conversions: number;
    revenue: number;
    startDate: string;
    endDate: string;
    updatedAt?: string;
    objective: "sales" | "leads" | "traffic" | "branding";
    assets: { image: string; format: string; roas?: number }[];
    dailyData: { day: string; spend: number; revenue: number; roas: number }[];
    posts: Post[];
    aiRecommendation?: string;
    strategies?: {
        title: string;
        description: string;
        impact: "high" | "medium" | "low";
        status: "suggested" | "applied" | "discarded";
        type: "scaling" | "creative" | "audience" | "budget";
    }[];
    adSets?: {
        id: string;
        name: string;
        status: "active" | "paused" | "scheduled" | "completed";
        budget: number;
        spend: number;
        roas: number;
        cpa: number;
        ctr: number;
        conversions: number;
        startDate: string;
        endDate: string;
        updatedAt?: string;
        objective: string;
        audience: any;
        platforms: {
            platform: string;
            status: string;
            spend: number;
            budget: number;
            creatives: {
                id: string;
                name: string;
                image: string;
                format: "Video" | "Image" | "Carousel" | "Story" | "Reel" | "Text Ad" | "UGC";
                status: "active" | "paused" | "testing" | "approved";
                roas: number;
                ctr: number;
                spend: number;
                conversions: number;
                impressions: number;
                cpa?: number;
                clicks: number;
                headline: string;
                bodyCopy: string;
                cta: string;
                accountId: string;
                platform?: string;
                campaignName?: string;
                socialProof: {
                    likes: number;
                    comments: number;
                    shares: number;
                    saves: number;
                };
                feedback?: string;
                startDate?: string;
                updatedAt?: string;
            }[];
        }[];
    }[];
}

export interface ClientProfile {
    id: number;
    key: string;
    name: string;
    industry: string;
    logo: string;
    color: string;
    secondaryColor: string;
    website: string;
    monthlyBudget: number;
    description: string;
    platforms: string[];
    apiConnections: ApiConnection[];
    kpiConfig: {
        targetRoas: number;
        targetCpa: number;
        maxDailySpend: number;
        monthlyBudgetCap: number;
        minCtr: number;
        maxCpm: number;
        freqCap: number;
        scaleRoasTrigger: number;
        mainObjective?: string;
    };
    metrics: {
        roas: number;
        dailySpend: number;
        cpa: number;
        ctr: number;
        cpm: number;
        frequency: number;
        conversions: number;
        revenue: number;
        impressions: number;
        clicks: number;
        cpc?: number;
        reach?: number;
        weeklyChange: { roas: number; cpa: number; ctr: number; spend: number };
        chartData: { day: string; revenue: number; spend: number; roas: number }[];
        platformMetrics?: Record<string, any>;
    };
    campaigns: HistoricalCampaign[];
    topAssets: { id: string; url: string; format: string; platform: string; roas: number; ctr: number; spend: number; impressions: number; conversions: number; clicks: number; label: string; status: "winner" | "testing" | "retired"; likes?: number; comments?: number; shares?: number; saves?: number; message?: string; full_picture?: string; headline?: string; bodyCopy?: string; accountId?: string; campaignName?: string; socialProof?: any; feedback?: string }[];
    contentGrid: Post[];
    copyHistory: { id: string; platform: string; headline: string; primary: string; cta: string; score: number; grade: "A" | "B" | "C"; trigger: string; createdAt: string; status: "active" | "testing" | "archived" }[];
    nextActions: { priority: "high" | "medium" | "low"; type: string; title: string; description: string; expectedImpact: string }[];
    brandAssets: {
        logos: string[];
        fonts: string[];
        colors: string[];
    };
    drafts: {
        id: string;
        title: string;
        topic?: string;
        caption?: string;
        image?: string;
        platform?: string;
        format?: string;
        updatedAt: string;
        status: "draft" | "autosave";
    }[];
    synced_at?: string;
}

export interface Workspace {
    id: string;
    type: WorkspaceType;
    name: string;
    ownerName: string;
    logo: string;
    color: string;
    clients: ClientProfile[];
    /** One token per platform for the whole agency (Business Manager / MCC model) */
    platformTokens?: PlatformTokens;
}

// ─── THE RAW API SIMULATOR (INPUTS FOR THE REAL MOTOR) ───────────────────────
// This simulates the EXACT raw JSON structure returned by Platform APIs.
// The motor must process this "dirty" data as truth.

export interface RawMetaCampaign {
    id: string;
    name: string;
    objective: string;
    status: string;
    daily_budget: string; // APIs often return strings
    lifetime_spend: string;
    effective_status: string;
    adsets: {
        id: string;
        name: string;
        billing_event: string;
        optimization_goal: string;
        insights: {
            spend: number;
            actions: { action_type: string; value: string }[];
            impressions: string;
            inline_link_clicks: string;
        };
        ads: {
            id: string;
            name: string;
            creative: {
                id: string;
                image_url: string;
                body: string;
                title: string;
            };
            insights: {
                roas: number;
                spend: number;
                conversions: number;
            };
        }[];
    }[];
}

export const EMPTY_WORKSPACES: Workspace[] = [];

// SOVEREIGN PROXY — Always use the local Next.js API route.
// The proxy at /api/kernel/* forwards requests to localhost:2001 server-side,
// which completely eliminates CORS (the browser stays on the same origin).
// NEXT_PUBLIC_API_URL is handled via rewrites in next.config.js
const KERNEL = "";

interface WorkspaceContextValue {
    workspaces: Workspace[];
    activeWorkspace: Workspace;
    activeClient: ClientProfile;
    setActiveWorkspace: (ws: Workspace) => void;
    setActiveClient: (c: ClientProfile) => void;
    addClient: (workspaceId: string, client: ClientProfile) => void;
    addWorkspace: (workspace: Workspace) => void;
    updateClient: (client: ClientProfile) => void;
    updateWorkspace: (workspace: Workspace) => void;
    activePlatform: string;
    setActivePlatform: (platform: string) => void;
    activeObjective: string;
    setActiveObjective: (objective: string) => void;
    publishPost: (postData: any) => Promise<void>;
    postToNetwork: (clientId: number, platform: string, data: any) => Promise<any>;
    saveDraft: (clientId: number, draft: any) => void;
    updateCreative: (clientId: number, campaignId: string, adSetId: string, creativeId: string, updates: any) => void;
    onboarded: boolean;
    setOnboarded: (v: boolean) => void;
    resetToDefaults: () => void;
    syncClientWithApi: (client: ClientProfile, workspace?: Workspace) => Promise<ClientProfile | null>;
    deleteWorkspace: (id: string) => void;
    isLoggedIn: boolean;
    login: (password: string) => boolean;
    logout: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

const WorkspaceContextDefaultValue: WorkspaceContextValue = {
    workspaces: EMPTY_WORKSPACES,
    activeWorkspace: {} as Workspace,
    activeClient: {} as ClientProfile,
    setActiveWorkspace: () => { },
    setActiveClient: () => { },
    addClient: () => { },
    addWorkspace: () => { },
    updateClient: () => { },
    updateWorkspace: () => { },
    activePlatform: "all",
    setActivePlatform: () => { },
    activeObjective: "SALES",
    setActiveObjective: () => { },
    publishPost: async () => { },
    postToNetwork: async () => ({ status: 200, data: {} }),
    saveDraft: () => { },
    updateCreative: () => { },
    onboarded: false,
    setOnboarded: () => { },
    resetToDefaults: () => { },
    syncClientWithApi: async () => null,
    deleteWorkspace: () => { },
    isLoggedIn: false,
    login: () => false,
    logout: () => { }
};

export function WorkspaceProvider({ children }: { children: ReactNode }) {
    const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
    const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null);
    const [activeClient, setActiveClient] = useState<ClientProfile | null>(null);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [onboarded, setOnboarded] = useState<boolean | null>(null);
    const [activePlatform, setActivePlatform] = useState<string>("all");
    const [activeObjective, setActiveObjective] = useState<string>("SALES");
    const [hydrated, setHydrated] = useState(false);
    const [hasLoadedFromServer, setHasLoadedFromServer] = useState(false);

    // Initial hydration for Auth and Onboarding
    useEffect(() => {
        const v = "nano_api_v19";
        const auth = localStorage.getItem(`${v}_is_logged_in`);
        if (auth === "true") setIsLoggedIn(true);

        const savedOnboarded = localStorage.getItem(`${v}_onboarded`);
        if (savedOnboarded === "true") setOnboarded(true);
        else if (savedOnboarded === "false") setOnboarded(false);
    }, []);

    useEffect(() => {
        const fetchWorkspaces = async () => {
            try {
                const res = await fetch(`${KERNEL}/api/workspaces`);
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.length > 0) {
                        setWorkspaces(data);
                        // Try to hydrate active selections from localStorage for UX, but data is from server
                        const v = "nano_api_v19";
                        const savedActId = localStorage.getItem(`${v}_active_ws_id`);
                        const savedCliId = localStorage.getItem(`${v}_active_cli_id`);
                        
                        if (savedActId) {
                            const ws = data.find((w: any) => w.id === savedActId);
                            if (ws) {
                                setActiveWorkspace(ws);
                                if (savedCliId) {
                                    const cli = ws.clients.find((c: any) => c.id.toString() === savedCliId);
                                    if (cli) setActiveClient(cli);
                                    else setActiveClient(ws.clients[0]);
                                } else setActiveClient(ws.clients[0]);
                            } else {
                                setActiveWorkspace(data[0]);
                                setActiveClient(data[0].clients[0]);
                            }
                        } else {
                            setActiveWorkspace(data[0]);
                            setActiveClient(data[0].clients[0]);
                        }
                        setOnboarded(prev => prev === null ? true : prev);
                    } else {
                        setOnboarded(prev => prev === null ? false : prev);
                    }
                } else {
                    setOnboarded(prev => prev === null ? false : prev);
                }
            } catch (e) {
                console.error("[WorkspaceContext] Failed to fetch workspaces:", e);
                setOnboarded(prev => prev === null ? false : prev);
            } finally {
                setHasLoadedFromServer(true);
                setHydrated(true);
            }
        };
        fetchWorkspaces();
    }, []);

    useEffect(() => {
        if (!hydrated || !hasLoadedFromServer) return;
        
        // Save to backend - only if we have actual data, OR if we explicitly want to clear it (not just empty on start)
        const saveToBackend = async () => {
            try {
                await fetch(`${KERNEL}/api/workspaces`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(workspaces)
                });
            } catch (e) { console.error("[WorkspaceContext] Save failed:", e); }
        };
        saveToBackend();

        // Save active IDs to localStorage for simple window-local navigation persistence
        const v = "nano_api_v19";
        if (isLoggedIn) localStorage.setItem(`${v}_is_logged_in`, "true");
        else localStorage.removeItem(`${v}_is_logged_in`);
        
        if (activeWorkspace?.id) localStorage.setItem(`${v}_active_ws_id`, activeWorkspace.id);
        if (activeClient?.id) localStorage.setItem(`${v}_active_cli_id`, activeClient.id.toString());
        if (onboarded !== null) {
            localStorage.setItem(`${v}_onboarded`, onboarded ? "true" : "false");
        }
    }, [workspaces, activeWorkspace, activeClient, hydrated, isLoggedIn, onboarded]);

    const login = (password: string) => {
        // Simple secure check - hardcoded for V10 Sovereign entry as per plan
        if (password === "change-me") {
            setIsLoggedIn(true);
            return true;
        }
        return false;
    };

    const logout = () => {
        setIsLoggedIn(false);
        localStorage.removeItem("nano_api_v19_is_logged_in");
    };

    /**
     * Sync a client's ad data from all connected platforms.
     *
     * Token resolution (same flow for demo AND real OAuth):
     *   1. workspace.platformTokens[platform]  — agency-level OAuth token
     *   2. "DEMO_TOKEN"                        — fallback for demo workspaces
     *
     * The backend (ads_integration.py) receives the same payload regardless:
     *   { token, account_id, platform } → returns identical schema.
     */
    const syncClientWithApi = async (client: ClientProfile, ws?: Workspace) => {
        const workspace = ws ||
            workspaces.find(w => w.clients.some(c => c.id === client.id)) ||
            activeWorkspace;

        const platformTokens = (workspace as any)?.platformTokens ?? {};

        try {
            const response = await fetch(`${KERNEL}/api/client/sync`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    client_id:   client.key || client.id?.toString() || "demo",
                    industry:    client.industry || "tech",
                    target_roas: client.kpiConfig?.targetRoas || 4.5,
                    /**
                     * Each connection sends:
                     *   token     = workspace-level OAuth token for that platform
                     *   accountId = client-specific ad account id (act_eco_99, etc.)
                     *
                     * For demo workspaces, platformTokens[service] = "DEMO_TOKEN".
                     * The backend treats both paths identically.
                     */
                    api_connections: (client.apiConnections || []).map(conn => ({
                        service:   conn.service,
                        accountId: conn.accountId || "",
                        token:     platformTokens[conn.service] ?? "DEMO_TOKEN",
                        connected: conn.connected ?? false,
                    }))
                })
            });
            if (!response.ok) {
                const err = await response.text();
                console.error("[sync] Backend error:", response.status, err);
                return null;
            }
            const data = await response.json();
            
            // Surface errors to user so they know 0s are due to API failure and not just no data
            if (data.errors && data.errors.length > 0) {
                const errorStr = data.errors.map((e: any) => `${e.service.toUpperCase()}: ${e.error}`).join("\n");
                alert(`Integración completada, pero la API devolvió:\n\n${errorStr}`);
            }

            const updatedClient = {
                ...client,
                metrics:   { 
                    ...(client.metrics || {}), 
                    ...(data.metrics || {}),
                    platformMetrics: data.platformMetrics || data.metrics?.platformMetrics || client.metrics?.platformMetrics || {}
                },
                campaigns: data.campaigns  || client.campaigns || [],
                topAssets: data.topAssets  || client.topAssets || [],
                platforms: data.platforms_synced || client.platforms || [],
                synced_at: data.synced_at || new Date().toISOString()
            };

            setWorkspaces(prev => prev.map(w => ({
                ...w,
                clients: w.clients.map(c => c.id === client.id ? updatedClient : c)
            })));
            setActiveClient(prev => prev?.id === client.id ? updatedClient : prev);
            setActiveWorkspace(prev => {
                if (!prev || !prev.clients) return prev;
                if (!prev.clients.some((c: any) => c.id === client.id)) return prev;
                return { ...prev, clients: prev.clients.map((c: any) => c.id === client.id ? updatedClient : c) };
            });
            return updatedClient;
        } catch (e) {
            console.error("[sync] Failed to sync client with API:", e);
            return null;
        }
    };


    return (
        <WorkspaceContext.Provider value={{
            workspaces,
            activeWorkspace,
            activeClient,
            activePlatform,
            setActivePlatform,
            activeObjective,
            setActiveObjective,
            setActiveWorkspace: (ws) => { setActiveWorkspace(ws); setActiveClient(ws.clients[0]); },
            setActiveClient, 
            syncClientWithApi,
            addClient: (wid, c) => {
                setWorkspaces(prev => prev.map(ws => ws.id === wid ? { ...ws, clients: [...ws.clients, c]} : ws));
                setActiveClient(c);
            },
            addWorkspace: (ws) => { setWorkspaces(prev => [...prev, ws]); setActiveWorkspace(ws); },
            updateClient: (c) => {
                setActiveClient(c);
                setWorkspaces(prev => prev.map(ws => ({
                    ...ws,
                    clients: ws.clients.map(cli => cli.id === c.id ? c : cli)
                })));
            },
            updateWorkspace: (ws) => {
                if (activeWorkspace.id === ws.id) setActiveWorkspace(ws);
                setWorkspaces(prev => prev.map(w => w.id === ws.id ? ws : w));
            },
            deleteWorkspace: (id) => {
                setWorkspaces(prev => {
                    const next = prev.filter(w => w.id !== id);
                    if (activeWorkspace?.id === id) {
                        const nextWs = next[0] || null;
                        setActiveWorkspace(nextWs);
                        if (nextWs) setActiveClient(nextWs.clients[0]);
                    }
                    return next;
                });
            },
            publishPost: async (postData: any) => {
                console.log("[PRODUCTION] Initiating API Publication via Sovereign Engine...");
                try {
                    const { SovereignEngine } = await import("@/lib/sovereignEngine");
                    const newPost = await SovereignEngine.publishCreative(activeClient, postData);
                    
                    // Force the status and metadata from postData if provided
                    if (postData.status === "scheduled") {
                        newPost.status = "scheduled";
                        newPost.date = postData.scheduledDate;
                        newPost.time = postData.scheduledTime;
                    }

                    let updatedCampaigns = [...activeClient.campaigns];
                    if (postData.campaignId) {
                        updatedCampaigns = updatedCampaigns.map(c => {
                            if (c.id === postData.campaignId) {
                                return { ...c, posts: [newPost, ...(c.posts || [])] };
                            }
                            return c;
                        });
                    }
                    
                    const updatedClient = {
                        ...activeClient,
                        contentGrid: [newPost, ...activeClient.contentGrid],
                        campaigns: updatedCampaigns
                    };
                    
                    setActiveClient(updatedClient);
                    setWorkspaces(prev => prev.map(ws => ({
                        ...ws,
                        clients: ws.clients.map(cli => cli.id === activeClient.id ? updatedClient : cli)
                    })));
                } catch (error) {
                    console.error("[PRODUCTION ERROR] API Publication Failed:", error);
                    throw error;
                }
            },
            // Sovereign PROXY — Call the Kernel directly
            postToNetwork: async (clientId: number, platform: string, data: any) => {
                console.log(`[API PROXY] POST /v1/${platform}/ads`, data);
                const { SovereignEngine } = await import("@/lib/sovereignEngine");
                return await SovereignEngine.publishCreative(activeClient, data);
            },
            saveDraft: (clientId, draft) => {
                setWorkspaces(prev => prev.map(ws => ({
                    ...ws,
                    clients: ws.clients.map(cli => {
                        if (cli.id !== clientId) return cli;
                        const existingIdx = cli.drafts.findIndex(d => d.id === draft.id);
                        const newDrafts = [...cli.drafts];
                        if (existingIdx >= 0) newDrafts[existingIdx] = { ...newDrafts[existingIdx], ...draft, updatedAt: new Date().toISOString() };
                        else newDrafts.push({ ...draft, updatedAt: new Date().toISOString() });
                        
                        const updated = { ...cli, drafts: newDrafts };
                        if (activeClient.id === clientId) setActiveClient(updated);
                        return updated;
                    })
                })));
            },
            updateCreative: (clientId, campaignId, adSetId, creativeId, updates) => {
                setWorkspaces(prev => prev.map(ws => ({
                    ...ws,
                    clients: ws.clients.map(cli => {
                        if (cli.id !== clientId) return cli;
                        const newCampaigns = cli.campaigns.map(camp => {
                            if (camp.id !== campaignId) return camp;
                            const newAdSets = camp.adSets?.map(as => {
                                if (as.id !== adSetId) return as;
                                const newPlatforms = as.platforms.map(plat => ({
                                    ...plat,
                                    creatives: plat.creatives.map(cr => cr.id === creativeId ? { ...cr, ...updates } : cr)
                                }));
                                return { ...as, platforms: newPlatforms };
                            });
                            return { ...camp, adSets: newAdSets };
                        });
                        const updated = { ...cli, campaigns: newCampaigns };
                        if (activeClient.id === clientId) setActiveClient(updated);
                        return updated;
                    })
                })));
            },
            onboarded, setOnboarded,
            isLoggedIn, login, logout,
            resetToDefaults: async () => { 
                localStorage.clear(); 
                try {
                    await fetch(`${KERNEL}/api/workspaces`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify([])
                    });
                } catch (e) { console.error("Failed to clear backend workspaces:", e); }
                setTimeout(() => window.location.reload(), 100);
            }
        }}>
            {children}
        </WorkspaceContext.Provider>
    );
}

export const useWorkspace = () => useContext(WorkspaceContext);

