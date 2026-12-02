"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkspace, ClientProfile } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import axios from "axios";
import { buildClientPayload } from "@/lib/kernelPayload";
import {
    Trophy, Sparkles, Image as ImageIcon, Rocket,
    ChevronRight, ArrowLeft, RefreshCw, Download, Play,
    Loader2, Edit3, CheckCircle, Calendar, Send, Layers,
    TrendingUp, Zap, Eye, Copy, BarChart3, Target, Clock,
    Upload, Activity, X, FolderOpen, Shield
} from "lucide-react";
import dynamic from 'next/dynamic';
const VisualLabEditor = dynamic(
    () => import("@/components/imaginaria/components/VisualLabEditor"),
    { ssr: false }
);
import SecurityOverrideModal from "./SecurityOverrideModal";

const KERNEL = "";

// ─── Types ───────────────────────────────────────────────────────────────────

interface WinnerAsset {
    type: "campaign" | "asset";
    id: string;
    name: string;
    platform: string;
    format?: string;
    roas: number;
    ctr: number;
    spend: number;
    conversions: number;
    objective?: string;
    imageUrl?: string;
}

interface CopyVariant {
    id: string;
    headline: string;
    primaryText: string;
    imageSuggestion: string;
    isAI: boolean;
}

interface VisualSpec {
    platform: string;
    postType: string;
    format: string;
    style: string;
    hookType: string;
    cta: string;
    technicalPrompt: string;
    imageB64: string | null;
    previewUrl: string | null;
    predictedRoas: number;
    predictedCtr: number;
    reasoning: string;
    status: "pending" | "generated" | "demo";
    rsaHeadlines?: string[];
    rsaDescriptions?: string[];
}

interface PublishSpec {
    action: "now" | "schedule" | "grid" | "campaign";
    scheduledAt?: string;
    platforms: string[];
    budget?: number;
    campaignName?: string;
}

// ─── Step metadata ────────────────────────────────────────────────────────────

const STEPS = [
    { id: 1, icon: Trophy, label: "DNA Base", sublabel: "Post Ganador" },
    { id: 2, icon: Target, label: "Estrategia", sublabel: "Metas & Contexto" },
    { id: 3, icon: Sparkles, label: "IA Copy", sublabel: "Headlines + Body" },
    { id: 4, icon: ImageIcon, label: "Visual Lab", sublabel: "Generación" },
    { id: 5, icon: Rocket, label: "Publicar", sublabel: "Final Hub" },
];

// Imagen 4 supported ratios: 1:1, 3:4, 4:3, 9:16, 16:9 only
const FORMATS: Record<string, { ratio: string; px: string; w: number; h: number; name: string }> = {
    "1:1":  { ratio: "1:1",  px: "1080×1080", w: 40, h: 40, name: "IG Post"    },
    "3:4":  { ratio: "3:4",  px: "810×1080",  w: 30, h: 40, name: "Portrait"   },
    "4:3":  { ratio: "4:3",  px: "1080×810",  w: 40, h: 30, name: "Horizontal" },
    "9:16": { ratio: "9:16", px: "1080×1920", w: 22, h: 40, name: "Stories"    },
    "16:9": { ratio: "16:9", px: "1920×1080", w: 64, h: 36, name: "Landscape"  },
};

const STYLE_OPTIONS = [
    { id: "lifestyle", label: "Lifestyle", roas: 5.2, color: "#10b981" },
    { id: "photorealistic", label: "Fotorrealista", roas: 4.8, color: "#06b6d4" },
    { id: "ugc_raw", label: "UGC Raw", roas: 5.8, color: "#f59e0b" },
    { id: "bold_text", label: "Bold Text Overlay", roas: 4.4, color: "#ef4444" },
    { id: "minimalist", label: "Minimalista", roas: 3.9, color: "#8b5cf6" },
    { id: "dark_luxury", label: "Dark Luxury", roas: 4.1, color: "#c0a060" },
];

const PIPELINE_VARIATION_SETTINGS = [
    {
        id: 0, emoji: "🏙️", label: "Exterior Urbano",
        sceneContext: "OUTDOORS on a city street, urban environment",
        setting: "gritty urban street OUTDOORS, aged concrete wall with texture, rain-slicked cobblestone sidewalk, city depth bokeh in background — NOT indoors NOT studio NOT white background",
        lighting: "overcast diffused natural daylight from above, flat even gray-sky light, subtle warm accent from storefront at 3000K, atmospheric street mood",
        technical: "Sony A7 IV, 35mm Zeiss f/2.0 prime, natural available light, street documentary editorial, subtle film grain, 8K sharp",
    },
    {
        id: 1, emoji: "⬜", label: "Estudio Limpio",
        sceneContext: "in a clean professional white photography studio",
        setting: "seamless pure white cyc studio backdrop, infinity curve wall-floor joint, controlled professional studio environment, zero props zero distractions",
        lighting: "dual Profoto B10 softbox at 45 degrees, 5600K neutral white, soft feathered light, controlled catchlights, minimal shadow wrap",
        technical: "Canon EOS R5, 85mm f/1.8 prime, studio strobe 5600K, razor-sharp commercial focus, professional product photography, 8K",
    },
    {
        id: 2, emoji: "🛋️", label: "Interior Lifestyle",
        sceneContext: "INDOORS in a warm modern Scandinavian home",
        setting: "warm Scandinavian living room INDOORS, natural linen sofa with textured cushions, aged oak herringbone parquet floor, floor-to-ceiling window, potted houseplants — cozy authentic home NOT a studio NOT outdoors",
        lighting: "natural window light from left 4200K warm afternoon, soft bounce fill from opposite wall, golden interior warmth, cinematic lifestyle quality",
        technical: "Fujifilm GFX 100S, 63mm f/2.8, natural window + bounce fill, warm Lightroom grade, lifestyle editorial photography, 8K",
    },
    {
        id: 3, emoji: "🌿", label: "Naturaleza",
        sceneContext: "OUTDOORS in a natural park surrounded by lush green nature",
        setting: "lush green meadow OUTDOORS, tall wild grass and wildflowers in bokeh background, distant tree line creating depth, open blue sky with soft cumulus clouds — OUTDOORS in nature NOT a studio NOT indoors NOT white background",
        lighting: "golden hour 6PM warm sunlight at low angle from behind, natural rim/backlight creating halo glow, warm orange tones 3800K, subtle lens flare, organic outdoor light",
        technical: "Nikon Z9, 85mm f/1.4 prime, golden hour natural backlight, shallow bokeh background, cinematic warm film simulation, 8K",
    },
    {
        id: 4, emoji: "🔲", label: "Minimalista",
        sceneContext: "on a clean minimal surface with neutral wabi-sabi tones",
        setting: "smooth warm grey Japanese wabi-sabi plaster surface, soft grey gradient wall with micro-texture, generous negative space — absolutely NO props NO distractions, pure product hero",
        lighting: "single overhead directional softbox at 90 degrees, 6000K neutral calibrated white, clean form-defining shadows, high-key controlled exposure",
        technical: "Hasselblad X2D 100C, 90mm f/3.2 macro, single overhead softbox, crisp tack-sharp focus, Muji minimalist aesthetic, 8K",
    },
    {
        id: 5, emoji: "🏖️", label: "Playa / Resort",
        sceneContext: "OUTDOORS at a luxury tropical beach resort",
        setting: "luxury tropical resort beachfront OUTDOORS, white coral sand, crystal turquoise bokeh water background, palm tree fronds at frame edges, open vibrant blue sky — OUTDOORS tropical paradise NOT indoors NOT studio",
        lighting: "midday Mediterranean sun 45-degree angle, warm golden natural sunlight 5000K, high-key bright airy exposure, vivid saturated tropical palette, natural hard shadows",
        technical: "Canon EOS R5, 24-70mm f/2.8L at 35mm, natural tropical sunlight, bright high-key exposure, vivid travel editorial color grade, 8K",
    },
    {
        id: 6, emoji: "🖤", label: "Dark Premium",
        sceneContext: "on a dark premium luxury surface, moody studio",
        setting: "deep charcoal black infinity sweep background, glossy black marble surface with natural gold veining, dramatic luxury studio atmosphere — dark moody NOT bright NOT outdoor NOT white",
        lighting: "single hard spot from above-right at 45 degrees, dramatic Rembrandt rim lighting, 3200K tungsten accent against cool 5500K blue fill, deep rich shadows",
        technical: "Phase One IQ4, 80mm f/2.8 Schneider lens, luxury editorial lighting, Chanel-level production quality, dramatic cinematic color grade, 8K",
    },
    {
        id: 7, emoji: "🎙️", label: "Rooftop / Ciudad",
        sceneContext: "OUTDOORS on a modern rooftop at dusk with city skyline behind",
        setting: "modern urban rooftop terrace OUTDOORS at dusk, city skyline with skyscrapers bokeh in distance, warm fairy lights on geometric structures, elevated above the city — OUTDOORS aerial urban NOT indoors",
        lighting: "blue hour 20 minutes after sunset, electric deep blue ambient sky, warm golden 2700K fairy light accents, city glow uplighting, cinematic moody twilight atmosphere",
        technical: "Sony A7 IV, 50mm f/1.8, blue-hour ambient + fairy light accent, urban night editorial, cinematic colour grade, 8K",
    },
];

// ─── Main component ───────────────────────────────────────────────────────────

interface CreativePipelineProps {
    initialWinner?: any | null;
    onWinnerConsumed?: () => void;
}

export default function CreativePipeline({ initialWinner, onWinnerConsumed }: CreativePipelineProps = {}) {
    const { activeClient, activeWorkspace } = useWorkspace();
    const { lang } = useLang();
    const color = activeClient.color;

    const [step, setStep] = useState(1);
    const [winner, setWinner] = useState<WinnerAsset | null>(null);
    const [copyVariants, setCopyVariants] = useState<CopyVariant[]>([]);
    const [selectedCopy, setSelectedCopy] = useState<CopyVariant | null>(null);
    const [visual, setVisual] = useState<VisualSpec>({
        platform: "instagram", postType: "reel_cover", format: "9:16",
        style: "lifestyle", hookType: "emotion", cta: "Compra Ahora",
        technicalPrompt: "", imageB64: null, previewUrl: null,
        predictedRoas: 5.2, predictedCtr: 1.5, reasoning: "", status: "pending",
    });
    const [publish, setPublish] = useState<PublishSpec & { bidStrategy?: string, bidAmount?: number, scaling?: 'none' | 'conservative' | 'aggressive' }>({ 
        action: "now", 
        platforms: ["instagram"],
        bidStrategy: "lowest_cost",
        scaling: "none"
    });
    const [loadingCopy, setLoadingCopy] = useState(false);
    const [loadingImage, setLoadingImage] = useState(false);
    const [loadingPublish, setLoadingPublish] = useState(false);
    const [publishResult, setPublishResult] = useState<{ success: boolean; title: string; subtitle: string; stats?: { label: string; value: string }[] } | null>(null);
    const [kernelOnline, setKernelOnline] = useState<boolean | null>(null);
    const [showVisualLab, setShowVisualLab] = useState(false);
    const [securityOpen, setSecurityOpen] = useState(false);
    const [targetCampaign, setTargetCampaign] = useState<string>("");
    const [targetAdSet, setTargetAdSet] = useState<string>("");
    const [overrideObjective, setOverrideObjective] = useState<string>("");
    const [overrideRoas, setOverrideRoas] = useState<number>(activeClient.kpiConfig.targetRoas);
    const [drafts, setDrafts] = useState<any[]>(activeClient.drafts || []);
    const [generations, setGenerations] = useState<any[]>([]); // Current session history (intentos)

    // ── Variation / Generation mode ──────────────────────────────────────────
    const [generationMode, setGenerationMode] = useState<"new" | "variation">("new");
    const [variationSetting, setVariationSetting] = useState(0);
    const [productDescription, setProductDescription] = useState("");

    // ── Google Search detection ───────────────────────────────────────────────
    const isGoogleSearch = (winner?.platform || "").toLowerCase().includes("google") &&
                          !(winner?.platform || "").toLowerCase().includes("display") &&
                          !(winner?.platform || "").toLowerCase().includes("youtube");

    // ── DNA analysis state ────────────────────────────────────────────────────
    const [dnaInsights, setDnaInsights] = useState<string[]>([]);
    const [isAnalyzingDNA, setIsAnalyzingDNA] = useState(false);
    const [activeDNANetwork, setActiveDNANetwork] = useState<string>("all");

    const handleSaveDraft = (customVisual?: any) => {
        const v = customVisual || visual;
        if (!v.previewUrl) return;
        const newDraft = {
            id: Date.now(),
            name: `${v.format} - ${v.platform.toUpperCase()} - ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
            previewUrl: v.previewUrl,
            visual: { ...v },
            selectedCopy: { ...selectedCopy },
            winner: { ...winner },
            targetCampaign,
            overrideObjective,
            overrideRoas
        };
        const updated = [newDraft, ...drafts];
        setDrafts(updated.slice(0, 20)); // Limit to last 20
        // Persist to context
        activeClient.drafts = updated.slice(0, 20);
    };

    // ── DNA Analysis ───────────────────────────────────────────────────────────
    const analyzeDNA = async () => {
        if (!winner) return;
        setIsAnalyzingDNA(true);
        try {
            const res = await axios.post(`${KERNEL}/api/creative/analyze-dna`, {
                winner_id: winner.id,
                platform: winner.platform,
                image_url: winner.imageUrl,
                roas: winner.roas,
                ctr: winner.ctr,
                spend: winner.spend,
                conversions: winner.conversions,
                objective: winner.objective,
                client_context: buildClientPayload(activeClient),
            });
            if (res.data?.insights) setDnaInsights(res.data.insights);
        } catch {
            setDnaInsights(["Visual de alto contraste", "Hook emocional directo", "CTA visible en primeros 3s", "Colores de marca consistentes", "Formato vertical optimizado"]);
        } finally {
            setIsAnalyzingDNA(false);
        }
    };

    const addToSessionHistory = (v: any, c: any) => {
        if (!v.previewUrl) return;
        setGenerations(prev => {
            const next = [{ visual: { ...v }, copy: { ...c }, id: Date.now() }, ...prev];
            return next.slice(0, 10); // Keep top 10
        });
    };

    const handleDeleteDraft = (id: number) => {
        const updated = drafts.filter(d => d.id !== id);
        setDrafts(updated);
        activeClient.drafts = updated;
    };

    const handleLoadDraft = (d: any) => {
        setWinner(d.winner);
        setSelectedCopy(d.selectedCopy);
        setVisual(d.visual);
        setTargetCampaign(d.targetCampaign);
        if (d.overrideObjective) setOverrideObjective(d.overrideObjective);
        if (d.overrideRoas) setOverrideRoas(d.overrideRoas);
        setStep(3);
    };

    const goTo = (s: number) => {
        if (s < step) {
            setStep(s); // Always allow going back
        } else if (s === step + 1) {
            // Check if ready for NEXT
            if (s === 2 && winner) setStep(s); // Need winner for Strategy
            else if (s === 3 && winner) setStep(s); // Need strategy/winner for copy
            else if (s === 4 && selectedCopy) setStep(s); // Need copy for visual
            else if (s === 5 && visual.status === "generated") setStep(s); // Need image for publish
        } else if (winner) {
            setStep(s); // If we have a base winner, allow more freedom
        }
    };

    const next = () => setStep(s => Math.min(5, s + 1));
    const back = () => setStep(s => Math.max(1, s - 1));

    // ── Persistence: Load draft on mount ──
    useEffect(() => {
        try {
            // Priority 1: winner from sessionStorage (explicit navigation)
            const storedWinner = sessionStorage.getItem("nanoai_pipeline_winner");
            if (storedWinner) {
                const w = JSON.parse(storedWinner) as WinnerAsset;
                setWinner(w);
                setStep(2); // Land on Strategy (Step 2) since winner is provided
                setTimeout(() => sessionStorage.removeItem("nanoai_pipeline_winner"), 100);
                return;
            }

            // Priority 2: Draft from localStorage
            const draft = localStorage.getItem(`nanoai_draft_${activeClient.id}`);
            if (draft) {
                const data = JSON.parse(draft);
                if (data.step) setStep(data.step);
                if (data.winner) setWinner(data.winner);
                if (data.copyVariants) setCopyVariants(data.copyVariants);
                if (data.selectedCopy) setSelectedCopy(data.selectedCopy);
                if (data.visual) setVisual(data.visual);
                if (data.publish) setPublish(data.publish);
                if (data.overrideObjective) setOverrideObjective(data.overrideObjective);
                if (data.overrideRoas) setOverrideRoas(data.overrideRoas);
                if (data.targetCampaign) setTargetCampaign(data.targetCampaign);
                console.log("Pipeline draft restored");
            }
        } catch (e) { console.error("Persistence error", e); }
    }, [activeClient.id]);

    // ── Persistence: Save draft on changes ──
    useEffect(() => {
        const timeout = setTimeout(() => {
            if (publishResult) return; // Don't save if already completed
            // Prevent QuotaExceededError by excluding base64 contents
            const safeVisual = { ...visual, imageB64: null, previewUrl: null };
            const draft = { step, winner, copyVariants, selectedCopy, visual: safeVisual, publish, overrideObjective, overrideRoas, targetCampaign };
            try {
                localStorage.setItem(`nanoai_draft_${activeClient.id}`, JSON.stringify(draft));
            } catch (err) {
                console.warn("Storage quota exceeded, not saving draft.", err);
            }
        }, 1000);
        return () => clearTimeout(timeout);
    }, [step, winner, copyVariants, selectedCopy, visual, publish, activeClient.id, publishResult]);

    // ── Mapping from named formats to ratio strings ──
    const NAMED_FORMATS: Record<string, string> = {
        "Story": "9:16", "Story Ad": "9:16",
        "Reel": "9:16", "Reel Cover": "9:16",
        "Image": "1:1", "Square": "1:1",
        "Feed": "4:5", "Portrait": "4:5",
        "Video": "16:9", "Landscape": "16:9",
        "Banner": "1.91:1",
    };

    // ── Handle initialWinner prop from layout ──
    useEffect(() => {
        if (initialWinner) {
            console.log("CreativePipeline reacting to initialWinner prop:", initialWinner);
            setWinner(initialWinner);
            const targetFormatName = initialWinner.format || "1:1";
            const targetRatio = NAMED_FORMATS[targetFormatName] || targetFormatName;
            const validFormat = Object.keys(FORMATS).includes(targetRatio) ? targetRatio : "1:1";

            setVisual(prev => ({
                ...prev,
                platform: initialWinner.platform || prev.platform,
                format: validFormat,
            }));
            
            // clear old draft because we're starting a new explicit variation
            localStorage.removeItem(`nanoai_draft_${activeClient.id}`);
            
            setStep(2); // Land on Strategy (Step 2)
            onWinnerConsumed?.();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialWinner]);

    // Keep event listener as fallback when pipeline is already mounted
    useEffect(() => {
        const handler = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            console.log("CreativePipeline nanoai:navigate event received:", detail);

            // Check for explicit params in detail (from CampaignsView Bulk buttons)
            if (detail?.tab === "create") {
                const targetPlatform = detail.platform ? detail.platform.toLowerCase() : visual.platform;
                const targetFormatName = detail.format || "1:1";
                const targetRatio = NAMED_FORMATS[targetFormatName] || targetFormatName;
                const validFormat = Object.keys(FORMATS).includes(targetRatio) ? targetRatio : "1:1";

                setVisual(prev => ({
                    ...prev,
                    platform: targetPlatform,
                    format: validFormat,
                }));

                if (detail.winner) {
                    const w = detail.winner as WinnerAsset;
                    setWinner(w);
                    // Force clear draft when explicitly navigating to a NEW winner
                    localStorage.removeItem(`nanoai_draft_${activeClient.id}`);
                    setStep(2); // LAND ON STRATEGY
                    
                    // Pre-fill target campaign if winner is a campaign
                    if (w.type === "campaign") {
                        setTargetCampaign(w.id);
                        setOverrideObjective(w.objective || "sales");
                        setOverrideRoas(w.roas || activeClient.kpiConfig.targetRoas);
                    }
                }
            } else if (detail?.winner) {
                // Legacy / Direct winner selection
                const w = detail.winner as WinnerAsset;
                setWinner(w);
                const fmt = w.format || "1:1";
                const validFmt = Object.keys(FORMATS).includes(fmt) ? fmt : "1:1";
                setVisual(prev => ({
                    ...prev,
                    platform: w.platform || "instagram",
                    format: validFmt,
                }));
                setStep(2); // Ensure we hit configuration
                
                if (w.type === "campaign") {
                    setTargetCampaign(w.id);
                    setOverrideObjective(w.objective || "sales");
                    setOverrideRoas(w.roas || activeClient.kpiConfig.targetRoas);
                }
                
                onWinnerConsumed?.();
            }
        };
        window.addEventListener("nanoai:navigate", handler);
        return () => window.removeEventListener("nanoai:navigate", handler);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visual.platform, activeClient.id]);

    // ── Step 4: publish / schedule / grid / campaign ──
    const handlePublish = async () => {
        setLoadingPublish(true);
        const campaignName = publish.campaignName || `${activeClient.name} — ${winner?.name || "Creative"}`;
        const budget = publish.budget || activeClient.metrics.dailySpend;
        const estConversions = Math.floor(budget / (activeClient.kpiConfig.targetCpa || 40));
        const platform = winner?.platform || "instagram";

        try {
            const currentPlatform = visual.platform || platform;
            const conn = activeClient.apiConnections?.find((c: any) => c.service.toLowerCase() === currentPlatform.toLowerCase());
            const token = (activeWorkspace.platformTokens as any)?.[currentPlatform.toLowerCase()] || "DEMO_TOKEN";

            await axios.post(`${KERNEL}/api/publish`, {
                client_id: activeClient.id,
                campaign_name: campaignName,
                platform: currentPlatform,
                account_id: conn?.accountId || "unknown",
                access_token: token,
                headline: selectedCopy?.headline,
                primary_text: selectedCopy?.primaryText,
                preview_url: visual.previewUrl,
                action: publish.action,
                budget: budget,
                target_campaign: targetCampaign,
                target_adset: targetAdSet,
                bid_strategy: publish.bidStrategy,
                bid_amount: publish.bidAmount,
                scaling: publish.scaling
            });
        } catch (e) {
            console.error("Error publishing via Sovereign API", e);
        }

        if (publish.action === "now") {
            setPublishResult({
                success: true,
                title: "✅ Post publicado",
                subtitle: `Tu creativo fue enviado a ${platform.charAt(0).toUpperCase() + platform.slice(1)} exitosamente.`,
                stats: [
                    { label: "Estado", value: "Publicado" },
                    { label: "Plataforma", value: platform },
                    { label: "Formato", value: visual.format },
                    { label: "ROAS esperado", value: `${visual.predictedRoas.toFixed(1)}x` },
                ],
            });
        } else if (publish.action === "schedule") {
            const date = publish.scheduledAt?.slice(0, 16).replace("T", " ") || "–";
            setPublishResult({
                success: true,
                title: "🗓️ Post programado",
                subtitle: `Tu post fue agendado para el ${date} en ${platform}.`,
                stats: [
                    { label: "Fecha", value: date },
                    { label: "Plataforma", value: platform },
                    { label: "Formato", value: visual.format },
                ],
            });
        } else if (publish.action === "grid") {
            setPublishResult({
                success: true,
                title: "🗂️ Añadido a la grilla",
                subtitle: "El creativo fue agregado a tu calendario de contenido como borrador.",
                stats: [
                    { label: "Estado", value: "Borrador" },
                    { label: "Semana", value: "Próxima disponible" },
                    { label: "Plataforma", value: platform },
                ],
            });
        } else if (publish.action === "campaign") {
            setPublishResult({
                success: true,
                title: "🚀 Campaña lanzada",
                subtitle: `"${campaignName}" fue creada con éxito. El aprendizaje empieza ahora.`,
                stats: [
                    { label: "Campaña", value: campaignName },
                    { label: "Presupuesto diario", value: `$${budget}` },
                    { label: "Est. conversiones/día", value: `~${estConversions}` },
                    { label: "CPA objetivo", value: `$${activeClient.kpiConfig.targetCpa}` },
                    { label: "ROAS target", value: `${activeClient.kpiConfig.targetRoas}x` },
                ],
            });
        }

        setLoadingPublish(false);
    };

    // ── Step 1: pick winner ──
    const allWinners: WinnerAsset[] = [
        ...activeClient.campaigns.map(c => ({
            type: "campaign" as const,
            id: c.id, name: c.name, platform: c.platform.split(" ")[0].toLowerCase(),
            roas: c.roas, ctr: c.ctr, spend: c.spend, conversions: c.conversions,
            objective: c.objective,
        })),
        ...activeClient.topAssets.map((a, i) => ({
            type: "asset" as const,
            id: `asset_${i}`, name: a.label, platform: a.platform.toLowerCase(),
            format: a.format, roas: a.roas, ctr: a.ctr, spend: a.spend, conversions: a.conversions,
            imageUrl: a.url
        })),
    ].sort((a, b) => b.roas - a.roas);

    const handleSelectWinner = (w: WinnerAsset) => {
        setWinner(w);
        // Pre-fill visual spec from winner
        const fmt = w.format || "9:16";
        setVisual(prev => ({
            ...prev,
            platform: w.platform,
            format: FORMATS[fmt] ? fmt : "9:16",
        }));
        
        // If selecting a campaign as winner, sync the targetCampaign and overrides
        if (w.type === "campaign") {
            setTargetCampaign(w.id);
            setOverrideObjective(w.objective || "sales");
            setOverrideRoas(w.roas || activeClient.kpiConfig.targetRoas);
        } else {
            setOverrideObjective(w.objective || "sales");
            setOverrideRoas(activeClient.kpiConfig.targetRoas);
        }
        setStep(2);
    };

    // ── Step 2: generate copy ──
    const generateCopy = async () => {
        if (!winner) return;
        setLoadingCopy(true);

        const currentObjective = overrideObjective || winner.objective || 'sales';
        const currentRoas = overrideRoas || activeClient.kpiConfig.targetRoas;

        const selectedCampaign = activeClient.campaigns.find(c => c.id === targetCampaign);
        const campaignContext = selectedCampaign 
            ? `Targeting Campaign: ${selectedCampaign.name}. Current Objective: ${currentObjective}. ` 
            : `Objective: ${currentObjective}. `;

        const isVariation = generationMode === "variation" && productDescription.trim().length > 0;

        // Pass full scene data to Gemini for INTELLIGENT prompt generation
        const vs = PIPELINE_VARIATION_SETTINGS[variationSetting];
        const variationContext = isVariation
            ? `\nVARIATION MODE — TARGET VISUAL:\n` +
              `Product to feature: "${productDescription.trim()}"\n` +
              `Scene: ${vs.label} | ${vs.sceneContext}\n` +
              `Setting details: ${vs.setting}\n` +
              `Lighting: ${vs.lighting}\n` +
              `Technical: ${vs.technical}\n\n` +
              `COPY task: Write headline/body evoking the ${vs.label} atmosphere with this specific product.\n` +
              `VARIATION_PROMPT task: Analyze the product type and determine the smartest advertising visual presentation:\n` +
              `  Clothing/apparel/shoes/ropa -> stylish model WEARING it, full-body or 3/4 editorial pose\n` +
              `  Tech/gadgets/electronics -> person actively USING it in the scene context\n` +
              `  Books/printed/packaging -> held open in hands or elegantly displayed\n` +
              `  Food/drink/beverage -> elegantly staged or being consumed\n` +
              `  Beauty/skincare/cosmetics -> model applying or holding the product\n` +
              `  Jewelry/watches/accessories -> worn on model or luxury close-up detail shot\n` +
              `  Furniture/home/decor -> in situ as naturally used in the setting\n` +
              `  Unknown/generic -> use best judgment based on product name\n` +
              `Return variation_prompt with NEWLINE-SEPARATED blocks (NOT pipes):\n` +
              `Subject: [INTELLIGENT presentation — product shown naturally in use/worn/held, NEVER floating]\n\nSetting: ${vs.setting}\n\nLighting: ${vs.lighting}\n\nMood: authentic ${vs.label} editorial, product is the clear hero\n\nTechnical: ${vs.technical}`
            : "";

        const brief = `${winner.name} — ${activeClient.industry}. Platform: ${winner.platform}. ` +
            campaignContext +
            `Base ROAS: ${winner.roas}x, CTR: ${winner.ctr}%. Target ROAS/KPI: ${currentRoas}x. ` +
            `Product: ${activeClient.name}. Tone: ${Number(currentRoas) > 4 ? "premium y aspiracional" : "accesible y directo"}.` +
            (dnaInsights.length > 0 && !isVariation
                ? `\nWINNING DNA — Replicate these proven success drivers: ${dnaInsights.join(" | ")}`
                : "") +
            variationContext;

        try {
            const client_context = buildClientPayload(activeClient);
            const res = await axios.post(`${KERNEL}/api/creative/copy`, {
                brief,
                target_roas: currentRoas,
                tone: Number(currentRoas) > 4 ? "premium y aspiracional" : "accesible y directo",
                platform: winner.platform,
                client_context,
                reference_image_url: winner.imageUrl,
            });

            const imagePromptIdea = res.data.image_prompt_idea || "";
            const variationPromptFromAI = res.data.variation_prompt || "";
            const isValidImagePrompt = !isVariation && imagePromptIdea && !imagePromptIdea.startsWith("N/A");
            const hasValidVariationPrompt = isVariation && variationPromptFromAI && variationPromptFromAI.trim().length > 20;

            setCopyVariants([{
                id: "ai_1",
                headline: res.data.headline,
                primaryText: res.data.primary_text,
                imageSuggestion: isVariation ? variationPromptFromAI : imagePromptIdea,
                isAI: true,
            }]);
            setVisual(prev => ({
                ...prev,
                technicalPrompt: hasValidVariationPrompt
                    ? variationPromptFromAI
                    : isValidImagePrompt ? imagePromptIdea : prev.technicalPrompt,
                rsaHeadlines: (res.data.rsa_headlines?.length > 0) ? res.data.rsa_headlines : undefined,
                rsaDescriptions: (res.data.rsa_descriptions?.length > 0) ? res.data.rsa_descriptions : undefined,
            }));
            setKernelOnline(true);
            setStep(3);
        } catch {
            const demos = buildDemoCopy(winner, activeClient);
            setCopyVariants(demos);
            setVisual(prev => ({ ...prev, technicalPrompt: demos[0].imageSuggestion }));
            setKernelOnline(false);
            setStep(3);
        }

        setLoadingCopy(false);
    };

    // ── Step 3: generate image ──
    const generateImage = async () => {
        if (!visual.technicalPrompt.trim()) return;
        setLoadingImage(true);

        try {
            const health = await axios.get(`${KERNEL}/api/health`, { timeout: 5000 }).catch(() => null);
            const online = !!health?.data?.status;

            if (!online) {
                alert("Kernel is offline. Please start the Python backend on port 2001.");
                setLoadingImage(false);
                return;
            }

            const selectedCampaign = activeClient.campaigns.find(c => c.id === targetCampaign);
            const currentObjective = overrideObjective || selectedCampaign?.objective || winner?.objective || 'sales';
            const currentRoas = overrideRoas || activeClient.kpiConfig.targetRoas;

            const campaignObjectives = `The objective is ${String(currentObjective).toUpperCase()}. The campaign aims for ${currentRoas}x ROAS.`;

            // VARIATION MODE: strip winner DNA and block winner image to prevent
            // Gemini Flash from contaminating the new scene with the old environment
            const dnaStr = generationMode !== "variation"
                ? ` EXTREMELY IMPORTANT: DO NOT include any text, letters, typography or logos inside the image! Keep it clean.`
                : ` DO NOT include text, logos or typography. Show the product naturally in scene.`;

            const res = await axios.post(`${KERNEL}/api/generate/image`, {
                prompt: visual.technicalPrompt,
                style: visual.style,
                format: visual.format,
                client_id: activeClient.id,
                client_context: buildClientPayload(activeClient),
                brand_context: `${activeClient.name} — ${activeClient.industry}. ${campaignObjectives} Platform: ${winner?.platform || 'Instagram'}. ${dnaStr}`,
                // VARIATION: null prevents Gemini Flash from analysing the old image/environment
                reference_image_url: generationMode === "variation" ? null : (winner?.imageUrl ?? null),
                winner_context: winner ? {
                    roas: winner.roas,
                    ctr: winner.ctr,
                    platform: winner.platform,
                    name: winner.name,
                    objective: currentObjective
                } : null
            });

            if (res?.data?.image_b64) {
                const nextVisual: VisualSpec = {
                    ...visual,
                    imageB64: res.data.image_b64,
                    previewUrl: `data:image/png;base64,${res.data.image_b64}`,
                    predictedRoas: res.data.predicted_roas || visual.predictedRoas,
                    predictedCtr: res.data.predicted_ctr || 1.5,
                    reasoning: res.data.reasoning || "",
                    status: "generated",
                };
                
                setVisual(nextVisual);

                // UPDATE COPY if vision provided an improved suggestion
                let nextCopy = selectedCopy;
                if (res.data.suggested_copy) {
                    nextCopy = selectedCopy ? { ...selectedCopy, headline: res.data.suggested_copy } : ({ 
                        id: 'vision_1', 
                        headline: res.data.suggested_copy, 
                        primaryText: '', 
                        imageSuggestion: '', 
                        isAI: false 
                    } as CopyVariant);
                    setSelectedCopy(nextCopy);
                }
                
                addToSessionHistory(nextVisual, nextCopy);
                handleSaveDraft(nextVisual); 
                setShowVisualLab(true);
            } else {
                alert("The API returned an empty image.");
            }
        } catch (err: any) {
            const errorDetail = err.response?.data?.detail || err.message || "Unknown error";
            alert(`API Error: ${errorDetail}`);
            console.error(err);
        }

        setLoadingImage(false);
    };


    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            setVisual(prev => ({
                ...prev,
                imageB64: result.split(',')[1],
                previewUrl: result,
                predictedRoas: STYLE_OPTIONS.find(s => s.id === prev.style)?.roas || 4.2,
                status: "generated", // Treat manual upload as a successful generation for pipeline continuity
            }));
            setShowVisualLab(true);
        };
        reader.readAsDataURL(file);
    };

    return (
        <>
            <div className="flex flex-col h-full bg-[#050507]">
            <div className="flex items-center px-6 py-4 border-b border-white/5" style={{ background: "rgba(8,8,12,0.8)", backdropFilter: "blur(20px)" }}>
                {STEPS.map((s, i) => {
                    const Icon = s.icon;
                    const active = step === s.id;
                    const done = step > s.id;
                    const reachable = s.id <= step || (winner && s.id <= step + 1) || (done);
                    const clickable = reachable;
                    return (
                        <div key={s.id} className="flex items-center">
                            <button onClick={() => clickable && goTo(s.id)} disabled={!clickable}
                                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all ${clickable ? "cursor-pointer hover:bg-white/4" : "cursor-not-allowed opacity-40"}`}
                                style={{ background: active ? `${color}15` : done ? "rgba(16,185,129,0.08)" : "transparent", border: active ? `1px solid ${color}30` : "1px solid transparent" }}>
                                <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                                    style={{ background: done ? "#10b981" : active ? color : "rgba(255,255,255,0.06)" }}>
                                    {done ? <CheckCircle className="w-3.5 h-3.5 text-white" /> : <Icon className="w-3 h-3 text-white" />}
                                </div>
                                <div className="text-left hidden sm:block">
                                    <p className="text-[10px] font-black" style={{ color: active ? color : done ? "#10b981" : "#71717a" }}>{s.label}</p>
                                    <p className="text-[7px] text-zinc-700">{s.sublabel}</p>
                                </div>
                            </button>
                            {i < STEPS.length - 1 && (
                                <div className="w-8 h-px mx-1 flex-shrink-0" style={{ background: step > s.id ? "#10b98160" : "rgba(255,255,255,0.06)" }} />
                            )}
                        </div>
                    );
                })}

                <div className="ml-auto flex items-center gap-3">
                    <button onClick={() => setStep(1)} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-[10px] font-black hover:bg-white/10 hover:border-white/20 transition-all">
                        <FolderOpen className="w-3.5 h-3.5 text-indigo-400" />
                        {lang === 'es' ? 'VER BORRADORES' : 'VIEW DRAFTS'}
                        <span className="ml-1 w-4 h-4 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[8px]">{drafts.length}</span>
                    </button>
                    {step > 1 && (
                        <button onClick={() => { setWinner(null); setStep(1); }} className="p-2 rounded-lg text-zinc-600 hover:text-red-400 transition-all">
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            {/* Winner summary pill */}
            <div className="flex items-center px-6 py-2 border-b border-white/5 bg-white/[0.02]">
                {winner && (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                        <Trophy className="w-3 h-3 text-amber-400" />
                        <span className="text-[9px] font-black text-zinc-400">{winner.name.length > 28 ? winner.name.slice(0, 28) + "…" : winner.name}</span>
                        <span className="text-[8px] font-black text-emerald-400">{winner.roas}x</span>
                    </div>
                )}
            </div>

            {/* ── Step content ── */}
            <div className="flex-grow overflow-y-auto">
                <AnimatePresence mode="wait">
                    {/* ══════════ STEP 1: Winner DNA Selection ══════════ */}
                    {step === 1 && (
                        <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-6 max-w-4xl mx-auto">
                            <div className="mb-8 flex items-center justify-between">
                                <div>
                                    <h2 className="text-white font-black text-2xl tracking-tight">1. Selecciona tu ADN Base</h2>
                                    <p className="text-zinc-500 text-sm mt-1">Elige el post o campaña con los mejores resultados para clonar su éxito.</p>
                                </div>
                            </div>

                            {/* Drafts Gallery */}
                            {drafts.length > 0 && (
                                <div className="mb-10">
                                    <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                        <Layers size={14} /> Borradores Recientes
                                    </h3>
                                    <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-3">
                                        {drafts.map(d => (
                                            <div key={d.id} className="group relative aspect-[3/4] rounded-xl border border-white/5 bg-black overflow-hidden hover:border-indigo-500/50 transition-all cursor-pointer" onClick={() => handleLoadDraft(d)}>
                                                <img src={d.previewUrl} className="w-full h-full object-cover opacity-50 group-hover:opacity-100 transition-opacity" />
                                                <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black to-transparent">
                                                    <p className="text-[7px] font-black text-white truncate">{d.name}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-20">
                                {allWinners.map((w, idx) => (
                                    <motion.button 
                                        key={w.id} 
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: idx * 0.05 }}
                                        whileHover={{ scale: 1.01 }} 
                                        whileTap={{ scale: 0.98 }}
                                        onClick={() => handleSelectWinner(w)}
                                        className="p-5 rounded-3xl text-left transition-all border group relative overflow-hidden"
                                        style={{
                                            background: winner?.id === w.id ? `${color}15` : "rgba(255,255,255,0.02)",
                                            borderColor: winner?.id === w.id ? `${color}50` : "rgba(255,255,255,0.08)",
                                        }}>
                                        
                                        {winner?.id === w.id && (
                                            <div className="absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 flex items-end justify-center pb-4 rotate-45" style={{ background: color }}>
                                                <CheckCircle className="w-5 h-5 text-white -rotate-45" />
                                            </div>
                                        )}

                                        {w.imageUrl ? (
                                            <div className="w-full aspect-video rounded-2xl bg-black mb-6 overflow-hidden border border-white/5 relative">
                                                <img src={w.imageUrl.startsWith('http') || w.imageUrl.startsWith('/') ? w.imageUrl : `/assets/${w.imageUrl}`} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500" />
                                            </div>
                                        ) : (
                                            <div className="w-full aspect-video rounded-2xl bg-white/[0.02] mb-6 flex items-center justify-center border border-white/5">
                                                <Layers className="text-white/10 w-10 h-10" />
                                            </div>
                                        )}

                                        <div className="flex justify-between items-start">
                                            <div className="space-y-3">
                                                <div className="flex gap-2">
                                                    <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full"
                                                        style={{ color: w.type === "campaign" ? "#8b5cf6" : "#06b6d4", background: w.type === "campaign" ? "#8b5cf620" : "#06b6d420" }}>
                                                        {w.type === "campaign" ? "Campaña" : "Asset"}
                                                    </span>
                                                    <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">{w.platform}</span>
                                                </div>
                                                <h4 className="text-white font-black text-sm leading-tight group-hover:text-indigo-400 transition-colors uppercase">{w.name}</h4>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-black text-xl leading-none" style={{ color: w.roas >= activeClient.kpiConfig.targetRoas ? "#10b981" : "#f59e0b" }}>{w.roas}x</p>
                                                <p className="text-zinc-600 text-[8px] font-bold uppercase tracking-widest mt-1">ROAS</p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-white/5">
                                            {[
                                                { label: "CTR", value: `${w.ctr}%`, color: "#22d3ee" },
                                                { label: "Conv.", value: w.conversions, color: "#a855f7" },
                                                { label: "Spend", value: `$${w.spend?.toFixed(0) ?? "–"}`, color: "#94a3b8" },
                                            ].map(m => (
                                                <div key={m.label} className="p-2 rounded-2xl bg-white/[0.02] border border-white/5">
                                                    <p className="text-white text-xs font-black">{m.value}</p>
                                                    <p className="text-zinc-600 text-[7px] font-black uppercase">{m.label}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </motion.button>
                                ))}
                            </div>

                            <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black to-transparent flex justify-center">
                                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                                    onClick={next} disabled={!winner}
                                    className="flex items-center gap-3 px-10 py-4 rounded-2xl font-black text-sm text-white disabled:opacity-30"
                                    style={{ background: `linear-gradient(135deg, ${color}cc, ${color})`, boxShadow: `0 10px 40px ${color}50` }}>
                                    Configurar Estratégia <ChevronRight size={18} />
                                </motion.button>
                            </div>
                        </motion.div>
                    )}

                    {/* ══════════ STEP 2: Strategic Context ══════════ */}
                    {step === 2 && (
                        <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col h-full">
                            <div className="flex-1 overflow-y-auto p-6 max-w-2xl mx-auto w-full" style={{ maxHeight: "calc(100vh - 175px)" }}>
                            <div className="mb-10">
                                <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 mx-auto mb-4">
                                    <Target className="w-8 h-8 text-indigo-400" />
                                </div>
                                <h2 className="text-white font-black text-2xl tracking-tight">2. Contexto Estratégico</h2>
                                <p className="text-zinc-500 text-sm mt-2">Define las metas de tu nuevo creativo antes de empezar la generación.</p>
                            </div>

                            <div className="space-y-6 text-left">
                                {/* ── Winner DNA Panel: image + metrics + insights ── */}
                                {winner && (
                                    <div className="rounded-2xl border border-amber-500/20 overflow-hidden" style={{ background: "rgba(245,158,11,0.04)" }}>
                                        {/* Header */}
                                        <div className="flex items-center gap-3 px-4 py-3 border-b border-amber-500/10">
                                            <Trophy size={14} className="text-amber-400 flex-shrink-0" />
                                            <p className="text-[9px] font-black text-amber-400 uppercase tracking-widest flex-1">ADN Ganador</p>
                                            <button onClick={() => setStep(1)} className="text-[8px] text-zinc-600 hover:text-white transition-colors flex items-center gap-1 uppercase font-black">
                                                <Edit3 size={9} /> Cambiar
                                            </button>
                                        </div>

                                        {/* Image + Metrics side by side */}
                                        <div className="flex gap-4 p-4">
                                            {winner.imageUrl ? (
                                                <img src={winner.imageUrl} alt={winner.name}
                                                    className="w-24 h-24 rounded-xl object-cover flex-shrink-0 border border-white/10" />
                                            ) : (
                                                <div className="w-24 h-24 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center flex-shrink-0">
                                                    <ImageIcon className="w-6 h-6 text-zinc-700" />
                                                </div>
                                            )}
                                            <div className="flex-1 min-w-0">
                                                <p className="text-white font-black text-sm leading-tight truncate mb-2">{winner.name}</p>
                                                <p className="text-zinc-500 text-[9px] mb-3">{winner.platform} · {winner.format || "Feed"}</p>
                                                <div className="grid grid-cols-3 gap-1.5">
                                                    {[
                                                        { l: "ROAS", v: `${winner.roas}x`, c: "#10b981" },
                                                        { l: "CTR",  v: `${winner.ctr}%`,  c: "#06b6d4" },
                                                        { l: "Spend",v: `$${(winner.spend||0).toLocaleString()}`, c: "#8b5cf6" },
                                                    ].map(m => (
                                                        <div key={m.l} className="rounded-lg bg-zinc-900/80 px-2 py-1.5 text-center">
                                                            <p className="font-black text-xs" style={{ color: m.c }}>{m.v}</p>
                                                            <p className="text-zinc-600 text-[7px] font-bold uppercase">{m.l}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* DNA Insights */}
                                        <div className="px-4 pb-4 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Patrones de ADN</p>
                                                <button onClick={analyzeDNA} disabled={isAnalyzingDNA}
                                                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[8px] font-black disabled:opacity-50 transition-all"
                                                    style={{ background: `${color}15`, color, border: `1px solid ${color}30` }}>
                                                    {isAnalyzingDNA
                                                        ? <><Loader2 className="w-2.5 h-2.5 animate-spin" /> Analizando…</>
                                                        : <><Sparkles className="w-2.5 h-2.5" /> {dnaInsights.length ? "Re-analizar" : "Extraer ADN"}</>
                                                    }
                                                </button>
                                            </div>
                                            {dnaInsights.length > 0 ? (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {dnaInsights.map((ins, i) => (
                                                        <span key={i} className="px-2 py-1 rounded-lg text-[8px] font-bold"
                                                            style={{ background: `${color}12`, color, border: `1px solid ${color}25` }}>
                                                            {ins}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="text-zinc-700 text-[9px]">
                                                    {isAnalyzingDNA ? "Extrayendo patrones visuales y de copy…" : "Haz clic en \"Extraer ADN\" para analizar los factores de éxito del ganador."}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                <div className="p-6 rounded-3xl bg-indigo-500/5 border border-indigo-500/15 space-y-6">
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                            <Layers size={14} className="text-indigo-400" />
                                            <label className="text-[10px] font-black text-white uppercase tracking-widest block">
                                                Campaña de Destino / Meta-Contexto
                                            </label>
                                        </div>
                                        <select 
                                            value={targetCampaign} 
                                            onChange={e => {
                                                const val = e.target.value;
                                                setTargetCampaign(val);
                                                const found = activeClient.campaigns.find(c => c.id === val);
                                                if (found) {
                                                    setOverrideObjective(found.objective);
                                                    setOverrideRoas(found.roas || activeClient.kpiConfig.targetRoas);
                                                }
                                            }}
                                            className="w-full px-5 py-3.5 rounded-2xl bg-zinc-950 border border-white/10 text-xs text-white focus:outline-none focus:border-indigo-500 transition-all font-bold appearance-none"
                                        >
                                            <option value="">🤖 Generación Autónoma (Campaña Nueva)</option>
                                            {activeClient.campaigns.map(c => (
                                                <option key={c.id} value={c.id}>{c.platform.toUpperCase()} — {c.name} ({c.objective})</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between pl-1">
                                                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Objetivo IA</p>
                                                <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20">
                                                    <Sparkles size={8} className="text-indigo-400" />
                                                    <span className="text-[7px] font-black text-indigo-400 uppercase tracking-tight">Recomendado</span>
                                                </div>
                                            </div>
                                            <select 
                                                value={overrideObjective}
                                                onChange={e => setOverrideObjective(e.target.value)}
                                                className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white font-black outline-none focus:border-indigo-500/50 transition-all"
                                            >
                                                <option value="sales">Ventas (SALES)</option>
                                                <option value="leads">Conversiones (LEADS)</option>
                                                <option value="traffic">Tráfico (TRAFFIC)</option>
                                                <option value="branding">Alcance (BRANDING)</option>
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest pl-1">Target ROAS/KPI</p>
                                            <div className="relative">
                                                <input 
                                                    type="number" step="0.1"
                                                    value={overrideRoas}
                                                    onChange={e => setOverrideRoas(parseFloat(e.target.value))}
                                                    className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white font-black outline-none focus:border-indigo-500/50 transition-all"
                                                />
                                                <span className="absolute right-4 top-3 text-[10px] text-zinc-600 font-black">x</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                                        <Sparkles size={14} className="text-indigo-400" />
                                        <p className="text-[9px] text-indigo-200/60 leading-tight">
                                            La IA optimizará la narrativa y estética visual para maximizar estos objetivos específicos.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* ── Visual Strategy: Format + Style (Step 2 — defines creative DNA before generation) ── */}
                            {!isGoogleSearch && (
                            <div className="mt-4 space-y-4 p-4 rounded-2xl border border-white/5" style={{ background: "rgba(255,255,255,0.015)" }}>
                                <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Estrategia Visual</p>
                                <div className="grid grid-cols-2 gap-4">
                                    {/* Format selector */}
                                    <div>
                                        <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mb-2">Formato</p>
                                        <div className="space-y-1.5">
                                            {Object.entries(FORMATS).map(([key, fmt]) => (
                                                <button key={key} onClick={() => setVisual(prev => ({ ...prev, format: key }))}
                                                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg border transition-all text-left"
                                                    style={{
                                                        background: visual.format === key ? `${color}15` : "rgba(255,255,255,0.02)",
                                                        borderColor: visual.format === key ? `${color}40` : "rgba(255,255,255,0.06)",
                                                    }}>
                                                    <div className="border border-zinc-600 rounded-sm flex-shrink-0"
                                                        style={{ width: fmt.w / 2, height: fmt.h / 2, borderColor: visual.format === key ? color : undefined }} />
                                                    <div>
                                                        <p className="text-[9px] font-black" style={{ color: visual.format === key ? color : "#a1a1aa" }}>{fmt.name}</p>
                                                        <p className="text-[7px] text-zinc-600">{fmt.ratio} · {fmt.px}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    {/* Style selector */}
                                    <div>
                                        <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mb-2">Estilo Visual</p>
                                        <div className="space-y-1.5">
                                            {STYLE_OPTIONS.map(s => (
                                                <button key={s.id} onClick={() => setVisual(prev => ({ ...prev, style: s.id }))}
                                                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg border transition-all text-left"
                                                    style={{
                                                        background: visual.style === s.id ? `${s.color}15` : "rgba(255,255,255,0.02)",
                                                        borderColor: visual.style === s.id ? `${s.color}40` : "rgba(255,255,255,0.06)",
                                                    }}>
                                                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: s.color }} />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-[9px] font-bold truncate" style={{ color: visual.style === s.id ? s.color : "#a1a1aa" }}>{s.label}</p>
                                                    </div>
                                                    <span className="text-[8px] font-black flex-shrink-0" style={{ color: s.color }}>{s.roas}x</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            )}

                            {/* ── Generation Mode Selector (hidden for Google Search text ads) ── */}
                            {!isGoogleSearch && (
                            <div className="mt-6 space-y-4 p-5 rounded-2xl border border-white/5" style={{ background: "rgba(255,255,255,0.015)" }}>
                                <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Tipo de Generación Creativa</p>
                                <div className="grid grid-cols-2 gap-3">
                                    {([
                                        { id: "new", emoji: "🆕", label: "Nueva Imagen", sub: "Concepto fresco — SaaS, branding, ideas", col: color },
                                        { id: "variation", emoji: "🔄", label: "Variación de Producto", sub: "Mismo producto, distinto escenario", col: "#f59e0b" },
                                    ] as const).map(m => (
                                        <button key={m.id} onClick={() => setGenerationMode(m.id)}
                                            className="p-3 rounded-xl text-left border transition-all"
                                            style={{
                                                background: generationMode === m.id ? `${m.col}15` : "rgba(255,255,255,0.02)",
                                                borderColor: generationMode === m.id ? `${m.col}50` : "rgba(255,255,255,0.07)",
                                            }}>
                                            <div className="text-lg mb-1">{m.emoji}</div>
                                            <p className="text-[10px] font-black" style={{ color: generationMode === m.id ? m.col : "#a1a1aa" }}>{m.label}</p>
                                            <p className="text-[8px] text-zinc-600 mt-0.5 leading-tight">{m.sub}</p>
                                        </button>
                                    ))}
                                </div>

                                {generationMode === "variation" && (
                                    <div className="space-y-4 pt-2">
                                        <div>
                                            <label className="text-[8px] font-black text-amber-400 uppercase tracking-widest block mb-1.5">
                                                🔒 Producto a mantener (descripción exacta)
                                            </label>
                                            <input
                                                value={productDescription}
                                                onChange={e => setProductDescription(e.target.value)}
                                                placeholder="ej: abrigo de lana beige, iPhone 15 Pro, libro Atomic Habits…"
                                                className="w-full bg-zinc-900 border border-amber-500/30 rounded-xl px-3 py-2.5 text-white text-xs placeholder-zinc-600 focus:outline-none focus:border-amber-500/60"
                                            />
                                            <p className="text-[8px] text-zinc-600 mt-1">Gemini analizará el tipo de producto e inteligentemente lo mostrará vestido/usado/sostenido según corresponda.</p>
                                        </div>
                                        <div>
                                            <label className="text-[8px] font-black text-amber-400 uppercase tracking-widest block mb-1.5">
                                                🎬 Escenario de fondo
                                            </label>
                                            <div className="grid grid-cols-4 gap-1.5">
                                                {PIPELINE_VARIATION_SETTINGS.map((vs, i) => (
                                                    <button key={i} onClick={() => setVariationSetting(i)}
                                                        className="p-2 rounded-xl text-center border transition-all"
                                                        style={{
                                                            background: variationSetting === i ? "#f59e0b15" : "rgba(255,255,255,0.02)",
                                                            borderColor: variationSetting === i ? "#f59e0b50" : "rgba(255,255,255,0.06)",
                                                        }}>
                                                        <div className="text-base">{vs.emoji}</div>
                                                        <p className="text-[7px] font-bold mt-0.5 leading-tight"
                                                            style={{ color: variationSetting === i ? "#f59e0b" : "#71717a" }}>
                                                            {vs.label}
                                                        </p>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                            )}

                            </div>{/* ── end scroll wrapper ── */}

                            {/* ── Sticky footer: action buttons outside scroll ── */}
                            <div className="flex-shrink-0 px-6 py-4 border-t border-white/5 flex flex-col items-center gap-3" style={{ background: "rgba(5,5,7,0.95)" }}>
                                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                                    onClick={() => {
                                        if (generationMode === "variation" && productDescription.trim()) {
                                            const vs = PIPELINE_VARIATION_SETTINGS[variationSetting];
                                            const fallbackPrompt = [
                                                `Subject: ${productDescription.trim()}, ${vs.sceneContext}. Product is the absolute hero.`,
                                                `Setting: ${vs.setting}.`,
                                                `Lighting: ${vs.lighting}.`,
                                                `Mood: authentic ${vs.label} editorial photography.`,
                                                `Technical: ${vs.technical}`,
                                            ].join("\n\n");
                                            setVisual(prev => ({ ...prev, technicalPrompt: fallbackPrompt }));
                                        }
                                        generateCopy();
                                    }}
                                    disabled={loadingCopy}
                                    className="flex items-center gap-3 px-10 py-3.5 rounded-2xl font-black text-sm text-white disabled:opacity-40 w-full max-w-xs justify-center"
                                    style={{ background: `linear-gradient(135deg, ${color}cc, ${color})`, boxShadow: `0 6px 24px ${color}40` }}>
                                    {loadingCopy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles size={16} />}
                                    {loadingCopy ? "Generando con IA…" : isGoogleSearch ? "3. Generar RSA con IA" : "3. Proceder al Copy Lab"}
                                    {!loadingCopy && <ChevronRight size={16} />}
                                </motion.button>
                                <button onClick={back} className="text-[10px] font-black text-zinc-600 hover:text-white transition-colors uppercase tracking-widest flex items-center gap-1">
                                    <ArrowLeft size={10} /> Volver a Selección de DNA
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* ══════════ STEP 3: AI Copy Lab ══════════ */}
                    {step === 3 && (
                        <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-6 max-w-3xl mx-auto">
                            <div className="flex items-center justify-between mb-6">
                                <div>
                                    <h2 className="text-white font-black text-xl tracking-tight">3. IA Copy Lab</h2>
                                    <p className="text-zinc-500 text-xs mt-0.5">Gemini genera copy optimizado a partir del DNA de {winner?.name}</p>
                                </div>
                                <button onClick={generateCopy}
                                    className="flex items-center gap-2 px-4 py-2 rounded-xl font-black text-xs text-white"
                                    style={{ background: `${color}20`, border: `1px solid ${color}40`, color }}>
                                    {loadingCopy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                                    {copyVariants.length ? "Regenerar" : "Generar con IA"}
                                </button>
                            </div>

                            {/* ── RSA Editor (Google Search only) ── */}
                            {isGoogleSearch && (visual.rsaHeadlines?.length ?? 0) > 0 && (
                                <div className="mb-5 rounded-2xl border border-[#4285F4]/30 p-4 space-y-4" style={{ background: "rgba(66,133,244,0.05)" }}>
                                    <p className="text-[#4285F4] font-black text-xs uppercase tracking-widest flex items-center gap-1.5">
                                        <Shield className="w-3.5 h-3.5" /> RSA Headlines — máx. 30 chars cada uno
                                    </p>
                                    {(visual.rsaHeadlines || []).map((h, i) => (
                                        <div key={i} className="space-y-1">
                                            <div className="flex justify-between">
                                                <span className="text-zinc-500 text-[9px] font-bold uppercase">Headline {i + 1}</span>
                                                <span className={`text-[9px] font-black ${h.length > 30 ? "text-rose-500" : h.length > 25 ? "text-amber-400" : "text-zinc-500"}`}>{h.length}/30</span>
                                            </div>
                                            <input value={h} maxLength={30}
                                                onChange={e => {
                                                    const updated = [...(visual.rsaHeadlines || [])];
                                                    updated[i] = e.target.value;
                                                    setVisual(prev => ({ ...prev, rsaHeadlines: updated }));
                                                }}
                                                className="w-full bg-zinc-900 border rounded-xl px-3 py-2 text-white text-xs font-semibold focus:outline-none transition-colors"
                                                style={{ borderColor: h.length > 30 ? "#f43f5e" : "#3f3f46" }}
                                            />
                                        </div>
                                    ))}
                                    <p className="text-[#4285F4] font-black text-xs uppercase tracking-widest mt-1 flex items-center gap-1.5">
                                        <Shield className="w-3.5 h-3.5" /> RSA Descriptions — máx. 90 chars cada una
                                    </p>
                                    {(visual.rsaDescriptions || []).map((d, i) => (
                                        <div key={i} className="space-y-1">
                                            <div className="flex justify-between">
                                                <span className="text-zinc-500 text-[9px] font-bold uppercase">Description {i + 1}</span>
                                                <span className={`text-[9px] font-black ${d.length > 90 ? "text-rose-500" : d.length > 80 ? "text-amber-400" : "text-zinc-500"}`}>{d.length}/90</span>
                                            </div>
                                            <textarea value={d} maxLength={90} rows={2}
                                                onChange={e => {
                                                    const updated = [...(visual.rsaDescriptions || [])];
                                                    updated[i] = e.target.value;
                                                    setVisual(prev => ({ ...prev, rsaDescriptions: updated }));
                                                }}
                                                className="w-full bg-zinc-900 border rounded-xl px-3 py-2 text-white text-xs font-semibold focus:outline-none resize-none transition-colors"
                                                style={{ borderColor: d.length > 90 ? "#f43f5e" : "#3f3f46" }}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* DNA context pill */}
                            {winner && (
                                <div className="flex items-center gap-3 mb-4 p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                                    <Trophy className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                                    <p className="text-zinc-400 text-[9px]">
                                        DNA: <span className="text-white font-bold">{winner.name}</span> · 
                                        {lang === 'es' ? ' Objetivo: ' : ' Objective: '} <span className="text-indigo-400 font-bold">{(overrideObjective || winner.objective || 'SALES').toUpperCase()}</span> · 
                                        Target: <span className="text-emerald-400 font-bold">{overrideRoas || activeClient.kpiConfig.targetRoas}x</span>
                                    </p>
                                    <button onClick={() => setStep(1)} className="ml-auto text-[8px] text-zinc-600 hover:text-white transition-colors flex items-center gap-1">
                                        <Edit3 className="w-2.5 h-2.5" /> cambiar
                                    </button>
                                </div>
                            )}

                            {loadingCopy ? (
                                <div className="flex flex-col items-center justify-center py-16 space-y-4">
                                    <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.2 }}>
                                        <Sparkles className="w-10 h-10" style={{ color }} />
                                    </motion.div>
                                    <p className="text-white font-black">Gemini está escribiendo tu copy...</p>
                                    <p className="text-zinc-600 text-xs">Analizando DNA → KPIs → Plataforma → Audiencia</p>
                                </div>
                            ) : copyVariants.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-16 space-y-4">
                                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: `${color}10`, border: `1px dashed ${color}30` }}>
                                        <Sparkles className="w-7 h-7" style={{ color }} />
                                    </div>
                                    <p className="text-zinc-500 font-bold text-sm">Haz clic en "Generar con IA" para comenzar</p>
                                    <p className="text-zinc-700 text-xs max-w-xs text-center">Gemini 1.5 Pro analizará el DNA del winner y generará headline + copy + sugerencia de imagen.</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {copyVariants.map(v => (
                                        <motion.div key={v.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                                            onClick={() => setSelectedCopy(v)}
                                            className="p-4 rounded-2xl cursor-pointer border transition-all"
                                            style={{ background: selectedCopy?.id === v.id ? `${color}08` : "rgba(255,255,255,0.02)", borderColor: selectedCopy?.id === v.id ? `${color}40` : "rgba(255,255,255,0.06)" }}>
                                            <div className="flex items-center gap-2 mb-3">
                                                {v.isAI && <span className="px-1.5 py-0.5 rounded-full text-[7px] font-black" style={{ background: `${color}20`, color }}>✦ IA Gemini 2.5</span>}
                                                <span className="px-1.5 py-0.5 rounded-full text-[7px] font-black text-white bg-white/10 uppercase">{winner.platform}</span>
                                                {selectedCopy?.id === v.id && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 ml-auto" />}
                                            </div>
                                            {/* Editable headline */}
                                            <div className="mb-2">
                                                <label className="text-[7px] text-zinc-600 font-bold uppercase tracking-widest">Headline</label>
                                                <p className="text-white font-black text-sm mt-0.5" contentEditable suppressContentEditableWarning
                                                    onBlur={e => {
                                                        const txt = e.currentTarget.textContent || "";
                                                        setCopyVariants(prev => prev.map(x => x.id === v.id ? { ...x, headline: txt } : x));
                                                        if (selectedCopy?.id === v.id) setSelectedCopy(p => p ? { ...p, headline: txt } : p);
                                                    }}>
                                                    {v.headline}
                                                </p>
                                            </div>
                                            {/* Editable body */}
                                            <div className="mb-2">
                                                <label className="text-[7px] text-zinc-600 font-bold uppercase tracking-widest">Body Copy</label>
                                                <p className="text-zinc-300 text-xs mt-0.5 whitespace-pre-line" contentEditable suppressContentEditableWarning
                                                    onBlur={e => {
                                                        const txt = e.currentTarget.textContent || "";
                                                        setCopyVariants(prev => prev.map(x => x.id === v.id ? { ...x, primaryText: txt } : x));
                                                        if (selectedCopy?.id === v.id) setSelectedCopy(p => p ? { ...p, primaryText: txt } : p);
                                                    }}>
                                                    {v.primaryText}
                                                </p>
                                            </div>
                                            {/* Image suggestion */}
                                            <div className="mt-3 p-2.5 rounded-xl" style={{ background: "rgba(139,92,246,0.06)", border: "1px solid rgba(139,92,246,0.15)" }}>
                                                <p className="text-[7px] text-purple-400 font-black uppercase tracking-widest mb-1">💡 Sugerencia de imagen (fluye al paso 4)</p>
                                                <p className="text-purple-300 text-[9px] font-mono">{v.imageSuggestion}</p>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            )}

                            <div className="flex items-center justify-between mt-6">
                                <button onClick={back} className="flex items-center gap-1.5 text-zinc-500 hover:text-white text-xs font-bold transition-colors">
                                    <ArrowLeft className="w-3.5 h-3.5" /> Volver
                                </button>
                                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                                    onClick={() => {
                                        // VARIATION MODE: keep the pre-built variation prompt from Gemini
                                        // NEW MODE: use AI image suggestion from copy
                                        const suggestion = selectedCopy?.imageSuggestion;
                                        const isValidSuggestion = suggestion && !suggestion.startsWith("N/A") && generationMode !== "variation";
                                        if (isValidSuggestion) {
                                            setVisual(prev => ({ ...prev, technicalPrompt: suggestion }));
                                        }
                                        next();
                                    }}
                                    disabled={isGoogleSearch
                                        ? !((visual.rsaHeadlines?.length ?? 0) > 0 || !!selectedCopy)
                                        : !selectedCopy}
                                    className="flex items-center gap-2 px-6 py-3 rounded-xl font-black text-sm text-white disabled:opacity-30"
                                    style={{ background: `linear-gradient(135deg, ${color}cc, ${color})`, boxShadow: `0 6px 24px ${color}40` }}>
                                    {isGoogleSearch ? "4. Ver Preview del Anuncio" : "4. Ir al Visual Lab"} <ChevronRight className="w-4 h-4" />
                                </motion.button>
                            </div>
                        </motion.div>
                    )}

                    {/* ══════════ STEP 4: Visual Lab ══════════ */}
                    {step === 4 && (
                        <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                            <div className="flex flex-col lg:flex-row h-full" style={{ minHeight: "calc(100vh - 140px)" }}>
                                {/* Controls */}
                                <div className="w-full lg:w-[380px] flex-shrink-0 border-b lg:border-b-0 lg:border-r border-white/5 overflow-y-auto p-5 pb-32 space-y-5">
                                    <div>
                                        <h2 className="text-white font-black text-base tracking-tight">
                                        {isGoogleSearch ? "4. Preview · Google Search Ad" : "4. Visual Lab"}
                                    </h2>

                                    {/* ── Google SERP Mockup ── */}
                                    {isGoogleSearch && (
                                        <div className="mt-4 space-y-3">
                                            <p className="text-zinc-600 text-[9px]">Vista previa de cómo se verá en resultados de búsqueda</p>
                                            <div className="rounded-2xl bg-white p-5 shadow-xl space-y-1.5">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <div className="w-6 h-6 rounded-full bg-zinc-100 flex items-center justify-center border border-zinc-200">
                                                        <span className="text-[#4285F4] text-[10px] font-black">G</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-[11px] text-zinc-800 font-medium block">{activeClient?.name?.toLowerCase().replace(/\s+/g,"")}.com</span>
                                                        <span className="text-[10px] text-zinc-500">https://www.{activeClient?.name?.toLowerCase().replace(/\s+/g,"")}.com</span>
                                                    </div>
                                                    <span className="ml-auto text-[10px] border border-zinc-300 text-zinc-600 px-1.5 py-0.5 rounded">Anuncio</span>
                                                </div>
                                                <h3 className="text-[#1a0dab] text-base font-medium leading-snug">
                                                    {(visual.rsaHeadlines || []).slice(0, 3).join(" · ") || "Headline 1 · Headline 2 · Headline 3"}
                                                </h3>
                                                <p className="text-zinc-700 text-[12px] leading-relaxed">
                                                    {(visual.rsaDescriptions || [])[0] || "Descripción del anuncio según el contexto de búsqueda del usuario."}
                                                </p>
                                            </div>
                                            {/* Char validation */}
                                            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 space-y-1.5">
                                                <p className="text-[8px] font-black uppercase tracking-widest text-zinc-500 mb-2">Validación RSA</p>
                                                {(visual.rsaHeadlines || []).map((h, i) => (
                                                    <div key={i} className="flex justify-between text-[10px]">
                                                        <span className="text-zinc-400 truncate max-w-[70%]">H{i+1}: {h || "(vacío)"}</span>
                                                        <span className={(h?.length || 0) > 30 ? "text-rose-500 font-black" : "text-emerald-400 font-black"}>{h?.length || 0}/30 {(h?.length || 0) <= 30 ? "✓" : "✗"}</span>
                                                    </div>
                                                ))}
                                                {(visual.rsaDescriptions || []).map((d, i) => (
                                                    <div key={i} className="flex justify-between text-[10px]">
                                                        <span className="text-zinc-400 truncate max-w-[70%]">D{i+1}: {d?.slice(0,35) || "(vacío)"}…</span>
                                                        <span className={(d?.length || 0) > 90 ? "text-rose-500 font-black" : "text-emerald-400 font-black"}>{d?.length || 0}/90 {(d?.length || 0) <= 90 ? "✓" : "✗"}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                        <p className="text-zinc-600 text-[9px] mt-0.5">Prompt técnico + generación de imagen</p>
                                    </div>

                                    {/* Style */}
                                    <div>
                                        <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-2">Estilo visual</p>
                                        <div className="grid grid-cols-2 gap-1.5">
                                            {STYLE_OPTIONS.map(s => (
                                                <button key={s.id} onClick={() => setVisual(prev => ({ ...prev, style: s.id, predictedRoas: s.roas }))}
                                                    className="p-2.5 rounded-xl text-left border transition-all"
                                                    style={{ background: visual.style === s.id ? `${s.color}12` : "rgba(255,255,255,0.02)", borderColor: visual.style === s.id ? `${s.color}40` : "rgba(255,255,255,0.06)" }}>
                                                    <p className="text-[9px] font-black" style={{ color: visual.style === s.id ? s.color : "#a1a1aa" }}>{s.label}</p>
                                                    <p className="text-[7px] font-bold mt-0.5" style={{ color: s.color }}>{s.roas}x ROAS</p>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Format */}
                                    <div>
                                        <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-2">Formato</p>
                                        <div className="flex gap-2 flex-wrap">
                                            {Object.entries(FORMATS).map(([key, f]) => (
                                                <button key={key} onClick={() => setVisual(prev => ({ ...prev, format: key }))}
                                                    className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-xl border transition-all min-w-[64px]"
                                                    style={{ background: visual.format === key ? `${color}12` : "rgba(255,255,255,0.02)", borderColor: visual.format === key ? `${color}40` : "rgba(255,255,255,0.06)" }}>
                                                    <div className="rounded border flex-shrink-0" style={{ width: `${f.w * 0.4}px`, height: `${f.h * 0.4}px`, borderColor: visual.format === key ? color : "#3f3f46", background: visual.format === key ? `${color}20` : "#0a0a10" }} />
                                                    <div className="text-center">
                                                        <p className="text-[8px] font-black uppercase" style={{ color: visual.format === key ? color : "#e4e4e7" }}>{f.name}</p>
                                                        <p className="text-[6px] text-zinc-500 font-bold tracking-wider">{f.ratio}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Technical prompt */}
                                    <div>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Prompt técnico (editable)</p>
                                            {selectedCopy?.imageSuggestion && (
                                                <button onClick={() => setVisual(prev => ({ ...prev, technicalPrompt: selectedCopy.imageSuggestion }))}
                                                    className="text-[7px] text-purple-400 hover:text-purple-300 flex items-center gap-1">
                                                    <Sparkles className="w-2.5 h-2.5" /> Reset IA
                                                </button>
                                            )}
                                        </div>
                                        <textarea value={visual.technicalPrompt} onChange={e => setVisual(prev => ({ ...prev, technicalPrompt: e.target.value }))}
                                            rows={6} placeholder="Describe la imagen con toda la especificación técnica: ángulo de cámara, iluminación, colores, composición, estilo..."
                                            className="w-full p-3 rounded-xl text-white text-[10px] font-mono resize-none focus:outline-none placeholder:text-zinc-700"
                                            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                                        <p className="text-[7px] text-zinc-700 mt-1">{visual.technicalPrompt.length} chars · más detalle = mejor resultado</p>
                                    </div>

                                    {/* Prediction */}
                                    <div className="p-3 rounded-xl" style={{ background: `${color}08`, border: `1px solid ${color}20` }}>
                                        <div className="flex items-center gap-4">
                                            <div>
                                                <p className="text-[7px] text-zinc-500 uppercase">ROAS pred.</p>
                                                <p className="text-xl font-black" style={{ color }}>{visual.predictedRoas.toFixed(1)}x</p>
                                            </div>
                                            <div>
                                                <p className="text-[7px] text-zinc-500 uppercase">Target</p>
                                                <p className="text-sm font-black" style={{ color: visual.predictedRoas >= activeClient.kpiConfig.targetRoas ? "#10b981" : "#f59e0b" }}>
                                                    {activeClient.kpiConfig.targetRoas}x {visual.predictedRoas >= activeClient.kpiConfig.targetRoas ? "✓" : "↓"}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[7px] text-zinc-500 uppercase">Formato</p>
                                                <p className="text-xs font-black text-white">{visual.format}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* AI Reasoning - MOVED FROM OVERLAY FOR BETTER VISIBILITY */}
                                    {visual.reasoning && (
                                        <motion.div 
                                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                                            className="p-4 rounded-2xl bg-[#0a0a0f]/80 backdrop-blur-xl border border-indigo-500/20 shadow-xl"
                                        >
                                            <div className="flex items-center gap-2 mb-2">
                                                 <div className="w-1 h-3 bg-indigo-500 rounded-full" />
                                                 <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Análisis de Performance AI</span>
                                            </div>
                                            <p className="text-[10px] text-zinc-400 leading-relaxed font-medium italic">
                                                "{visual.reasoning}"
                                            </p>
                                        </motion.div>
                                    )}

                                    <div className="flex items-center gap-2">
                                        <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                                            onClick={generateImage} disabled={loadingImage || !visual.technicalPrompt.trim()}
                                            className="flex-grow py-3 rounded-2xl font-black text-sm text-white flex items-center justify-center gap-2 disabled:opacity-40"
                                            style={{ background: `linear-gradient(135deg, ${color}cc, ${color})`, boxShadow: `0 6px 24px ${color}40` }}>
                                            {loadingImage ? <><Loader2 className="w-4 h-4 animate-spin" /> Generando...</> : <><Sparkles className="w-4 h-4" /> Generar con IA</>}
                                        </motion.button>
                                        <div className="relative group flex-shrink-0">
                                            <input type="file" accept="image/*" onChange={handleImageUpload}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                                            <button className="w-11 h-11 flex items-center justify-center rounded-2xl transition-all"
                                                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
                                                <Upload className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors" />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-2">
                                        <button onClick={back} className="flex items-center gap-1.5 text-zinc-600 hover:text-white text-xs font-bold transition-colors">
                                            <ArrowLeft className="w-3.5 h-3.5" /> Volver al Copy
                                        </button>
                                        <motion.button
                                            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                                            onClick={next}
                                            disabled={isGoogleSearch
                                                ? !((visual.rsaHeadlines?.length ?? 0) > 0)
                                                : !visual.previewUrl}
                                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black text-white disabled:opacity-30 transition-all"
                                            style={{ background: `linear-gradient(135deg, ${color}cc, ${color})`, boxShadow: `0 4px 16px ${color}40` }}>
                                            5. Configurar Publicación <ChevronRight className="w-3.5 h-3.5" />
                                        </motion.button>
                                    </div>

                                    {/* Action: Save Draft (Point 7) */}
                                    <div className="pt-2 border-t border-white/5 text-left">
                                        <button 
                                            onClick={handleSaveDraft}
                                            className="flex items-center gap-2 text-[9px] font-black text-zinc-500 hover:text-white transition-colors"
                                        >
                                            <Layers size={12} /> {lang === 'es' ? 'Guardar como Borrador' : 'Save as Draft'}
                                        </button>
                                    </div>

                                    {/* AI Context Card (Active DNA) */}
                                    <div className="p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/15">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Sparkles className="w-3 h-3 text-indigo-400" />
                                            <p className="text-[8px] font-black text-indigo-400 uppercase tracking-widest">{lang === 'es' ? 'ADN de Campaña Activo' : 'Active Campaign DNA'}</p>
                                        </div>
                                        <div className="space-y-1.5">
                                            <div className="flex justify-between items-center">
                                                <span className="text-[7px] text-zinc-500 uppercase">{lang === 'es' ? 'Objetivo:' : 'Objective:'}</span>
                                                <span className="text-[8px] text-white font-black">{(overrideObjective || winner?.objective || 'sales').toUpperCase()}</span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-[7px] text-zinc-500 uppercase">{lang === 'es' ? 'Meta ROAS:' : 'Target ROAS:'}</span>
                                                <span className="text-[8px] text-emerald-400 font-black">{overrideRoas || activeClient.kpiConfig.targetRoas}x</span>
                                            </div>
                                        </div>
                                        <p className="mt-2 text-[6.5px] text-zinc-600 leading-tight italic">
                                            {lang === 'es' ? '* La IA ajustará la estética para maximizar estos objetivos.' : '* AI will optimize aesthetics to maximize these goals.'}
                                        </p>
                                    </div>
                                </div>

                                {/* Preview panel */}
                                <div className="flex-grow flex items-center justify-center bg-[#040406] relative min-h-[400px] lg:min-h-0">
                                    <AnimatePresence mode="wait">
                                        {/* Session History (Intentos) Carousel */}
                                        {generations.length > 1 && (
                                            <div className="absolute top-8 left-8 flex flex-col gap-2 z-20">
                                                <p className="text-[7.5px] font-black text-white/40 uppercase tracking-widest mb-1">{lang === 'es' ? 'Intentos recientes' : 'Recent Attempts'}</p>
                                                <div className="flex gap-2">
                                                    {generations.map((gen, idx) => (
                                                        <button key={gen.id} 
                                                            onClick={() => { setVisual(gen.visual); setSelectedCopy(gen.copy); }}
                                                            className={`relative w-12 h-12 rounded-lg border-2 overflow-hidden transition-all transform hover:scale-110 ${visual.imageB64 === gen.visual.imageB64 ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-white/10 opacity-60 hover:opacity-100'}`}>
                                                            <img src={gen.visual.previewUrl || ""} className="w-full h-full object-cover" />
                                                            <div className="absolute inset-x-0 bottom-0 bg-black/60 text-[6px] text-white font-bold py-0.5 text-center">#{generations.length - idx}</div>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {loadingImage ? (
                                            <motion.div key="gen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center space-y-4">
                                                <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.4 }}
                                                    className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
                                                    <Sparkles className="w-7 h-7" style={{ color }} />
                                                </motion.div>
                                                <p className="text-white font-black">Generando imagen...</p>
                                                <p className="text-zinc-600 text-[10px] font-bold uppercase tracking-widest">
                                                    Powered by <span className="text-indigo-400">Imaginaria Engine</span>
                                                </p>
                                                <p className="text-zinc-700 text-[9px]">{visual.style} · {visual.format}</p>
                                            </motion.div>
                                        ) : visual.previewUrl ? (
                                            <motion.div key="img" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative max-h-full max-w-full p-6">
                                                <img src={visual.previewUrl} alt="Generated" className="max-h-[65vh] max-w-full rounded-2xl object-contain shadow-2xl" />
                                                {visual.status === "demo" && (
                                                    <div className="absolute top-8 left-8 px-2 py-0.5 rounded-full text-[7px] font-black text-yellow-400 bg-yellow-400/15 border border-yellow-400/20">PREVISUALIZACIÓN</div>
                                                )}
                                                <div className="absolute bottom-10 left-10 flex items-center gap-2">
                                                    <div className="px-3 py-1.5 rounded-lg bg-black/80 backdrop-blur text-white text-[10px] font-black uppercase tracking-widest border border-white/10 shadow-xl">
                                                        {visual.platform}
                                                    </div>
                                                    <button onClick={() => setShowVisualLab(true)} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest shadow-xl flex items-center gap-1.5 transition-all">
                                                        <Sparkles className="w-3 h-3" /> Suite Imaginaria
                                                    </button>
                                                </div>
                                                <div className="absolute top-8 right-8 flex flex-col items-end gap-2">
                                                    <div className="px-3 py-1.5 rounded-xl bg-black/80 backdrop-blur-xl border border-white/10 flex items-center gap-2 shadow-2xl">
                                                        <TrendingUp size={12} className="text-emerald-400" />
                                                        <span className="text-[10px] font-black text-white">{visual.predictedRoas.toFixed(2)}x ROAS pred.</span>
                                                    </div>
                                                    <div className="px-3 py-1.5 rounded-xl bg-black/80 backdrop-blur-xl border border-white/10 flex items-center gap-2 shadow-2xl">
                                                        <Activity size={12} className="text-cyan-400" />
                                                        <span className="text-[10px] font-black text-white">CTR {visual.predictedCtr?.toFixed(2)}%</span>
                                                    </div>
                                                </div>

                                                {/* Reasoning analysis removed from overlay to be placed in sidebar */}
                                            </motion.div>

                                        ) : (
                                            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center space-y-3">
                                                <div className="w-20 h-20 rounded-2xl mx-auto flex items-center justify-center" style={{ background: "rgba(255,255,255,0.03)", border: "1px dashed rgba(255,255,255,0.08)" }}>
                                                    <ImageIcon className="w-8 h-8 text-zinc-700" />
                                                </div>
                                                <p className="text-zinc-500 text-sm font-bold">Escribe el prompt y genera la imagen</p>
                                                {selectedCopy && (
                                                    <p className="text-zinc-700 text-[9px] max-w-xs">La sugerencia de imagen del copy ya fue cargada en el prompt.</p>
                                                )}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* ══════════ STEP 5: Publish Hub ══════════ */}
                    {step === 5 && (
                        <motion.div key="step5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-6 max-w-4xl mx-auto">
                            <div className="mb-6">
                                <h2 className="text-white font-black text-xl tracking-tight">5. Publicar Creativo</h2>
                                <p className="text-zinc-500 text-xs mt-0.5">Elige cómo y cuándo publicar. El sistema alimentará el DNA con el performance de este ad.</p>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-20">
                                {/* Left: creative preview */}
                                <div>
                                    <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-3">Preview del creativo</p>
                                    {/* Simulated platform frame */}
                                    <div className="rounded-2xl overflow-hidden" style={{ background: "#1c1c1e", border: "1px solid rgba(255,255,255,0.08)" }}>
                                        {/* Fake IG header */}
                                        <div className="flex items-center gap-2 p-3">
                                            <div className="w-7 h-7 rounded-full flex items-center justify-center text-[9px] font-black text-white" style={{ background: color }}>{activeClient.name[0]}</div>
                                            <div>
                                                <p className="text-white text-[10px] font-black">{activeClient.name}</p>
                                                <p className="text-zinc-600 text-[9px] uppercase tracking-widest font-bold mt-0.5">· {visual.platform}</p>
                                            </div>
                                        </div>
                                        {visual.previewUrl ? (
                                            <img src={visual.previewUrl} alt="Ad preview" className="w-full object-cover" style={{ maxHeight: "240px" }} />
                                        ) : (
                                            <div className="w-full h-48 flex items-center justify-center" style={{ background: "#0a0a10" }}>
                                                <p className="text-zinc-700 text-xs">Sin imagen generada</p>
                                            </div>
                                        )}
                                        <div className="p-3">
                                            <p className="text-white text-xs font-black">{selectedCopy?.headline || "— headline —"}</p>
                                            <p className="text-zinc-400 text-[9px] mt-1 line-clamp-3">{selectedCopy?.primaryText || "— body copy —"}</p>
                                            <div className="mt-2 flex items-center justify-between">
                                                <span className="text-[8px] text-zinc-600">{visual.cta}</span>
                                                <div className="flex items-center gap-3">
                                                    {["❤️", "💬", "📤"].map(e => <span key={e} className="text-sm">{e}</span>)}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Spec checklist */}
                                    <div className="mt-4 space-y-1.5">
                                        <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-2">Checklist de specs</p>
                                        {[
                                            { label: `Imagen: ${FORMATS[visual.format]?.px || visual.format}`, ok: !!visual.previewUrl },
                                            { label: `Headline: ${selectedCopy?.headline?.length || 0}/40 chars`, ok: (selectedCopy?.headline?.length || 0) <= 40 },
                                            { label: `Body: ${selectedCopy?.primaryText?.length || 0}/125 chars`, ok: (selectedCopy?.primaryText?.length || 0) <= 125 },
                                            { label: `Formato: ${visual.format} compatible con ${visual.platform}`, ok: true },
                                        ].map((c, i) => (
                                            <div key={i} className="flex items-center gap-2">
                                                <div className={`w-1.5 h-1.5 rounded-full ${c.ok ? "bg-emerald-400" : "bg-red-400"}`} />
                                                <p className="text-[8px]" style={{ color: c.ok ? "#a1a1aa" : "#ef4444" }}>{c.label}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Right: publish options */}
                                <div className="space-y-4">
                                    {/* Simplified Action Selector */}
                                    <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-4">
                                        <div className="flex items-center gap-2">
                                            <Send className="w-3 h-3 text-zinc-500" />
                                            <label className="text-[8px] text-zinc-600 font-bold uppercase tracking-widest">{lang === 'es' ? 'Acción de Publicación' : 'Publishing Action'}</label>
                                        </div>
                                        <div className="flex gap-2">
                                            {[
                                                { id: 'now', icon: Send, label: lang === 'es' ? 'Ahora' : 'Now' },
                                                { id: 'schedule', icon: Clock, label: lang === 'es' ? 'Programar' : 'Schedule' },
                                                { id: 'grid', icon: Layers, label: lang === 'es' ? 'Grilla' : 'Grid' },
                                                { id: 'campaign', icon: BarChart3, label: lang === 'es' ? 'Ads' : 'Ads' }
                                            ].map(opt => (
                                                <button key={opt.id} onClick={() => setPublish(prev => ({ ...prev, action: opt.id as any }))}
                                                    className={`flex-1 flex flex-col items-center gap-1.5 py-2.5 rounded-xl transition-all border ${publish.action === opt.id ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-400' : 'bg-white/5 border-transparent text-zinc-500 hover:bg-white/10'}`}>
                                                    <opt.icon className="w-3.5 h-3.5" />
                                                    <span className="text-[8px] font-black uppercase tracking-tighter">{opt.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                        
                                            {/* Schedule picker */}
                                            {publish.action === "schedule" && (
                                                <motion.div 
                                                    initial={{ opacity: 0, height: 0 }} 
                                                    animate={{ opacity: 1, height: "auto" }}
                                                >
                                                    <input 
                                                        type="datetime-local" 
                                                        value={publish.scheduledAt || ""}
                                                        onChange={e => setPublish(prev => ({ ...prev, scheduledAt: e.target.value }))}
                                                        className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500/40 transition-all font-bold" 
                                                    />
                                                </motion.div>
                                            )}
                                        </div>

                                    {/* Go back to edit */}
                                    <div className="pt-2 pb-1">
                                        <p className="text-[8px] text-zinc-600 mb-2">¿Necesitas cambiar algo?</p>
                                        <div className="flex flex-wrap gap-2">
                                            {[
                                                { label: "Cambiar target", s: 1 },
                                                { label: "Cambiar base", s: 2 },
                                                { label: "Editar copy", s: 3 },
                                                { label: "Nueva imagen", s: 4 },
                                            ].map(c => (
                                                <button key={c.s} onClick={() => setStep(c.s)}
                                                    className="flex items-center gap-1 text-[8px] font-bold px-2 py-1 rounded-lg border border-white/8 text-zinc-500 hover:text-white hover:border-white/20 transition-all">
                                                    <ArrowLeft className="w-2.5 h-2.5" /> {c.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* AI Training Feedback (Point 4) */}
                                    <div className="p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/20">
                                        <div className="flex items-center gap-2 mb-1.5">
                                            <Sparkles className="w-3 h-3 text-indigo-400" />
                                            <p className="text-[8px] font-black text-indigo-400 uppercase tracking-widest leading-none">Auto-Aprendizaje Activo</p>
                                        </div>
                                        <p className="text-[7.5px] text-zinc-500 leading-tight">
                                            Esta publicación será monitoreada. Los resultados de conversión se inyectarán automáticamente en el próximo ciclo de generación para este cliente.
                                        </p>
                                    </div>

                                    {/* Destination Selection (Point 5 & 8) */}
                                    <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-4">
                                        <div className="flex items-center gap-2">
                                            <Target className="w-3.5 h-3.5 text-indigo-400" />
                                            <p className="text-[9px] font-black text-white uppercase tracking-widest">{lang === 'es' ? 'Smart Config & Destino' : 'Smart Config & Destination'}</p>
                                        </div>
                                        
                                        <div className="space-y-3">
                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <div className="flex items-center justify-between mb-1">
                                                        <label className="text-[8px] text-zinc-600 font-bold uppercase">{lang === 'es' ? 'Campaña Destino' : 'Target Campaign'}</label>
                                                        <button onClick={() => setTargetCampaign("new")} className="text-[7px] text-indigo-400 font-black hover:underline transition-colors">+ {lang === 'es' ? 'NUEVA' : 'NEW'}</button>
                                                    </div>
                                                    <select value={targetCampaign} onChange={e => { setTargetCampaign(e.target.value); setTargetAdSet(""); }}
                                                        className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/5 text-xs text-white outline-none focus:border-indigo-500/40 transition-all">
                                                        <option value="">{lang === 'es' ? 'Seleccionar...' : 'Select...'}</option>
                                                        {activeClient.campaigns.filter(c => c.platform.toLowerCase().includes(visual.platform.toLowerCase())).map(c => (
                                                            <option key={c.id} value={c.id}>{c.name} ({c.objective.toUpperCase()})</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="text-[8px] text-zinc-600 font-bold uppercase">{lang === 'es' ? 'Conjunto de Anuncios' : 'Ad Set'}</label>
                                                    <select value={targetAdSet} onChange={e => setTargetAdSet(e.target.value)}
                                                        disabled={!targetCampaign || targetCampaign === "new"}
                                                        className="w-full mt-1 px-3 py-2 rounded-lg bg-zinc-900 border border-white/5 text-xs text-white outline-none focus:border-indigo-500/40 transition-all disabled:opacity-30">
                                                        <option value="">{lang === 'es' ? 'Seleccionar...' : 'Select...'}</option>
                                                        {activeClient.campaigns.find(c => c.id === targetCampaign)?.adSets?.map(as => (
                                                            <option key={as.id} value={as.id}>{as.name}</option>
                                                        ))}
                                                        {targetCampaign && targetCampaign !== "new" && <option value="new">+ {lang === 'es' ? 'NUEVO ADSET' : 'NEW ADSET'}</option>}
                                                    </select>
                                                </div>
                                            </div>

                                            {targetCampaign === "new" && (
                                                <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}>
                                                    <label className="text-[8px] text-zinc-600 font-bold uppercase">{lang === 'es' ? 'Nombre de Nueva Campaña' : 'New Campaign Name'}</label>
                                                    <input type="text"
                                                        value={publish.campaignName || ""}
                                                        onChange={e => setPublish(prev => ({ ...prev, campaignName: e.target.value }))}
                                                        placeholder="Sales - Scaling V1"
                                                        className="w-full mt-1 px-3 py-2 rounded-lg bg-zinc-900 border border-white/5 text-xs text-white outline-none focus:border-indigo-500/40 transition-all" />
                                                </motion.div>
                                            )}

                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="text-[8px] text-zinc-600 font-bold uppercase">{lang === 'es' ? 'Estrategia de Puja' : 'Bid Strategy'}</label>
                                                    <select value={publish.bidStrategy} onChange={e => setPublish(prev => ({ ...prev, bidStrategy: e.target.value }))}
                                                        className="w-full mt-1 px-3 py-2 rounded-lg bg-zinc-900 border border-white/5 text-xs text-white outline-none">
                                                        <option value="lowest_cost">{lang === 'es' ? 'Menor Costo (Auto)' : 'Lowest Cost (Auto)'}</option>
                                                        <option value="bid_cap">{lang === 'es' ? 'Límite de Puja (Manual)' : 'Bid Cap (Manual)'}</option>
                                                        <option value="roas_goal">{lang === 'es' ? 'Objetivo de ROAS' : 'ROAS Goal'}</option>
                                                    </select>
                                                </div>
                                                <div className="flex flex-col justify-end">
                                                      <p className="text-[7.5px] text-zinc-500 italic mb-1">
                                                          {lang === 'es' ? 'IA sugiere: ' : 'AI Suggests: '} 
                                                          {publish.bidStrategy === "roas_goal" ? `${(activeClient.kpiConfig.targetRoas * 1.1).toFixed(1)}x` : `$${(activeClient.kpiConfig.targetCpa / 2).toFixed(2)}`}
                                                      </p>
                                                </div>
                                            </div>
                                        </div>

                                        {publish.bidStrategy !== "lowest_cost" && (
                                            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="text-[8px] text-zinc-600 font-bold uppercase">{publish.bidStrategy === "roas_goal" ? "Min ROAS" : "Bid Cap ($)"}</label>
                                                    <input type="number" 
                                                        value={publish.bidAmount || ""} 
                                                        onChange={e => setPublish(prev => ({ ...prev, bidAmount: parseFloat(e.target.value) }))}
                                                        placeholder={publish.bidStrategy === "roas_goal" ? `${activeClient.kpiConfig.targetRoas}x` : "$10.00"}
                                                        className="w-full mt-1 px-3 py-2 rounded-lg bg-zinc-900 border border-white/5 text-xs text-white outline-none" />
                                                </div>
                                                <div className="flex flex-col justify-end">
                                                    <p className="text-[7px] text-zinc-500 italic">
                                                        {lang === 'es' ? 'IA sugiere: ' : 'AI Suggests: '} 
                                                        {publish.bidStrategy === "roas_goal" ? `${(activeClient.kpiConfig.targetRoas * 1.1).toFixed(1)}x` : `$${(activeClient.kpiConfig.targetCpa / 2).toFixed(2)}`}
                                                    </p>
                                                </div>
                                            </motion.div>
                                        )}

                                        <div className="pt-2">
                                            <label className="text-[8px] text-zinc-600 font-bold uppercase block mb-2">{lang === 'es' ? 'Escalamiento Inteligente' : 'Smart Scaling'}</label>
                                            <div className="flex gap-2">
                                                {[
                                                    { id: 'none', label: 'Manual' },
                                                    { id: 'conservative', label: 'Conservador' },
                                                    { id: 'aggressive', label: 'Agresivo' }
                                                ].map(s => (
                                                    <button key={s.id} onClick={() => setPublish(prev => ({ ...prev, scaling: s.id as any }))}
                                                        className={`flex-1 py-1.5 rounded-lg text-[9px] font-black transition-all ${publish.scaling === s.id ? 'bg-indigo-500 text-white' : 'bg-white/5 text-zinc-500 border border-white/5'}`}>
                                                        {s.label}
                                                    </button>
                                                ))}
                                            </div>
                                            <p className="text-[7px] text-zinc-600 mt-2">
                                                {publish.scaling === 'aggressive' ? '🚀 NanoAI subirá un 20% el presupuesto cada 24h si el ROAS > target.' : 
                                                 publish.scaling === 'conservative' ? '📈 NanoAI subirá un 10% el presupuesto cada 48h si el ROAS > target.' : 
                                                 '🔒 Solo tú decides cuándo subir el presupuesto.'}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Final action button wrapped for safety */}
                                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                                        disabled={loadingPublish || (!targetCampaign && publish.action !== 'grid')}
                                        className="w-full py-4 rounded-2xl font-black text-white flex items-center justify-center gap-2 disabled:opacity-60"
                                        style={{ background: "linear-gradient(135deg, #10b981, #059669)", boxShadow: "0 8px 32px rgba(16,185,129,0.35)" }}
                                        onClick={() => setSecurityOpen(true)}>
                                        {loadingPublish
                                            ? <><Loader2 className="w-4 h-4 animate-spin" /> Procesando...</>
                                            : <><Rocket className="w-4 h-4" />
                                                {publish.action === "now" ? (lang === 'es' ? "Publicar ahora" : "Publish now") :
                                                    publish.action === "schedule" ? (lang === 'es' ? `Programar post` : `Schedule post`) :
                                                        publish.action === "grid" ? (lang === 'es' ? "Agregar a la grilla" : "Add to grid") :
                                                            (targetCampaign && targetCampaign !== 'new' ? (lang === 'es' ? "Agregar a Campaña" : "Add to Campaign") : (lang === 'es' ? "Lanzar Campaña" : "Launch Campaign"))}
                                            </>
                                        }
                                    </motion.button>

                                    {/* ── Success result modal overlay ── */}
                                    <AnimatePresence>
                                        {publishResult && (
                                            <motion.div
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0 }}
                                                className="fixed inset-0 z-50 flex items-center justify-center"
                                                style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)" }}
                                                onClick={() => setPublishResult(null)}
                                            >
                                                <motion.div
                                                    initial={{ scale: 0.85, y: 40 }}
                                                    animate={{ scale: 1, y: 0 }}
                                                    exit={{ scale: 0.85, y: 40 }}
                                                    onClick={e => e.stopPropagation()}
                                                    className="relative rounded-3xl p-8 max-w-sm w-full mx-4 space-y-5"
                                                    style={{ background: "linear-gradient(135deg, #0d0d14, #111118)", border: "1px solid rgba(16,185,129,0.25)", boxShadow: "0 0 80px rgba(16,185,129,0.2)" }}
                                                >
                                                    {/* Glow dot */}
                                                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto text-3xl" style={{ background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.25)" }}>
                                                        {publishResult.title.split(" ")[0]}
                                                    </div>
                                                    <div className="text-center">
                                                        <h3 className="text-white font-black text-lg">{publishResult.title.replace(/^\S+\s/, "")}</h3>
                                                        <p className="text-zinc-400 text-xs mt-1">{publishResult.subtitle}</p>
                                                    </div>
                                                    {publishResult.stats && (
                                                        <div className="space-y-2 rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
                                                            {publishResult.stats.map(s => (
                                                                <div key={s.label} className="flex items-center justify-between">
                                                                    <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">{s.label}</span>
                                                                    <span className="text-[11px] font-black text-white">{s.value}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                    <div className="flex gap-2">
                                                        <button
                                                            className="flex-1 py-2.5 rounded-xl text-xs font-black text-zinc-400 border border-white/8 hover:border-white/20 hover:text-white transition-all"
                                                            onClick={() => setPublishResult(null)}
                                                        >Cerrar</button>
                                                        <button
                                                            className="flex-1 py-2.5 rounded-xl text-xs font-black text-white transition-all"
                                                            style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
                                                            onClick={() => { setPublishResult(null); setStep(1); setWinner(null); setCopyVariants([]); setSelectedCopy(null); setVisual({ platform: "instagram", postType: "reel_cover", format: "9:16", style: "lifestyle", hookType: "emotion", cta: "Compra Ahora", technicalPrompt: "", imageB64: null, previewUrl: null, predictedRoas: 5.2, predictedCtr: 1.5, reasoning: "", status: "pending" }); setPublish({ action: "now", platforms: ["instagram"] }); }}
                                                        >Nuevo creativo</button>
                                                    </div>
                                                </motion.div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        </motion.div>
                    )}

                </AnimatePresence>
            </div>

            <AnimatePresence>
                {showVisualLab && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[300]">
                        <VisualLabEditor 
                            initialImageUrl={visual.previewUrl!} 
                            format={visual.format} 
                            initialText={selectedCopy?.headline || undefined}
                            onClose={() => setShowVisualLab(false)} 
                            onComplete={(editedDataUrl) => {
                                setVisual(prev => ({ ...prev, previewUrl: editedDataUrl }));
                                setShowVisualLab(false);
                            }}
                        />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>

            <SecurityOverrideModal 
                isOpen={securityOpen}
                onClose={() => setSecurityOpen(false)}
                onConfirm={handlePublish}
                actionType={publish.action === "campaign" ? "budget" : "publish"}
                details={{
                    campaign: targetCampaign === 'new' ? publish.campaignName : activeClient.campaigns.find(c => c.id === targetCampaign)?.name,
                    platform: visual.platform,
                    amount: publish.action === "campaign" ? `$${publish.budget}` : undefined
                }}
                lang={lang}
            />
        </>
    );
}

// ─── Demo copy generator ──────────────────────────────────────────────────────

function buildDemoCopy(winner: WinnerAsset, client: ClientProfile): CopyVariant[] {
    const hooks = {
        ecommerce: [
            { headline: `${client.name}: Resultados reales, precio real`, primaryText: `✨ Más de ${Math.floor(client.metrics.conversions * 12)} clientes ya lo saben.\n\n→ ${client.metrics.roas.toFixed(1)}x retorno promedio\n→ Envío express incluido\n→ Garantía 30 días o devolvemos tu dinero\n\n¿Qué estás esperando?`, img: `Professional product photography of ${client.name} product, clean white studio background, dramatic side lighting, 8k sharp, 4:5 aspect ratio, advertising style, shadow detail, premium look` },
        ],
        saas: [
            { headline: `Para los que crecen a ROAS ${client.kpiConfig.targetRoas}x+`, primaryText: `Si tu agencia gestiona más de 5 clientes, esto es para vos.\n\n⚡ Automatiza reportes\n⚡ IA que optimiza campañas 24/7\n⚡ Panel unificado Meta + Google\n\n🔒 Sin contrato. Cancela cuando quieras.`, img: `Modern SaaS dashboard on MacBook Pro, dark theme UI with neon purple accents, clean desk setup, ambient lighting, bokeh background, 16:9 professional tech photography` },
        ],
        default: [
            { headline: `${winner.roas}x ROAS no fue suerte — fue ${client.name}`, primaryText: `Este resultado lo logramos para uno de nuestros clientes en solo 30 días.\n\n📊 ${winner.roas}x ROAS\n📊 ${winner.ctr}% CTR\n📊 $${winner.spend.toFixed(0)} invertidos\n\nAhora es tu turno. 👇`, img: `Split graphic showing 'before vs after' ROAS improvement, dark background with emerald green growth chart, modern typography, ${client.name} branding, 9:16 format` },
        ],
    };

    const set = client.industry.toLowerCase().includes("ecomm") ? hooks.ecommerce : client.industry.toLowerCase().includes("saas") ? hooks.saas : hooks.default;
    return set.map((d, i) => ({
        id: `demo_${i}`,
        headline: d.headline,
        primaryText: d.primaryText,
        imageSuggestion: d.img,
        isAI: false,
    }));
}
