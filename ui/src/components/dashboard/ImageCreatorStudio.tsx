"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import {
    Sparkles, Wand2, Image as ImageIcon, Download, TrendingUp,
    Loader2, Camera, PenTool, Layers, Maximize2, Play,
    ChevronDown, Info, Zap, RefreshCw, Eye, Copy, Activity
} from "lucide-react";
import axios from "axios";
import dynamic from 'next/dynamic';
const VisualLabEditor = dynamic(
    () => import("@/components/imaginaria/components/VisualLabEditor"),
    { ssr: false }
);

// ─── Production parameters ───

const PLATFORMS = [
    { id: "instagram", label: "Instagram", color: "#e1306c", emoji: "📸" },
    { id: "facebook", label: "Facebook", color: "#1877f2", emoji: "👍" },
    { id: "google_display", label: "Google Display", color: "#4285f4", emoji: "🔍" },
    { id: "tiktok", label: "TikTok", color: "#010101", emoji: "🎵" },
    { id: "youtube", label: "YouTube", color: "#ff0000", emoji: "▶️" },
];

const POST_TYPES = [
    { id: "reel_cover", label: "Reel / TikTok", labelEn: "Reel / TikTok", icon: "🎬", platforms: ["instagram", "tiktok", "youtube"], bestFor: "Alcance viral, Awareness" },
    { id: "story", label: "Story", labelEn: "Story", icon: "⚡", platforms: ["instagram", "facebook"], bestFor: "Urgencia, Offers" },
    { id: "carousel_slide", label: "Slide Carrusel", labelEn: "Carousel Slide", icon: "🖼️", platforms: ["instagram", "facebook"], bestFor: "Educación, Catálogo" },
    { id: "feed_static", label: "Feed Estático", labelEn: "Feed Static", icon: "📷", platforms: ["instagram", "facebook"], bestFor: "Branding, Retargeting" },
    { id: "banner_display", label: "Banner Display", labelEn: "Display Banner", icon: "📐", platforms: ["google_display"], bestFor: "Prospecting, Retargeting" },
    { id: "product_shot", label: "Product Shot", labelEn: "Product Shot", icon: "🛍️", platforms: ["instagram", "facebook", "google_display"], bestFor: "Shopping, Conversión" },
    { id: "ugc_style", label: "Estilo UGC", labelEn: "UGC Style", icon: "🤳", platforms: ["instagram", "tiktok"], bestFor: "Confianza, CTR alto" },
    { id: "testimonial", label: "Testimonial", labelEn: "Testimonial", icon: "💬", platforms: ["instagram", "facebook"], bestFor: "Conversión, Objeciones" },
];

// Imagen 4 native aspect ratios only — 4:5, 1.91:1, 2:3, 21:9 NOT supported
const FORMATS = [
    { id: "1:1",  label: "IG Post",      labelEn: "Square",        ratio: "1:1",  px: "1080×1080", platforms: ["instagram", "facebook"], w: 40, h: 40 },
    { id: "4:3",  label: "Horizontal",   labelEn: "Horizontal",    ratio: "4:3",  px: "1080×810",  platforms: ["instagram", "facebook", "google_display"], w: 40, h: 30 },
    { id: "3:4",  label: "Portrait",     labelEn: "Portrait",      ratio: "3:4",  px: "810×1080",  platforms: ["instagram", "facebook"], w: 30, h: 40 },
    { id: "9:16", label: "Stories/Reels",labelEn: "Stories/Reels", ratio: "9:16", px: "1080×1920", platforms: ["instagram", "tiktok", "facebook"], w: 22, h: 40 },
    { id: "16:9", label: "Landscape",    labelEn: "Landscape",     ratio: "16:9", px: "1280×720",  platforms: ["youtube", "google_display"], w: 64, h: 36 },
];

const STYLES = [
    { id: "photorealistic", label: "Fotorrealista", labelEn: "Photorealistic", description: "Foto de producto profesional, estudio o locación real", icon: Camera, roas: 4.8, ctr: 3.2, color: "#06b6d4" },
    { id: "lifestyle", label: "Lifestyle", labelEn: "Lifestyle", description: "Persona real usando el producto, luz natural, contexto de vida", icon: Play, roas: 5.2, ctr: 4.1, color: "#10b981" },
    { id: "minimalist", label: "Minimalista", labelEn: "Minimalist", description: "Fondo blanco/neutro, producto protagonista, copy limpio", icon: Layers, roas: 3.9, ctr: 2.8, color: "#8b5cf6" },
    { id: "dark_luxury", label: "Dark Luxury", labelEn: "Dark Luxury", description: "Fondo oscuro, iluminación dramática, estética premium", icon: Maximize2, roas: 4.1, ctr: 2.4, color: "#c0a060" },
    { id: "illustration", label: "Ilustración", labelEn: "Illustration", description: "Arte digital, iconografía de marca, estilo gráfico único", icon: PenTool, roas: 3.6, ctr: 2.1, color: "#ec4899" },
    { id: "ugc_raw", label: "UGC Raw", labelEn: "UGC Raw", description: "Apariencia de video de usuario real, sin producción aparente, textos nativos", icon: Camera, roas: 5.8, ctr: 5.1, color: "#f59e0b" },
    { id: "bold_text", label: "Bold Text Overlay", labelEn: "Bold Text Overlay", description: "Texto grande y llamativo sobre imagen, estilo nativo de plataforma", icon: PenTool, roas: 4.4, ctr: 3.8, color: "#ef4444" },
];

// Mirrors backend STYLE_PROMPTS — used by extractDNA to build Imagen 4 Technical block
const STYLE_PROMPTS_FRONTEND: Record<string, string> = {
    photorealistic: "Canon EOS R5, 50mm f/1.8, studio strobe lighting, sharp focus, professional product photography, 8K resolution, photo-realistic.",
    lifestyle:      "35mm prime lens, soft natural window light, warm color grading, authentic candid moment, shallow depth of field, lifestyle editorial.",
    minimalist:     "Clean white seamless background, even soft-box lighting, high-key exposure, negative space composition, Swiss graphic design aesthetic.",
    dark_luxury:    "Dark charcoal background, single-point dramatic rim lighting, deep shadows, luxury editorial, cinematic color grading, Hasselblad medium format.",
    illustration:   "Flat vector illustration, bold geometric shapes, limited 4-color palette, modern brand iconography, clean line art, no photography.",
    ugc_raw:        "Smartphone camera, slightly shaky handheld framing, natural indoor lighting, lo-fi authentic UGC creator style, vertical format.",
    bold_text:      "High contrast background, bold graphic layout, strong visual hierarchy, social media native design, typography placement area clear.",
};

const VARIATION_SETTINGS = [
    {
        id: 0, emoji: "🏙️", label: "Exterior Urbano",
        sceneContext: "OUTDOORS on a city street, urban environment",
        setting: "gritty urban street OUTDOORS, aged concrete wall with texture, rain-slicked cobblestone sidewalk, city depth bokeh in background, authentically OUTDOORS — NOT indoors NOT studio NOT white background",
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
        setting: "smooth warm grey Japanese wabi-sabi plaster surface, soft grey gradient wall with micro-texture, generous negative space composition — absolutely NO props NO distractions, pure product hero",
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
        lighting: "single hard spot from above-right at 45 degrees, dramatic Rembrandt rim lighting creating crisp edge separation, 3200K tungsten accent against cool 5500K blue fill, deep rich shadows",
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

const HOOK_TYPES = [
    { id: "emotion", label: "Emocional", labelEn: "Emotion", description: "Conecta con una emoción o aspiración del usuario", example: "¿Cansado de...? / Imagina si...", color: "#ec4899" },
    { id: "urgency", label: "Urgencia / Escasez", labelEn: "Urgency", description: "Limite de tiempo o disponibilidad", example: "Solo por 24h / Últimas 3 unidades", color: "#ef4444" },
    { id: "question", label: "Pregunta directa", labelEn: "Question", description: "Abre con una pregunta que el usuario se hace", example: "¿Por qué tu CPA no baja?", color: "#f59e0b" },
    { id: "statistic", label: "Estadística", labelEn: "Statistic", description: "Dato sorprendente o benchmarks del sector", example: "El 78% de los gimnasios... / +240% ROAS", color: "#06b6d4" },
    { id: "demo", label: "Ejemplo / Antes-Después", labelEn: "Example", description: "Muestra el producto en uso o transformación", example: "Mirá lo que pasó cuando... / Antes vs Después", color: "#10b981" },
    { id: "social_proof", label: "Prueba Social", labelEn: "Social Proof", description: "Opiniones de clientes, reseñas, número de usuarios", example: '+1,200 clientes / "Cambió mi vida"', color: "#8b5cf6" },
    { id: "educational", label: "Educativo", labelEn: "Educational", description: "Enseña algo de valor gratis, luego conecta con el producto", example: "3 errores que arruinan tu ROAS", color: "#a78bfa" },
];

const CTA_TYPES = [
    { id: "compra", label: "Compra Ahora", platforms: ["all"] },
    { id: "descubre", label: "Descubrir", platforms: ["awareness"] },
    { id: "reserva", label: "Reservar", platforms: ["local"] },
    { id: "descargar", label: "Descargar", platforms: ["app"] },
    { id: "saber_mas", label: "Saber Más", platforms: ["consideration"] },
    { id: "registrarse", label: "Registrarse", platforms: ["lead"] },
    { id: "enviar_mensaje", label: "Enviar Mensaje", platforms: ["messenger"] },
    { id: "ver_oferta", label: "Ver Oferta", platforms: ["conversion"] },
];

interface GeneratedImage {
    id: string;
    imageB64: string | null;
    previewUrl: string;
    prompt: string;
    style: string;
    format: string;
    platform: string;
    postType: string;
    hookType: string;
    cta: string;
    predictedRoas: number;
    predictedCtr: number;
    reasoning?: string;
    timestamp: string;
    status: "success" | "demo";
}

const DEMO_IMAGES = [
    { url: "/assets/ecostyle/ad_01.jpg", roas: 5.2, ctr: 4.1 },
    { url: "/assets/ecostyle/ad_03.jpg", roas: 4.8, ctr: 3.6 },
    { url: "/assets/techpro/ad_01.jpg", roas: 4.1, ctr: 2.4 },
    { url: "/assets/gourmet/ad_04.jpg", roas: 5.6, ctr: 3.8 },
    { url: "/assets/ecostyle/ad_02.jpg", roas: 4.3, ctr: 2.9 },
    { url: "/assets/techpro/ad_04.jpg", roas: 4.8, ctr: 3.2 },
];

export default function ImageCreatorStudio() {
    const { activeClient } = useWorkspace();
    const { t, lang } = useLang();
    const color = activeClient.color;

    // Core params
    const [prompt, setPrompt] = useState("");
    const [selectedPlatform, setSelectedPlatform] = useState("instagram");
    const [selectedPostType, setSelectedPostType] = useState("reel_cover");
    const [selectedFormat, setSelectedFormat] = useState("9:16");
    const [selectedStyle, setSelectedStyle] = useState("lifestyle");
    const [selectedHook, setSelectedHook] = useState("emotion");
    const [selectedCta, setSelectedCta] = useState("compra");

    // Brand context
    const [brandTone, setBrandTone] = useState<string>(
        activeClient.industry === "E-commerce" ? "aspiracional y accesible" :
            activeClient.industry === "SaaS" ? "profesional y confiable" :
                activeClient.industry === "Restauración" ? "apetitoso y cálido" :
                    "premium y moderno"
    );
    const [productFocus, setProductFocus] = useState("");
    const [copyOverlay, setCopyOverlay] = useState("");
    const [referenceImage, setReferenceImage] = useState<string | null>(null);
    const [winnerData, setWinnerData] = useState<any>(null);

    // Generation mode: "new" = fresh image each time | "variation" = same product, different scenario
    const [generationMode, setGenerationMode] = useState<"new" | "variation">("new");
    const [variationSetting, setVariationSetting] = useState(0);

    // Hydrate from navigation (Wall of Success)
    useEffect(() => {
        try {
            const stored = sessionStorage.getItem("nanoai_pipeline_winner");
            if (stored) {
                const data = JSON.parse(stored);
                setWinnerData(data);
                setReferenceImage(data.imageUrl);
                setProductFocus(data.name || "");
                setCopyOverlay(data.message || "");
                if (data.platform) setSelectedPlatform(data.platform.toLowerCase());
                if (data.format && FORMATS.some(f => f.id === data.format)) {
                    setSelectedFormat(data.format);
                } else if (data.format && data.format.includes(":")) {
                    // Try to match basic ratio if ID doesn't match exactly
                    const match = FORMATS.find(f => f.ratio === data.format);
                    if (match) setSelectedFormat(match.id);
                }
                
                // Smart structured prompt based on winner — Imagen 4 block format
                const platformHint = data.platform ? `Platform: ${data.platform}.` : "";
                const winPrompt = [
                    `Subject: High-performance ad variation inspired by winning creative "${data.name}". Previous ROAS: ${data.roas}x. ${platformHint}`,
                    `Style: Maintain the visual DNA of the original winner — replicate its mood, composition balance, and color temperature.`,
                    `Lighting: Match the original's lighting quality. Soft directional light, brand-consistent color temperature.`,
                    `Technical: Professional advertising photography, sharp subject focus, high resolution, clean background. NO text, NO logos.`,
                ].join("\n\n");
                setPrompt(winPrompt);
                
                // Clean up to avoid re-triggering on manual tab switch
                sessionStorage.removeItem("nanoai_pipeline_winner");
            }
        } catch (e) {
            console.error("Error hydrating winner data:", e);
        }
    }, [lang]);

    // Auto-select format based on post type
    useEffect(() => {
        if (selectedPostType === "story" || selectedPostType === "reel_cover" || selectedPostType === "ugc_style") {
            setSelectedFormat("9:16");
        } else if (selectedPostType === "feed_static" || selectedPostType === "carousel_slide") {
            setSelectedFormat("1:1");
        } else if (selectedPostType === "banner_display") {
            setSelectedFormat("16:9");
        }
    }, [selectedPostType]);

    // Cleanup navigation data — already handled in hydration but keeping for safety if winnerData is set elsewhere
    useEffect(() => {
        return () => {
            sessionStorage.removeItem("nanoai_pipeline_winner");
        };
    }, []);

    // State
    const [generating, setGenerating] = useState(false);
    const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
    const [showVisualLab, setShowVisualLab] = useState(false);
    const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
    const [kernelOnline, setKernelOnline] = useState<boolean | null>(null);
    const [activeSection, setActiveSection] = useState<"platform" | "type" | "style" | "hook" | "brand">("platform");
    const promptRef = useRef<HTMLTextAreaElement>(null);

    const style = STYLES.find(s => s.id === selectedStyle) || STYLES[0];
    const hook = HOOK_TYPES.find(h => h.id === selectedHook) || HOOK_TYPES[0];
    const format = FORMATS.find(f => f.id === selectedFormat) || FORMATS[0];
    const postType = POST_TYPES.find(p => p.id === selectedPostType) || POST_TYPES[0];

    const predictedRoas = style.roas;
    const predictedCtr = style.ctr;

    const extractDNA = () => {
        const topAsset = activeClient.topAssets[0];
        const product = productFocus || topAsset?.label || activeClient.name;
        const styleDesc = style.description;

        // Build Imagen 4 structured block prompt
        const subjectLine = lang === "es"
            ? `Subject: ${postType.label} publicitario para ${activeClient.name}. Producto protagonista: ${product}. Tono: ${brandTone}.`
            : `Subject: ${postType.labelEn} ad for ${activeClient.name}. Hero product: ${product}. Brand tone: ${brandTone}.`;

        const settingLine = lang === "es"
            ? `Setting: Escena ${style.label.toLowerCase()} optimizada para ${selectedPlatform}. ${styleDesc}.`
            : `Setting: ${style.labelEn} scene optimized for ${selectedPlatform}. ${styleDesc}.`;

        const lightingLine = lang === "es"
            ? `Lighting: Luz difusa suave de estudio, temperatura cálida, sombras definidas que acentúan textura del producto.`
            : `Lighting: Soft diffused studio light, warm color temperature, defined shadows accentuating product texture.`;

        const technicalLine = (() => {
            const styleKey = selectedStyle as keyof typeof STYLE_PROMPTS_FRONTEND;
            return `Technical: ${STYLE_PROMPTS_FRONTEND[styleKey] || "Canon EOS R5, 50mm f/1.8, shallow depth of field, 8K resolution, photo-realistic."}`;
        })();

        const copyLine = copyOverlay
            ? (lang === "es" ? `Copy overlay: "${copyOverlay}" (área reservada para tipografía, NO renderizar texto).` : `Copy area: "${copyOverlay}" (reserved for text overlay, do NOT render text).`)
            : "";

        const built = [subjectLine, settingLine, lightingLine, technicalLine, copyLine]
            .filter(Boolean)
            .join("\n\n");

        setPrompt(built);
        promptRef.current?.focus();
    };

    const handleGenerate = async () => {
        if (!prompt.trim()) return;
        setGenerating(true);
        try {
            const health = await axios.get("/api/health", { timeout: 5000 }).catch(() => null);
            const online = !!health?.data;
            setKernelOnline(online);

            let imageB64: string | null = null;
            let finalRoas = predictedRoas;
            let finalCtr = predictedCtr;
            let finalReasoning: string | undefined = undefined;
            let status: "success" | "demo" = "demo";

            if (!online) {
                alert("Kernel is offline. Please start the Python backend on port 2001.");
                return;
            }

            try {
                const KERNEL = process.env.NEXT_PUBLIC_KERNEL_URL ?? "";

                // In variation mode: lock Subject (product) and swap Setting/Lighting only
                const styleDesc = STYLE_PROMPTS_FRONTEND[selectedStyle] || selectedStyle;
                let finalPrompt = prompt;
                if (generationMode === "variation" && productFocus.trim()) {
                    const vs = VARIATION_SETTINGS[variationSetting];
                    finalPrompt = [
                        `Subject: ${productFocus.trim()}, ${vs.sceneContext}. The product is the absolute hero.`,
                        `Setting: ${vs.setting}.`,
                        `Lighting: ${vs.lighting}.`,
                        `Mood: authentic ${vs.label} editorial photography — product is the clear hero, background environment is ESSENTIAL and must be fully visible and realistic.`,
                        `Technical: ${vs.technical}`,
                    ].join("\n\n");
                }

                const res = await axios.post(`${KERNEL}/api/generate/image`, {
                    prompt: finalPrompt,
                    style: selectedStyle,
                    format: selectedFormat,
                    client_id: activeClient.id,
                    brand_context: `${activeClient.name} — ${activeClient.industry}. KPI Target: ${activeClient.kpiConfig.targetRoas}x ROAS. Platform: ${selectedPlatform}. Post type: ${selectedPostType}. Hook: ${selectedHook}. CTA: ${selectedCta}. Tone: ${brandTone}. ${copyOverlay ? `Copy overlay: "${copyOverlay}"` : ""}`,
                    // VARIATION MODE: block winner image so Gemini Flash cannot contaminate the new scene
                    reference_image_url: generationMode === "variation" ? null : (referenceImage ?? null),
                    winner_context: winnerData ? {
                        roas: winnerData.roas,
                        ctr: winnerData.ctr,
                        name: winnerData.name
                    } : null
                });

                if (res?.data?.image_b64) {
                    imageB64 = res.data.image_b64;
                    finalRoas = res.data.predicted_roas || predictedRoas;
                    finalCtr = res.data.predicted_ctr || predictedCtr;
                    finalReasoning = res.data.reasoning;
                    status = "success";
                    
                    if (res.data.suggested_copy) {
                        setCopyOverlay(res.data.suggested_copy);
                    }

                    const newImg: GeneratedImage = {
                        id: Math.random().toString(36).substr(2, 9),
                        imageB64,
                        previewUrl: imageB64.startsWith('data:') ? imageB64 : `data:image/png;base64,${imageB64}`,
                        prompt,
                        style: selectedStyle,
                        format: selectedFormat,
                        platform: selectedPlatform,
                        postType: selectedPostType,
                        hookType: selectedHook,
                        cta: selectedCta,
                        predictedRoas: finalRoas,
                        predictedCtr: finalCtr,
                        reasoning: finalReasoning,
                        timestamp: new Date().toLocaleTimeString(),
                        status,
                    };
                    setGeneratedImages(prev => [newImg, ...prev]);
                    setSelectedImage(newImg);
                    setShowVisualLab(true);
                } else {
                    alert("The API returned an empty image. Check kernel logs for formatting errors.");
                }
            } catch (err: any) {
                const errorDetail = err.response?.data?.detail || err.message || "Unknown error occurred";
                alert(`API Error: ${errorDetail}`);
                console.error("Image generation exception:", err);
            }
        } finally {
            setGenerating(false);
        }
    };

    const downloadImage = (img: GeneratedImage) => {
        const a = document.createElement("a");
        a.href = img.previewUrl;
        a.download = `${activeClient.key}_${img.platform}_${img.postType}_${img.format.replace(":", "x")}.png`;
        a.click();
    };

    const Section = ({ id, title, children }: { id: typeof activeSection; title: string; children: React.ReactNode }) => (
        <div className="border-b border-white/5 last:border-0">
            <button onClick={() => setActiveSection(activeSection === id ? "platform" : id)}
                className="w-full flex items-center justify-between p-4 hover:bg-white/2 transition-all">
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{title}</p>
                <ChevronDown className={`w-3 h-3 text-zinc-600 transition-transform ${activeSection === id ? "rotate-180" : ""}`} />
            </button>
            {activeSection === id && <div className="px-4 pb-4">{children}</div>}
        </div>
    );

    return (
        <>
            <div className="flex h-full">
                {/* LEFT — Controls */}
                <div className="w-[420px] flex-shrink-0 border-r border-white/5 flex flex-col h-full">
                    {/* Header */}
                    <div className="p-5 border-b border-white/5">
                        <div className="flex items-center gap-2 mb-1">
                            <div className="p-1.5 rounded-lg" style={{ background: `${color}15` }}>
                                <Wand2 className="w-4 h-4" style={{ color }} />
                            </div>
                            <div>
                                <p className="text-white font-black text-sm">{lang === "es" ? "Generador de Creativos IA" : "AI Creative Generator"}</p>
                                <p className="text-zinc-600 text-[9px]">{activeClient.name} · Gemini 2.0 Flash</p>
                            </div>
                        </div>
                        {/* Kernel status */}
                        <div className="flex items-center gap-2 mt-3 px-3 py-1.5 rounded-xl text-[8px]" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                            <div className={`w-1.5 h-1.5 rounded-full ${kernelOnline === true ? "bg-emerald-400 animate-pulse" : kernelOnline === false ? "bg-red-400" : "bg-zinc-600"}`} />
                            <span className="text-zinc-500 font-bold">
                                {kernelOnline === true ? "Kernel Online — Gemini Imagen activo" :
                                    kernelOnline === false ? "Kernel Offline — Modo lectura (imágenes de muestra)" :
                                        "Estado desconocido — se verificará al generar"}
                            </span>
                        </div>
                    </div>

                    {/* Scrollable params */}
                    <div className="flex-grow overflow-y-auto">
                        
                        {/* Generation mode selector */}
                    <div className="px-4 pt-3 pb-0">
                        <p className="text-[8px] text-zinc-600 font-bold mb-2">MODO DE GENERACIÓN</p>
                        <div className="grid grid-cols-2 gap-2">
                            {([
                                { id: "new",       emoji: "🆕", label: "Nueva imagen",          sub: "SaaS, conceptos, ideas originales",        col: color },
                                { id: "variation", emoji: "🔄", label: "Variación de producto",  sub: "Mismo producto, distinto escenario",       col: "#f59e0b" },
                            ] as const).map(m => (
                                <button key={m.id} onClick={() => setGenerationMode(m.id)}
                                    className="p-2.5 rounded-xl text-left border transition-all"
                                    style={{ background: generationMode === m.id ? `${m.col}12` : "rgba(255,255,255,0.02)", borderColor: generationMode === m.id ? `${m.col}40` : "rgba(255,255,255,0.06)" }}>
                                    <div className="text-base mb-0.5">{m.emoji}</div>
                                    <p className="text-[9px] font-black" style={{ color: generationMode === m.id ? m.col : "#a1a1aa" }}>{m.label}</p>
                                    <p className="text-[7px] text-zinc-600">{m.sub}</p>
                                </button>
                            ))}
                        </div>
                        {generationMode === "variation" && !productFocus.trim() && (
                            <p className="text-[8px] text-amber-500 mt-2">⚠ Completa “Producto / foco principal” en Contexto de Marca</p>
                        )}
                    </div>

                    {/* Winner Context Display */}
                        {winnerData && (
                            <div className="p-4 mx-4 mt-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20">
                                <div className="flex items-center gap-2 mb-3">
                                    <Sparkles className="w-3 h-3 text-indigo-400" />
                                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Contexto de Ganador</p>
                                    <button onClick={() => {setWinnerData(null); setReferenceImage(null);}} className="ml-auto text-[8px] text-zinc-600 hover:text-white uppercase font-bold">Quitar</button>
                                </div>
                                <div className="flex gap-3">
                                    <div className="w-16 h-16 rounded-xl overflow-hidden border border-white/10 flex-shrink-0">
                                        <img src={winnerData.imageUrl} alt="Winner" className="w-full h-full object-cover" />
                                    </div>
                                    <div className="flex-grow min-w-0">
                                        <p className="text-[10px] font-black text-white truncate">{winnerData.name}</p>
                                        <div className="flex gap-2 mt-1">
                                            <div className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[8px] font-black">{winnerData.roas}x ROAS</div>
                                            <div className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 text-[8px] font-black">{winnerData.ctr}% CTR</div>
                                        </div>
                                        <p className="text-[8px] text-zinc-500 mt-2 line-clamp-1 italic">"{winnerData.message}"</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 1. Platform */}
                        <Section id="platform" title={`1. Plataforma & Formato`}>
                            <div className="space-y-3">
                                <div>
                                    <p className="text-[8px] text-zinc-600 font-bold mb-2">PLATAFORMA DE DESTINO</p>
                                    <div className="grid grid-cols-3 gap-1.5">
                                        {PLATFORMS.map(p => (
                                            <button key={p.id} onClick={() => setSelectedPlatform(p.id)}
                                                className="p-2.5 rounded-xl text-center transition-all border text-[10px] font-black"
                                                style={{ background: selectedPlatform === p.id ? `${p.color}15` : "rgba(255,255,255,0.02)", borderColor: selectedPlatform === p.id ? `${p.color}40` : "rgba(255,255,255,0.06)", color: selectedPlatform === p.id ? p.color : "#71717a" }}>
                                                <div className="text-base mb-0.5">{p.emoji}</div>
                                                {p.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[8px] text-zinc-600 font-bold mb-2">FORMATO Y DIMENSIONES</p>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        {FORMATS.map(f => (
                                            <button key={f.id} onClick={() => setSelectedFormat(f.id)}
                                                className="flex items-center gap-2 p-2.5 rounded-xl transition-all border"
                                                style={{ background: selectedFormat === f.id ? `${color}12` : "rgba(255,255,255,0.02)", borderColor: selectedFormat === f.id ? `${color}40` : "rgba(255,255,255,0.06)" }}>
                                                <div className="rounded border flex-shrink-0" style={{ width: `${f.w * 0.35}px`, height: `${f.h * 0.35}px`, borderColor: selectedFormat === f.id ? color : "#3f3f46", background: selectedFormat === f.id ? `${color}20` : "rgba(255,255,255,0.05)" }} />
                                                <div className="text-left">
                                                    <p className="text-[9px] font-black" style={{ color: selectedFormat === f.id ? color : "#a1a1aa" }}>{lang === "es" ? f.label : f.labelEn}</p>
                                                    <p className="text-[7px] text-zinc-600">{f.px}</p>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </Section>

                        {/* 2. Post Type */}
                        <Section id="type" title="2. Tipo de Publicación">
                            <div className="grid grid-cols-2 gap-1.5">
                                {POST_TYPES.map(pt => (
                                    <button key={pt.id} onClick={() => setSelectedPostType(pt.id)}
                                        className="p-2.5 rounded-xl text-left transition-all border"
                                        style={{ background: selectedPostType === pt.id ? `${color}12` : "rgba(255,255,255,0.02)", borderColor: selectedPostType === pt.id ? `${color}40` : "rgba(255,255,255,0.06)" }}>
                                        <p className="text-base mb-0.5">{pt.icon}</p>
                                        <p className="text-[9px] font-black" style={{ color: selectedPostType === pt.id ? color : "#a1a1aa" }}>
                                            {lang === "es" ? pt.label : pt.labelEn}
                                        </p>
                                        <p className="text-[7px] text-zinc-600 mt-0.5">{pt.bestFor}</p>
                                    </button>
                                ))}
                            </div>
                        </Section>

                        {/* 3. Style */}
                        <Section id="style" title="3. Estilo Visual">
                            <div className="space-y-1.5">
                                {STYLES.map(s => (
                                    <button key={s.id} onClick={() => setSelectedStyle(s.id)}
                                        className="w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-all border"
                                        style={{ background: selectedStyle === s.id ? `${s.color}10` : "rgba(255,255,255,0.02)", borderColor: selectedStyle === s.id ? `${s.color}35` : "rgba(255,255,255,0.05)" }}>
                                        <s.icon className="w-4 h-4 flex-shrink-0" style={{ color: selectedStyle === s.id ? s.color : "#52525b" }} />
                                        <div className="flex-grow min-w-0">
                                            <p className="text-[10px] font-black" style={{ color: selectedStyle === s.id ? s.color : "#a1a1aa" }}>{lang === "es" ? s.label : s.labelEn}</p>
                                            <p className="text-[7px] text-zinc-600 truncate">{s.description}</p>
                                        </div>
                                        <div className="flex-shrink-0 text-right">
                                            <p className="text-[9px] font-black" style={{ color: s.color }}>{s.roas}x</p>
                                            <p className="text-[7px] text-zinc-700">CTR {s.ctr}%</p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </Section>

                        {/* 4. Hook + CTA */}
                        <Section id="hook" title="4. Hook & CTA">
                            <div className="space-y-3">
                                <div>
                                    <p className="text-[8px] text-zinc-600 font-bold mb-2">TIPO DE HOOK (primeros 3 segundos)</p>
                                    <div className="space-y-1.5">
                                        {HOOK_TYPES.map(h => (
                                            <button key={h.id} onClick={() => setSelectedHook(h.id)}
                                                className="w-full flex items-start gap-2.5 p-2.5 rounded-xl text-left transition-all border"
                                                style={{ background: selectedHook === h.id ? `${h.color}10` : "rgba(255,255,255,0.02)", borderColor: selectedHook === h.id ? `${h.color}30` : "rgba(255,255,255,0.05)" }}>
                                                <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: h.color }} />
                                                <div>
                                                    <p className="text-[9px] font-black" style={{ color: selectedHook === h.id ? h.color : "#a1a1aa" }}>{lang === "es" ? h.label : h.labelEn}</p>
                                                    <p className="text-[7px] text-zinc-600 italic">"{h.example}"</p>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[8px] text-zinc-600 font-bold mb-2">CALL TO ACTION</p>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        {CTA_TYPES.map(c => (
                                            <button key={c.id} onClick={() => setSelectedCta(c.id)}
                                                className="p-2 rounded-xl text-[9px] font-black transition-all"
                                                style={{ background: selectedCta === c.id ? `${color}15` : "rgba(255,255,255,0.03)", color: selectedCta === c.id ? color : "#71717a", border: `1px solid ${selectedCta === c.id ? color + "40" : "rgba(255,255,255,0.06)"}` }}>
                                                {c.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </Section>

                        {/* 5. Brand Context */}
                        <Section id="brand" title="5. Contexto de Marca">
                            <div className="space-y-3">
                                {[
                                    { label: "Tono de marca", value: brandTone, set: setBrandTone, ph: "Ej: premium y aspiracional" },
                                    { label: "Producto / foco principal", value: productFocus, set: setProductFocus, ph: `Ej: ${activeClient.topAssets[0]?.label || "Producto estrella"}` },
                                    { label: "Copy overlay (texto sobre imagen)", value: copyOverlay, set: setCopyOverlay, ph: "Ej: -40% hoy solo · 'Esto cambió todo'" },
                                 ].map(f => (
                                    <div key={f.label}>
                                        <label className="text-[8px] text-zinc-600 font-bold block mb-1">{f.label.toUpperCase()}</label>
                                        <input value={f.value} onChange={e => f.set(e.target.value)} placeholder={f.ph}
                                            className="w-full px-3 py-2 rounded-xl text-white text-xs focus:outline-none placeholder:text-zinc-700"
                                            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                                    </div>
                                ))}

                                {/* Variation scenario picker — only in variation mode */}
                                {generationMode === "variation" && (
                                    <div>
                                        <p className="text-[8px] text-amber-500 font-bold mb-2 uppercase tracking-wider">🔄 Escenario de variación</p>
                                        <div className="grid grid-cols-2 gap-1.5">
                                            {VARIATION_SETTINGS.map(v => (
                                                <button key={v.id} onClick={() => setVariationSetting(v.id)}
                                                    className="p-2.5 rounded-xl text-left border transition-all"
                                                    style={{ background: variationSetting === v.id ? "#f59e0b12" : "rgba(255,255,255,0.02)", borderColor: variationSetting === v.id ? "#f59e0b40" : "rgba(255,255,255,0.06)" }}>
                                                    <span className="text-sm">{v.emoji}</span>
                                                    <p className="text-[9px] font-black mt-0.5" style={{ color: variationSetting === v.id ? "#f59e0b" : "#a1a1aa" }}>{v.label}</p>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </Section>

                        {/* Prompt */}
                        <div className="p-4 border-t border-white/5">
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{t.prompt}</p>
                                <button onClick={extractDNA} className="flex items-center gap-1 text-[8px] font-black px-2 py-1 rounded-lg" style={{ color, background: `${color}12`, border: `1px solid ${color}25` }}>
                                    <Sparkles className="w-2.5 h-2.5" /> DNA Auto
                                </button>
                            </div>
                            <textarea ref={promptRef} value={prompt} onChange={e => setPrompt(e.target.value)}
                                placeholder={lang === "es" ? "Describe la imagen, la escena y los elementos visuales..." : "Describe the image, scene, and visual elements..."}
                                rows={3}
                                className="w-full p-3 rounded-xl text-white text-xs resize-none focus:outline-none placeholder:text-zinc-700"
                                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }} />
                            <p className="text-[7px] text-zinc-700 mt-1">{prompt.length}/500 chars</p>

                            {/* Prediction */}
                            <div className="flex items-center gap-3 mt-3 p-3 rounded-xl" style={{ background: `${color}08`, border: `1px solid ${color}20` }}>
                                <div>
                                    <p className="text-[7px] text-zinc-500 uppercase tracking-widest">ROAS pred.</p>
                                    <p className="text-lg font-black" style={{ color }}>{predictedRoas.toFixed(1)}x</p>
                                </div>
                                <div>
                                    <p className="text-[7px] text-zinc-500 uppercase tracking-widest">CTR pred.</p>
                                    <p className="text-lg font-black text-white">{predictedCtr.toFixed(1)}%</p>
                                </div>
                                <div className="flex-grow">
                                    <p className="text-[7px] text-zinc-500 uppercase tracking-widest">vs target</p>
                                    <p className="text-[10px] font-black" style={{ color: predictedRoas >= activeClient.kpiConfig.targetRoas ? "#10b981" : "#f59e0b" }}>
                                        {activeClient.kpiConfig.targetRoas}x {predictedRoas >= activeClient.kpiConfig.targetRoas ? "✓ Supera" : "↓ Bajo objetivo"}
                                    </p>
                                </div>
                            </div>

                            <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                                onClick={handleGenerate} disabled={!prompt.trim() || generating}
                                className="w-full mt-3 py-3.5 rounded-2xl font-black text-sm text-white flex items-center justify-center gap-3 disabled:opacity-50"
                                style={{ background: `linear-gradient(135deg, ${color}cc, ${color})`, boxShadow: `0 8px 32px ${color}40` }}>
                                {generating ? <><Loader2 className="w-4 h-4 animate-spin" /> Generando...</> : <><Sparkles className="w-4 h-4" /> {t.generate}</>}
                            </motion.button>
                        </div>
                    </div>
                </div>

                {/* RIGHT — Output */}
                <div className="flex-grow flex flex-col overflow-hidden">
                    <AnimatePresence mode="wait">
                        {generating ? (
                            <motion.div key="gen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-grow flex items-center justify-center">
                                <div className="text-center space-y-5">
                                    <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5 }}
                                        className="w-20 h-20 rounded-2xl mx-auto flex items-center justify-center" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
                                        <Sparkles className="w-8 h-8" style={{ color }} />
                                    </motion.div>
                                    <div>
                                        <p className="text-white font-black text-lg">{lang === "es" ? "Generando creativo..." : "Generating creative..."}</p>
                                        <p className="text-zinc-600 text-xs mt-1">{postType.label} · {format.ratio} · {style.label}</p>
                                    </div>
                                    <div className="flex items-center gap-2 justify-center flex-wrap text-[8px] text-zinc-700">
                                        {[
                                            "Procesando brief", 
                                            referenceImage ? "Analizando DNA Visual (Vision)" : "Extrayendo DNA",
                                            "Aplicando estilo", 
                                            "Renderizando Imagen 4", 
                                            "Prediciendo ROAS"
                                        ].map((s, i) => (
                                            <motion.span key={s} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.5 }} className="flex items-center gap-1">
                                                <span className="w-1 h-1 rounded-full" style={{ background: color }} /> {s}
                                            </motion.span>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        ) : selectedImage ? (
                            <motion.div key={selectedImage.id} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex-grow flex items-center justify-center p-6 bg-[#040406] relative">
                                <img src={selectedImage.previewUrl} alt="Generated" className="max-h-[65vh] max-w-full rounded-2xl shadow-2xl object-contain" />
                                {/* Overlay badges */}
                                <div className="absolute top-4 left-4 flex flex-col gap-2">
                                    {selectedImage.status === "demo" && (
                                        <span className="px-2 py-0.5 rounded-full text-[7px] font-black text-yellow-400 bg-yellow-400/15 border border-yellow-400/20">PREVISUALIZACIÓN</span>
                                    )}
                                    <span className="px-2 py-0.5 rounded-full text-[7px] font-black text-zinc-400 bg-black/60">{selectedImage.format} · {POST_TYPES.find(p => p.id === selectedImage.postType)?.icon} {selectedImage.postType}</span>
                                </div>
                                {/* Performance Overlay */}
                                <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
                                    <div className="flex flex-col gap-2">
                                        <div className="px-3 py-1.5 rounded-xl bg-black/70 backdrop-blur-xl border border-white/10 flex items-center gap-2">
                                            <TrendingUp size={12} className="text-emerald-400" />
                                            <span className="text-[10px] font-black text-white">{selectedImage.predictedRoas.toFixed(2)}x ROAS</span>
                                        </div>
                                        <div className="px-3 py-1.5 rounded-xl bg-black/70 backdrop-blur-xl border border-white/10 flex items-center gap-2">
                                            <Activity size={12} className="text-cyan-400" />
                                            <span className="text-[10px] font-black text-white">CTR {selectedImage.predictedCtr.toFixed(2)}%</span>
                                        </div>
                                    </div>
                                    
                                    <div className="flex items-center gap-2">
                                        <button onClick={() => downloadImage(selectedImage)} className="p-3 rounded-xl bg-black/70 backdrop-blur-xl border border-white/10 hover:bg-white/10 transition-all">
                                            <Download size={14} className="text-white" />
                                        </button>
                                        <button onClick={() => setShowVisualLab(true)} className="px-4 py-2.5 rounded-xl bg-indigo-600 border border-indigo-400/30 shadow-lg shadow-indigo-500/20 hover:bg-indigo-500 transition-all flex items-center gap-2">
                                            <Sparkles size={14} className="text-white" />
                                            <span className="text-[10px] font-black text-white uppercase tracking-widest">Suite Imaginaria</span>
                                        </button>
                                    </div>
                                </div>

                                {/* AI Reasoning Block */}
                                {selectedImage.reasoning && (
                                    <div className="absolute bottom-4 left-4 right-4">
                                        <motion.div 
                                            initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                                            className="p-4 rounded-2xl bg-[#0a0a0f]/90 backdrop-blur-2xl border border-indigo-500/20 shadow-2xl"
                                        >
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="w-1 h-3 bg-indigo-500 rounded-full" />
                                                <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Análisis de Performance AI</span>
                                            </div>
                                            <p className="text-[11px] text-zinc-300 leading-relaxed font-medium italic">
                                                "{selectedImage.reasoning}"
                                            </p>
                                            <div className="mt-3 flex items-center gap-4 pt-3 border-t border-white/5">
                                                <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">{selectedImage.format}</span>
                                                <span className="text-zinc-800">·</span>
                                                <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">{selectedImage.platform}</span>
                                                <span className="ml-auto text-[8px] text-zinc-600 uppercase">{selectedImage.timestamp}</span>
                                            </div>
                                        </motion.div>
                                    </div>
                                )}
                            </motion.div>
                        ) : (
                            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-grow flex items-center justify-center bg-[#040406]">
                                <div className="text-center space-y-4 max-w-xs">
                                    <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto" style={{ background: "rgba(255,255,255,0.03)", border: "1px dashed rgba(255,255,255,0.1)" }}>
                                        <ImageIcon className="w-8 h-8 text-zinc-700" />
                                    </div>
                                    <div>
                                        <p className="text-zinc-500 font-black text-sm">{lang === "es" ? "Configura los parámetros y genera" : "Configure params and generate"}</p>
                                        <p className="text-zinc-700 text-xs mt-1">{lang === "es" ? "Plataforma → Tipo de post → Estilo → Hook → Prompt" : "Platform → Post type → Style → Hook → Prompt"}</p>
                                    </div>
                                    <button onClick={extractDNA} className="flex items-center gap-2 mx-auto text-[9px] font-black px-4 py-2 rounded-xl" style={{ color, background: `${color}12`, border: `1px solid ${color}25` }}>
                                        <Sparkles className="w-3 h-3" /> {t.extractDNA}
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* History strip */}
                    {generatedImages.length > 0 && (
                        <div className="border-t border-white/5 p-4">
                            <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-2">Historial · {generatedImages.length} creativo(s)</p>
                            <div className="flex gap-2 overflow-x-auto pb-1">
                                {generatedImages.map(img => (
                                    <motion.button key={img.id} whileHover={{ scale: 1.04 }} onClick={() => setSelectedImage(img)}
                                        className="flex-shrink-0 w-14 h-14 rounded-xl overflow-hidden relative border-2 transition-all"
                                        style={{ borderColor: selectedImage?.id === img.id ? color : "transparent" }}>
                                        <img src={img.previewUrl} alt="" className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 flex items-end p-0.5">
                                            <span className="text-[6px] font-black text-white bg-black/60 px-1 rounded">{img.predictedRoas}x</span>
                                        </div>
                                    </motion.button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <AnimatePresence>
                {showVisualLab && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[300]">
                        <VisualLabEditor 
                            initialImageUrl={selectedImage?.previewUrl} 
                            format={selectedImage?.format || selectedFormat}
                            initialText={copyOverlay}
                            onClose={() => setShowVisualLab(false)} 
                        />
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
