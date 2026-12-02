"use client";

import { motion } from "framer-motion";
import { X, TrendingUp, MousePointerClick, BarChart2, Eye, DollarSign, Heart, MessageCircle, Share2, Bookmark, Zap, ExternalLink, Sparkles, Award } from "lucide-react";

// Platform Config
const PLATFORM_CONFIG: Record<string, { color: string; emoji: string; label: string }> = {
    instagram: { color: "#e1306c", emoji: "📸", label: "Instagram" },
    meta: { color: "#1877f2", emoji: "📘", label: "Meta Ads" },
    facebook: { color: "#1877f2", emoji: "👥", label: "Facebook" },
    google: { color: "#fbbc05", emoji: "🔍", label: "Google" },
    tiktok: { color: "#ff0050", emoji: "🎵", label: "TikTok" },
    linkedin: { color: "#0a66c2", emoji: "💼", label: "LinkedIn" },
    youtube: { color: "#ff0000", emoji: "▶️", label: "YouTube" },
    twitter: { color: "#1da1f2", emoji: "𝕏", label: "X/Twitter" },
    whatsapp: { color: "#25d366", emoji: "💬", label: "WhatsApp" },
};

function getPlatformKey(p: string = "meta") {
    const l = p.toLowerCase();
    if (l.includes("instagram")) return "instagram";
    if (l.includes("facebook") || l.includes("fb")) return "facebook";
    if (l.includes("meta")) return "meta";
    if (l.includes("tiktok")) return "tiktok";
    if (l.includes("google")) return "google";
    if (l.includes("linkedin")) return "linkedin";
    if (l.includes("youtube")) return "youtube";
    if (l.includes("twitter")) return "twitter";
    if (l.includes("whatsapp")) return "whatsapp";
    return "meta";
}

function fmt(n?: number) {
    if (!n) return "—";
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
    return n.toLocaleString();
}

const STATUS_BADGE = {
    winner: { label: "🏆 Winner", color: "#10b981", bg: "rgba(16,185,129,0.12)" },
    testing: { label: "🧪 Testing", color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
    retired: { label: "💤 Retirado", color: "#6b7280", bg: "rgba(107,114,128,0.12)" },
};

export default function AssetModal({ asset, color, onClose }: {
    asset: any; color: string; onClose: () => void;
}) {
    const pk = getPlatformKey(asset.platform);
    const pc = PLATFORM_CONFIG[pk] || PLATFORM_CONFIG.meta;
    const st = STATUS_BADGE[asset.status as keyof typeof STATUS_BADGE] || STATUS_BADGE.testing;

    const postUrl = asset.permalink || asset.post_url || asset.url || asset.full_picture;
    const canOpenUrl = postUrl && (postUrl.startsWith("http://") || postUrl.startsWith("https://"));

    const handleOpenPost = () => {
        if (canOpenUrl) window.open(postUrl, "_blank", "noopener,noreferrer");
    };

    const handleOptimize = () => {
        const winner = {
            type: "asset",
            id: asset.id || `asset_${asset.label || asset.name}`,
            name: asset.label || asset.name || asset.title || "Winning Asset",
            platform: (asset.platform || "instagram").toLowerCase(),
            format: asset.format || "9:16",
            roas: asset.roas || 0,
            ctr: asset.ctr || 0,
            spend: asset.spend || 0,
            conversions: asset.conversions || 0,
            imageUrl: asset.url || asset.full_picture || asset.image_url,
            message: asset.message || "",
        };
        try { sessionStorage.setItem("nanoai_pipeline_winner", JSON.stringify(winner)); } catch { }
        onClose();
        window.dispatchEvent(new CustomEvent("nanoai:navigate", { detail: { tab: "create", winner } }));
    };

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-4"
            style={{ background: "rgba(2,2,10,0.55)", backdropFilter: "blur(32px) saturate(180%)" }}
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.88, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.88, y: 40 }}
                onClick={e => e.stopPropagation()}
                className="w-full max-w-4xl rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-2"
                style={{ background: "linear-gradient(135deg, #0d0d14, #080810)", border: `1px solid ${pc.color}20`, boxShadow: `0 0 80px ${pc.color}18` }}
            >
                {/* Image / Google Text Preview */}
                {(() => {
                    const hasImage = !!(asset.full_picture || asset.url || asset.image_url);
                    const isGoogleText = pk === "google" && !hasImage;
                    return (
                        <div className="relative aspect-square md:aspect-auto min-h-[320px] group overflow-hidden">
                            {isGoogleText ? (
                                // Google Search Ad preview
                                <div className="w-full h-full flex flex-col justify-center p-8 gap-5"
                                    style={{ background: "linear-gradient(135deg, #0a0a14, #0d0d1a)" }}>
                                    {/* Mini SERP card */}
                                    <div className="rounded-2xl bg-white p-5 shadow-2xl space-y-2">
                                        <div className="flex items-center gap-2 mb-3">
                                            <div className="w-6 h-6 rounded bg-[#4285F4] flex items-center justify-center flex-shrink-0">
                                                <span className="text-white text-[8px] font-black">G</span>
                                            </div>
                                            <span className="text-[10px] text-zinc-500 font-medium">{asset.display_url || (asset.platform || "google").toLowerCase().replace(/[_\s]/g, "") + ".com"}</span>
                                            <span className="text-[8px] text-zinc-400 border border-zinc-300 px-1.5 py-0.5 rounded text-[8px] ml-1">Anuncio</span>
                                        </div>
                                        <p className="text-[#1a0dab] text-base font-normal leading-snug">
                                            {asset.headline || asset.label || asset.name || "Headline del anuncio"}
                                        </p>
                                        <p className="text-zinc-600 text-xs leading-relaxed line-clamp-3">
                                            {asset.message || asset.description || "Descripción del anuncio de texto."}
                                        </p>
                                    </div>
                                    {/* Platform badge */}
                                    <div className="flex items-center gap-2">
                                        <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Google Search</span>
                                        <span className="w-1 h-1 rounded-full bg-zinc-700" />
                                        <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Text Ad</span>
                                    </div>
                                </div>
                            ) : (
                                <img src={asset.full_picture || asset.url || asset.image_url} alt={asset.label || asset.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                            )}
                            <div className="absolute inset-0 pointer-events-none" style={{ background: isGoogleText ? "none" : "linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.8))" }} />
                            <div className="absolute top-4 left-4 flex items-center gap-2">
                                <div className="px-2.5 py-1 rounded-full text-xs font-black text-white flex items-center gap-1.5" style={{ background: `${pc.color}cc` }}>
                                    <span>{pc.emoji}</span>
                                    <span className="uppercase">{asset.platform || "META"}</span>
                                </div>
                                <div className="px-2.5 py-1 rounded-full text-[9px] font-black text-white uppercase" style={{ background: "rgba(0,0,0,0.6)" }}>
                                    {isGoogleText ? "Text Ad" : (asset.format || "9:16")}
                                </div>
                            </div>
                            <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full text-[9px] font-black uppercase" style={{ background: st.bg, color: st.color, border: `1px solid ${st.color}40` }}>
                                {st.label}
                            </div>
                            {!isGoogleText && (
                                <div className="absolute bottom-0 left-0 right-0 p-5">
                                    <h3 className="text-white font-black text-lg leading-tight uppercase italic">{asset.label || asset.name || asset.title || "Creative Asset"}</h3>
                                    {asset.message && <p className="text-zinc-400 text-xs mt-1 line-clamp-2">{asset.message}</p>}
                                </div>
                            )}
                        </div>
                    );
                })()}


                {/* Detail panel */}
                <div className="p-7 flex flex-col gap-5 overflow-y-auto max-h-[90vh]">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Award className="w-4 h-4" style={{ color }} />
                            <span className="text-[10px] font-black uppercase tracking-widest" style={{ color }}>Ad Performance Report</span>
                        </div>
                        <button onClick={onClose} className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/8 transition-all">
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                        {[
                            { label: "ROAS", value: asset.roas > 0 ? `${asset.roas}x` : "—", good: true, icon: TrendingUp },
                            { label: "CTR", value: asset.ctr > 0 ? `${asset.ctr}%` : "—", good: true, icon: MousePointerClick },
                            { label: "Conversiones", value: fmt(asset.conversions), good: true, icon: BarChart2 },
                        ].map((m, i) => (
                            <div key={i} className="p-2.5 rounded-xl text-center" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
                                <p className="font-black text-lg" style={{ color: m.good ? "#10b981" : "#f59e0b" }}>{m.value}</p>
                                <p className="text-[6px] text-zinc-700 uppercase tracking-widest mt-0.5">{m.label}</p>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { label: "Impresiones", value: fmt(asset.impressions), icon: Eye, color: pc.color },
                            { label: "Gasto", value: `$${fmt(asset.spend)}`, icon: DollarSign, color: pc.color },
                        ].map((m, i) => (
                            <div key={i} className="flex items-center gap-2.5 p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
                                <div className="p-1.5 rounded-lg" style={{ background: `${m.color}15` }}>
                                    <m.icon className="w-3.5 h-3.5" style={{ color: m.color }} />
                                </div>
                                <div>
                                    <p className="text-white font-black text-sm">{m.value}</p>
                                    <p className="text-[7px] text-zinc-600 uppercase tracking-wider">{m.label}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div>
                        <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-2">Engagement Social</p>
                        <div className="grid grid-cols-2 gap-2">
                            {[
                                { label: "Likes", value: fmt(asset.likes), icon: Heart, color: "#e1306c" },
                                { label: "Comentarios", value: fmt(asset.comments), icon: MessageCircle, color: "#60a5fa" },
                                { label: "Compartidos", value: fmt(asset.shares), icon: Share2, color: "#a78bfa" },
                                { label: "Guardados", value: fmt(asset.saves), icon: Bookmark, color: "#10b981" },
                                { label: "Clicks", value: fmt(asset.clicks), icon: MousePointerClick, color: "#fbbc05" },
                                { label: "Engagement%", value: asset.impressions > 0 ? `${(((asset.likes || 0) + (asset.comments || 0) + (asset.shares || 0)) / (asset.impressions) * 100).toFixed(2)}%` : "—", icon: Zap, color: pc.color },
                            ].map((m, i) => (
                                <div key={i} className="flex items-center gap-2 p-2 rounded-lg" style={{ background: "rgba(255,255,255,0.02)" }}>
                                    <m.icon className="w-3 h-3 flex-shrink-0" style={{ color: m.color }} />
                                    <div>
                                        <p className="text-[10px] font-black text-white">{m.value}</p>
                                        <p className="text-[7px] text-zinc-600">{m.label}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5 p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.02)" }}>
                        <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mb-1">Trazabilidad Temporal (API)</p>
                        <div className="flex justify-between items-center text-[10px] font-black text-white">
                            <span className="text-zinc-500">Publicado:</span>
                            <span>{asset.startDate ? new Date(asset.startDate).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '—'}</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px] font-black text-white">
                            <span className="text-zinc-500">Último Cambio/Gasto:</span>
                            <span className="text-blue-400">{asset.updatedAt ? new Date(asset.updatedAt).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '—'}</span>
                        </div>
                    </div>

                    {asset.message && (
                        <div className="p-3 rounded-xl" style={{ background: `${pc.color}08`, border: `1px solid ${pc.color}18` }}>
                            <p className="text-[8px] font-black uppercase tracking-widest mb-1.5" style={{ color: pc.color }}>Copy del Ad</p>
                            <p className="text-zinc-300 text-xs leading-relaxed">"{asset.message}"</p>
                        </div>
                    )}

                    <div className="flex gap-2 pt-1">
                        <button
                            onClick={handleOpenPost}
                            disabled={!canOpenUrl}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-black border transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                            style={{ color: canOpenUrl ? pc.color : "#52525b", borderColor: canOpenUrl ? `${pc.color}40` : "rgba(255,255,255,0.08)" }}
                        >
                            <ExternalLink className="w-3.5 h-3.5" /> Ver en {pc.label}
                        </button>
                        <button
                            onClick={handleOptimize}
                            className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black text-white transition-all hover:scale-105"
                            style={{ background: "rgba(139,92,246,0.25)", border: "1px solid rgba(139,92,246,0.4)" }}
                        >
                            <Zap className="w-3.5 h-3.5 text-purple-400" />
                        </button>
                        <button
                            onClick={handleOptimize}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-black text-white transition-all"
                            style={{ background: `linear-gradient(135deg, ${color}cc, ${color})` }}
                        >
                            <Sparkles className="w-3.5 h-3.5" /> Crear variación
                        </button>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
}
