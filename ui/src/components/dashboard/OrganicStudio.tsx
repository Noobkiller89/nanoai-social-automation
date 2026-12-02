"use client";

import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import axios from "axios";
import { buildClientPayload } from "@/lib/kernelPayload";
import {
    Leaf, Sparkles, Image as ImageIcon, Calendar, Send, Hash,
    Loader2, RefreshCw, Copy, Check, Upload, Eye, Heart,
    MessageCircle, Share2, Bookmark, MoreHorizontal, X,
    AtSign, ChevronDown, Clock, Globe, CheckCircle2, Zap, PenTool, Edit3,
    LayoutGrid, History, MessageSquare, Plus, Layers, Target,
    Instagram, Facebook, Youtube, Music2, Video
} from "lucide-react";
import dynamic from 'next/dynamic';
import { SovereignEngine } from "@/lib/sovereignEngine";

const VisualLabEditor = dynamic(
    () => import("@/components/imaginaria/components/VisualLabEditor"),
    { ssr: false }
);

const KERNEL = "";

const ORGANIC_PLATFORMS = [
    { key: "instagram", label: "Instagram", icon: Instagram, color: "#e1306c", formats: ["Post", "Reel", "Story", "Carousel"] },
    { key: "meta", label: "Facebook", icon: Facebook, color: "#1877f2", formats: ["Post", "Reel", "Story"] },
    { key: "tiktok", label: "TikTok", icon: Music2, color: "#00f2ea", formats: ["Video", "Live"] },
    { key: "youtube", label: "YouTube", icon: Youtube, color: "#ff0000", formats: ["Short", "Video", "Post"] },
];

const MESH_TEMPLATES = [
    { id: "scaling", name: "Malla de Escalamiento", desc: "Enfoque en ROAS y conversiones directas.", icon: Zap },
    { id: "branding", name: "Malla de Branding", desc: "Aumento de conciencia y autoridad de marca.", icon: Globe },
    { id: "traffic", name: "Malla de Tráfico", desc: "Maximización de clicks y visitas al sitio.", icon: Target },
];

export default function OrganicStudio() {
    const { activeClient, activeWorkspace, activeObjective } = useWorkspace();
    const { t, lang } = useLang();
    const color = activeClient.color;

    const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(["instagram"]);
    const [selectedFormat, setSelectedFormat] = useState("Post");
    const [organicType, setOrganicType] = useState<"single" | "mesh">("single");
    const [caption, setCaption] = useState("");
    const [hashtags, setHashtags] = useState<string[]>([]);
    const [topic, setTopic] = useState("");
    const [tone, setTone] = useState<"professional" | "casual" | "funny" | "inspirational">("casual");
    const [imagePreview, setImagePreview] = useState<string | undefined>();
    const [loadingCaption, setLoadingCaption] = useState(false);
    const [loadingMesh, setLoadingMesh] = useState(false);
    const [isGeneratingImage, setIsGeneratingImage] = useState(false);
    const [visualPrompt, setVisualPrompt] = useState("");
    const [studioTab, setStudioTab] = useState<"composer" | "grid">("composer");
    const [showVisualLab, setShowVisualLab] = useState(false);
    const [selectedPostForEdit, setSelectedPostForEdit] = useState<any>(null);
    const [scheduledDate, setScheduledDate] = useState("");
    const [scheduledTime, setScheduledTime] = useState("");
    const [associatedCampaignId, setAssociatedCampaignId] = useState("");
    const [associatedAdSetId, setAssociatedAdSetId] = useState("");
    const [meshResults, setMeshResults] = useState<any[]>([]);
    const [selectedCampaignForMesh, setSelectedCampaignForMesh] = useState<string>("");
    const [lastSaved, setLastSaved] = useState<string | null>(null);

    const { saveDraft, updateClient, postToNetwork, publishPost } = useWorkspace();

    // Intelligence Engine: Detect successful patterns from previous ads
    const winnerInsights = useMemo(() => {
        const allCreatives = activeClient.campaigns.flatMap(c => 
            (c.adSets || []).flatMap(as => 
                as.platforms.flatMap(p => p.creatives)
            )
        );
        
        const winners = allCreatives
            .filter(cr => cr.conversions > 0 || cr.roas > 3)
            .sort((a, b) => b.conversions - a.conversions)
            .slice(0, 5);

        if (winners.length === 0) return "No previous winner data.";
        
        return winners.map(w => `{Title: ${w.name}, Slogan: ${w.headline || 'N/A'}, Perf: ${w.roas}x ROAS}`).join(" | ");
    }, [activeClient.campaigns]);
    
    const fileRef = useRef<HTMLInputElement>(null);

    // Autosave Effect
    useEffect(() => {
        if (!topic && !caption && !imagePreview) return;
        const timer = setTimeout(() => {
            saveDraft(activeClient.id, {
                id: "autosave_current",
                title: topic || "Sin título",
                topic,
                caption,
                image: imagePreview,
                platform: selectedPlatforms[0],
                status: "autosave"
            });
            setLastSaved(new Date().toLocaleTimeString());
        }, 5000);
        return () => clearTimeout(timer);
    }, [topic, caption, imagePreview, selectedPlatforms, activeClient.id]);

    const handlePublish = async (isScheduling: boolean = false) => {
        setLoadingCaption(true);
        
        try {
            // STEP 1: Dispatch to API via the Motor's publish action
            await publishPost({
                platform: selectedPlatforms[0],
                format: selectedFormat,
                topic,
                caption,
                image: imagePreview,
                status: isScheduling ? "scheduled" : "published",
                scheduledDate: isScheduling ? scheduledDate : undefined,
                scheduledTime: isScheduling ? scheduledTime : undefined,
                campaignId: associatedCampaignId,
                adSetId: associatedAdSetId
            });

            console.log("[PRODUCTION] API Publication Life-Cycle Handled by Motor.");

            // STEP 2: Clear state on Success
            setTopic("");
            setCaption("");
            setImagePreview(undefined);
            setScheduledDate("");
            setScheduledTime("");
            setAssociatedCampaignId("");
            setAssociatedAdSetId("");
            setStudioTab("grid");
        } catch (error) {
            console.error("[PRODUCTION ERROR] API Publication Failed:", error);
        } finally {
            setLoadingCaption(false);
        }
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const handleGenerateImage = async () => {
        if (!visualPrompt) return;
        setIsGeneratingImage(true);
        try {
            const KERNEL_URL = "";
            const res = await axios.post(`${KERNEL_URL}/api/generate/image`, {
                prompt: visualPrompt,
                style: "lifestyle",
                format: "1:1",
                client_id: activeClient.id,
                client_context: buildClientPayload(activeClient),
                brand_context: `${activeClient.name} — ${activeClient.industry}. Brand Mission: ${activeClient.description || 'N/A'}. Organic Social Post for ${selectedPlatforms[0]}.`,
                winner_intelligence: winnerInsights,
                instruction: "Analyze winner_intelligence patterns (slogans, detected objects in top performers) to refine this generation."
            });

            if (res.data?.image_b64) {
                setImagePreview(`data:image/png;base64,${res.data.image_b64}`);
            }
        } catch (error) {
            console.error("AI Generation Error:", error);
        } finally {
            setIsGeneratingImage(false);
        }
    };

    const generateMesh = async () => {
        setLoadingMesh(true);
        try {
            const KERNEL_URL = "";
            const res = await axios.post(`${KERNEL_URL}/api/v1/mesh/generate`, {
                client_id: activeClient.id,
                topic: topic || "Automated Scaling",
                client_context: buildClientPayload(activeClient)
            });
            if (res.data?.results) {
                setMeshResults(res.data.results);
            }
        } catch (error) {
            console.error("Mesh Generation Error:", error);
        } finally {
            setLoadingMesh(false);
        }
    };

    const openVisualLab = (img?: string, post?: any) => {
        const urlToUse = img && !img.startsWith('http') && !img.startsWith('/') ? `/assets/${img}` : img;
        setSelectedPostForEdit({ ...post, image: urlToUse || imagePreview });
        setShowVisualLab(true);
    };

    return (
        <div className="space-y-6 pb-20">
            {/* Tab Navigation */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.05] w-fit">
                    <button onClick={() => setStudioTab("composer")} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${studioTab === "composer" ? "bg-white text-black shadow-lg" : "text-zinc-500 hover:text-white"}`}>
                        <PenTool size={12} /> {t.creativeStudio}
                    </button>
                    <button onClick={() => setStudioTab("grid")} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${studioTab === "grid" ? "bg-white text-black shadow-lg" : "text-zinc-500 hover:text-white"}`}>
                        <Calendar size={12} /> {t.library}
                    </button>
                </div>
                <div className="px-4 text-[9px] font-black text-zinc-600 uppercase">
                    {lastSaved ? `${t.autosaved}: ${lastSaved}` : t.waitingChanges}
                </div>
            </div>

            <AnimatePresence mode="wait">
                {studioTab === "composer" && (
                    <motion.div key="composer" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8">
                        <div className="space-y-4">
                            {/* Organic Type Selector */}
                            <div className="rounded-3xl p-5 bg-zinc-900/40 border border-white/5 space-y-6 text-left">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xs font-black text-white uppercase tracking-widest">{t.structureDefinition}</h3>
                                    <div className="flex p-1 rounded-xl bg-white/5 border border-white/5">
                                        <button 
                                            onClick={() => setOrganicType("single")}
                                            className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${organicType === "single" ? "bg-white text-black" : "text-zinc-500 hover:text-white"}`}
                                        >
                                            {t.singleContent}
                                        </button>
                                        <button 
                                            onClick={() => setOrganicType("mesh")}
                                            className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${organicType === "mesh" ? "bg-white text-black" : "text-zinc-500 hover:text-white"}`}
                                        >
                                            {t.meshGrid}
                                        </button>
                                    </div>
                                </div>

                                {organicType === "single" ? (
                                    <div className="space-y-6">
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 space-y-2">
                                                <p className="text-[9px] font-black text-zinc-600 uppercase">{t.postTopic}</p>
                                                <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="Ej: Nueva colección" className="w-full bg-transparent text-sm font-bold outline-none text-white placeholder:text-zinc-700" />
                                            </div>
                                            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 space-y-2">
                                                <p className="text-[9px] font-black text-zinc-600 uppercase">{t.socialNetwork}</p>
                                                <div className="flex gap-2">
                                                    {ORGANIC_PLATFORMS.map(p => (
                                                        <button 
                                                            key={p.key} 
                                                            onClick={() => {
                                                                setSelectedPlatforms([p.key]);
                                                                setSelectedFormat(p.formats[0]);
                                                            }} 
                                                            title={p.label}
                                                            style={{ 
                                                                backgroundColor: selectedPlatforms.includes(p.key) ? `${p.color}20` : 'transparent',
                                                                borderColor: selectedPlatforms.includes(p.key) ? p.color : 'rgba(255,255,255,0.05)'
                                                            }}
                                                            className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-all duration-300 group`}
                                                        >
                                                            <p.icon 
                                                                size={18} 
                                                                strokeWidth={2.5}
                                                                style={{ color: selectedPlatforms.includes(p.key) ? p.color : '#52525b' }}
                                                                className="group-hover:scale-110 transition-transform" 
                                                            />
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="bg-white/5 p-4 rounded-2xl border border-white/5 space-y-2">
                                                <p className="text-[9px] font-black text-zinc-600 uppercase">{t.format}</p>
                                                <select 
                                                    value={selectedFormat}
                                                    onChange={e => setSelectedFormat(e.target.value)}
                                                    className="w-full bg-transparent text-[10px] font-black text-white outline-none appearance-none cursor-pointer"
                                                >
                                                    {ORGANIC_PLATFORMS.find(p => p.key === selectedPlatforms[0])?.formats.map(f => (
                                                        <option key={f} value={f} className="bg-zinc-900">{f}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                                            {/* Image Studio */}
                                            <div className="space-y-3">
                                                <div className="p-1 rounded-2xl bg-black/40 border border-white/5 relative group overflow-hidden aspect-square flex items-center justify-center shadow-inner">
                                                    {imagePreview ? (
                                                        <>
                                                            <img src={imagePreview} className="w-full h-full object-contain" />
                                                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                                                                <button onClick={() => openVisualLab()} className="p-2.5 rounded-full bg-blue-600 text-white shadow-xl hover:scale-110 transition-transform">
                                                                    <Edit3 size={16} />
                                                                </button>
                                                                <p className="text-[9px] font-black uppercase text-white">{t.editInSuite}</p>
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <div className="text-center space-y-3 text-zinc-700 p-6">
                                                            <div onClick={() => fileRef.current?.click()} className="cursor-pointer space-y-1.5 hover:text-white transition-colors">
                                                                <Upload size={24} className="mx-auto" />
                                                                <p className="text-[9px] font-black uppercase">Subir Imagen</p>
                                                            </div>
                                                            <input type="file" ref={fileRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
                                                            <div className="h-px w-6 bg-white/5 mx-auto" />
                                                            <p className="text-[7.5px] font-bold uppercase opacity-50">o usa el motor de IA abajo</p>
                                                        </div>
                                                    )}
                                                </div>
                                                
                                                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
                                                    <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest flex items-center gap-2">
                                                        <Sparkles size={12} className="text-blue-400" /> {t.imageGenerator}
                                                    </p>
                                                    <textarea 
                                                        value={visualPrompt}
                                                        onChange={e => setVisualPrompt(e.target.value)}
                                                        placeholder="Describe la imagen perfecta..."
                                                        className="w-full h-20 bg-transparent text-xs font-medium text-white outline-none resize-none placeholder:text-zinc-800"
                                                    />
                                                    <button 
                                                        onClick={handleGenerateImage}
                                                        disabled={isGeneratingImage || !visualPrompt}
                                                        className="w-full py-3 rounded-xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-blue-500 disabled:opacity-30 transition-all flex items-center justify-center gap-2"
                                                    >
                                                        {isGeneratingImage ? <RefreshCw size={12} className="animate-spin" /> : <Sparkles size={12} />}
                                                        {t.generateWithAi}
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Copy Studio */}
                                            <div className="space-y-3 h-full flex flex-col">
                                                <div className="flex-grow p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3 flex flex-col">
                                                    <div className="flex justify-between items-center">
                                                        <p className="text-[9px] font-black text-zinc-700 uppercase">{t.copyAndCaption}</p>
                                                        <span className="text-[8px] font-black text-zinc-500 font-mono">{caption.length} Chars</span>
                                                    </div>
                                                    <textarea 
                                                        value={caption} 
                                                        onChange={e => setCaption(e.target.value)} 
                                                        placeholder="Escribe el alma de tu post aquí..." 
                                                        className="flex-grow w-full bg-transparent text-xs font-medium border-none outline-none resize-none text-zinc-300 leading-snug placeholder:text-zinc-800" 
                                                    />
                                                    <div className="flex gap-2 border-t border-white/5 pt-4">
                                                        <button 
                                                            onClick={async () => {
                                                                setLoadingCaption(true);
                                                                try {
                                                                    const { SovereignEngine } = await import("@/lib/sovereignEngine");
                                                                    const res = await SovereignEngine.optimizeCreative(activeClient, "current_draft", "suggest_hashtags");
                                                                    if (res.caption) setCaption(res.caption);
                                                                } finally {
                                                                    setLoadingCaption(false);
                                                                }
                                                            }}
                                                            className="px-3 py-1.5 rounded-lg bg-white/5 text-[8px] font-black text-zinc-400 uppercase hover:text-white transition-colors"
                                                        >
                                                            {t.suggestHashtags}
                                                        </button>
                                                        <button 
                                                            onClick={async () => {
                                                                setLoadingCaption(true);
                                                                try {
                                                                    const { SovereignEngine } = await import("@/lib/sovereignEngine");
                                                                    const res = await SovereignEngine.optimizeCreative(activeClient, "current_draft", "change_tone");
                                                                    if (res.caption) setCaption(res.caption);
                                                                } finally {
                                                                    setLoadingCaption(false);
                                                                }
                                                            }}
                                                            className="px-3 py-1.5 rounded-lg bg-white/5 text-[8px] font-black text-zinc-400 uppercase hover:text-white transition-colors"
                                                        >
                                                            {t.changeTone}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-8 animate-in fade-in slide-in-from-top-4">
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            {MESH_TEMPLATES.map(t => (
                                                <button 
                                                    key={t.id} 
                                                    onClick={() => setTopic(t.name)}
                                                    className="p-6 rounded-3xl bg-white/5 border border-white/10 hover:border-blue-500/50 hover:bg-blue-500/5 transition-all text-left space-y-3 group"
                                                >
                                                    <t.icon size={20} className="text-zinc-600 group-hover:text-blue-400 transition-colors" />
                                                    <div>
                                                        <p className="text-[10px] font-black text-white uppercase">{t.name}</p>
                                                        <p className="text-[8px] text-zinc-600 font-bold uppercase tracking-tight">{t.desc}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                        <button 
                                            onClick={generateMesh} 
                                            disabled={loadingMesh}
                                            className="w-full py-5 rounded-3xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-[11px] font-black uppercase tracking-widest shadow-2xl hover:scale-[1.02] transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                                        >
                                            {loadingMesh ? <Loader2 className="w-4 h-4 animate-spin text-white" /> : <Layers size={16} className="text-white" />}
                                            {loadingMesh ? t.structuringMesh : t.generateStrategicMesh}
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Mesh Results Rendering if Type is Mesh */}
                            {organicType === "mesh" && meshResults.length > 0 && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-6">
                                    {meshResults.map(res => (
                                        <div key={res.id} className="group p-4 rounded-3xl bg-zinc-900/60 border border-white/5 hover:border-white/10 transition-all flex gap-4 items-center">
                                            <div className="w-20 h-20 rounded-xl bg-black overflow-hidden shrink-0 relative">
                                                <img src={res.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                                                <div className="absolute inset-0 bg-blue-500/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                    <Edit3 className="text-white w-4 h-4" />
                                                </div>
                                            </div>
                                            <div className="flex-grow min-w-0 text-left">
                                                <div className="flex justify-between items-center mb-0.5">
                                                    <span className="text-[7.5px] font-black text-zinc-500 uppercase">{res.platform}</span>
                                                    <span className="text-[7.5px] font-black text-emerald-400">{res.roas}x Est.</span>
                                                </div>
                                                <p className="text-[10px] font-black text-white uppercase truncate mb-2 leading-tight">{res.title}</p>
                                                <div className="flex gap-2">
                                                    <button 
                                                        onClick={() => openVisualLab(res.image, res)}
                                                        className="flex-grow py-1.5 rounded-lg bg-white/5 border border-white/10 text-[7px] font-black uppercase hover:bg-white/10"
                                                    >
                                                        {t.edit || "Editar"}
                                                    </button>
                                                    <button 
                                                        onClick={() => {
                                                            setTopic(res.title);
                                                            setImagePreview(res.image);
                                                            setOrganicType("single");
                                                            setStudioTab("composer");
                                                        }}
                                                        className="flex-grow py-1.5 rounded-lg bg-blue-600 text-white text-[7px] font-black uppercase hover:bg-blue-500"
                                                    >
                                                        {t.adopt || "Adoptar"}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* RIGHT COLUMN: Deployment & Context */}
                        <div className="space-y-4">
                            <div className="rounded-3xl p-5 bg-[#0a0a0f] border border-white/5 space-y-6 text-left h-fit">
                                <div className="space-y-3">
                                    <p className="text-[8px] font-black text-zinc-700 uppercase tracking-widest flex items-center gap-2">
                                        <Target size={10} className="text-rose-400" /> {t.deploymentAndCampaign}
                                    </p>
                                    
                                    <div className="space-y-3">
                                        <div className="space-y-1.5">
                                            <p className="text-[7.5px] font-black text-zinc-800 uppercase">{t.activeCampaigns}</p>
                                            <select 
                                                value={associatedCampaignId} 
                                                onChange={e => {
                                                    setAssociatedCampaignId(e.target.value);
                                                    setAssociatedAdSetId(""); 
                                                }}
                                                className="w-full bg-white/2 rounded-lg p-2.5 text-[9px] font-black text-white border border-white/5 outline-none appearance-none cursor-pointer hover:bg-white/5 transition-all"
                                            >
                                                <option value="">{t.independentPost}</option>
                                                {activeClient.campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                            </select>
                                        </div>
                                        
                                        {associatedCampaignId && (
                                            <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                                                <p className="text-[8px] font-black text-zinc-700 uppercase">{t.targetAdSet}</p>
                                                <select 
                                                    value={associatedAdSetId} 
                                                    onChange={e => setAssociatedAdSetId(e.target.value)}
                                                    className="w-full bg-white/5 rounded-xl p-4 text-[10px] font-black text-white border border-white/10 outline-none appearance-none cursor-pointer"
                                                >
                                                    <option value="">{t.anyAdSet}</option>
                                                    {activeClient.campaigns.find(c => c.id === associatedCampaignId)?.adSets.map(as => (
                                                        <option key={as.id} value={as.id}>{as.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-4 pt-6 border-t border-white/5">
                                    <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest flex items-center gap-2">
                                        <Calendar size={12} className="text-zinc-500" /> {t.iaScheduling}
                                    </p>
                                    <div className="grid grid-cols-1 gap-2">
                                        <input type="date" value={scheduledDate} onChange={e => setScheduledDate(e.target.value)} className="w-full bg-white/5 rounded-xl p-4 text-[10px] font-black text-white border border-white/10 outline-none" />
                                        <input type="time" value={scheduledTime} onChange={e => setScheduledTime(e.target.value)} className="w-full bg-white/5 rounded-xl p-4 text-[10px] font-black text-white border border-white/10 outline-none" />
                                    </div>
                                </div>

                                <div className="pt-3 space-y-2">
                                    <button 
                                        onClick={() => handlePublish(false)}
                                        disabled={loadingCaption}
                                        className="w-full py-3.5 rounded-2xl bg-white text-black text-[10px] font-black uppercase tracking-widest hover:bg-zinc-200 disabled:opacity-50 transition-all shadow-xl"
                                    >
                                        {loadingCaption ? t.injectingToApi : (organicType === "mesh" ? t.implementMesh : t.publishNow)}
                                    </button>
                                    <button 
                                        disabled={loadingCaption || !scheduledDate}
                                        onClick={() => handlePublish(true)}
                                        className="w-full py-2.5 rounded-2xl bg-white/5 border border-white/10 text-zinc-500 text-[9px] font-black uppercase tracking-widest hover:bg-white/10 hover:text-white transition-all"
                                    >
                                        {t.scheduleDelivery}
                                    </button>
                                </div>
                            </div>

                            {/* Recent Activity Mini-Feed */}
                            <div className="p-5 rounded-3xl bg-zinc-900 border border-white/5 space-y-4 text-left">
                                <div className="flex items-center gap-2 text-zinc-700">
                                    <History size={12} />
                                    <p className="text-[8px] font-black uppercase tracking-widest">{t.recentActivity}</p>
                                </div>
                                <div className="space-y-3">
                                    {activeClient.contentGrid.slice(0, 2).map(post => (
                                        <div key={post.id} className="flex gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-black overflow-hidden shrink-0">
                                                <img src={post.image} className="w-full h-full object-cover" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[9px] font-black text-white truncate uppercase">{post.title}</p>
                                                <p className="text-[7.5px] font-bold text-zinc-700 uppercase">{post.platform} · {post.date}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}

                {studioTab === "grid" && (
                    <motion.div key="grid" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-8">
                        {/* Biblioteca Grid */}
                        <div className="space-y-10">
                            {/* Borradores Section */}
                            {activeClient.drafts && activeClient.drafts.length > 0 && (
                                <div className="space-y-6">
                                    <div className="flex items-center gap-4 px-4">
                                        <History size={16} className="text-zinc-500" />
                                        <h4 className="text-[11px] font-black text-zinc-500 uppercase tracking-[0.3em]">{t.savedDrafts}</h4>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        {activeClient.drafts.map(draft => (
                                            <div key={draft.id} className="p-6 rounded-[2.5rem] bg-zinc-900 border border-white/5 flex gap-4 items-center">
                                                <div className="w-12 h-12 rounded-xl bg-black overflow-hidden shrink-0">
                                                    {draft.image && <img src={draft.image.startsWith('http') ? draft.image : (draft.image.startsWith('/') ? draft.image : `/assets/${draft.image}`)} className="w-full h-full object-contain" />}
                                                </div>
                                                <div className="flex-grow min-w-0">
                                                    <p className="text-xs font-black text-white truncate uppercase">{draft.title}</p>
                                                    <p className="text-[9px] text-zinc-600 font-bold uppercase">{draft.platform} · {new Date(draft.updatedAt).toLocaleDateString()}</p>
                                                </div>
                                                <button 
                                                    onClick={() => {
                                                        setTopic(draft.topic || "");
                                                        setCaption(draft.caption || "");
                                                        setImagePreview(draft.image);
                                                        setStudioTab("composer");
                                                    }}
                                                    className="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all"
                                                >
                                                    <Edit3 size={14} className="text-blue-400" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="space-y-6">
                                <div className="flex items-center gap-4 px-4">
                                    <LayoutGrid size={16} className="text-zinc-500" />
                                    <h4 className="text-[11px] font-black text-zinc-500 uppercase tracking-[0.3em]">{t.livePosts}</h4>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                    {activeClient.contentGrid.map(post => (
                                        <div key={post.id} className="group rounded-2xl bg-zinc-900/40 border border-white/5 overflow-hidden transition-all hover:bg-zinc-900/60 text-left">
                                            <div className="aspect-square bg-black overflow-hidden relative">
                                                <img src={post.image && !post.image.startsWith('http') && !post.image.startsWith('/') ? `/assets/${post.image}` : post.image} className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500" />
                                                <div className="absolute top-3 left-3">
                                                    <span className="px-1.5 py-0.5 rounded text-[7px] font-black text-white uppercase bg-black/60 backdrop-blur-md">{post.platform}</span>
                                                </div>
                                            </div>
                                            <div className="p-4 space-y-2">
                                                <p className="text-[10px] font-black text-white truncate uppercase tracking-tight">{post.title}</p>
                                                <div className="flex justify-between items-center text-[8px] font-black uppercase text-zinc-700">
                                                    <span>{post.date}</span>
                                                    <span className="text-emerald-500/80">
                                                        {activeObjective === "LEAD_GENERATION"
                                                            ? `CPL $${(post.metrics as any)?.cpa?.toFixed(0) ?? "--"}`
                                                            : activeObjective === "OUTBOUND_TRAFFIC"
                                                            ? `CTR ${post.metrics?.ctr?.toFixed(1) ?? "--"}%`
                                                            : activeObjective === "BRAND_AWARENESS"
                                                            ? `CPM $${(post.metrics as any)?.cpm?.toFixed(1) ?? "--"}`
                                                            : `${post.metrics.roas}x ROAS`
                                                        }
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showVisualLab && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[1000]">
                        <VisualLabEditor initialImageUrl={selectedPostForEdit?.image} onClose={() => { setShowVisualLab(false); setSelectedPostForEdit(null); }} />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

