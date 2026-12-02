"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, forwardRef } from "react";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
    Heart, MessageCircle, Share2, Bookmark, MousePointerClick,
    Eye, TrendingUp, DollarSign, X, Award, Zap, Sparkles,
    ExternalLink, BarChart2, Search
} from "lucide-react";

// ─── Platform config ──────────────────────────────────────────────────────────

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

function getPlatformKey(p: string) {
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

// ─── Status badge ─────────────────────────────────────────────────────────────

const STATUS_BADGE = {
    winner: { label: "🏆 Winner", color: "#10b981", bg: "rgba(16,185,129,0.12)" },
    testing: { label: "🧪 Testing", color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
    retired: { label: "💤 Retirado", color: "#6b7280", bg: "rgba(107,114,128,0.12)" },
};

import AssetModal from "./AssetModal";

// ─── Asset Card ───────────────────────────────────────────────────────────────

const AssetCard = forwardRef<HTMLDivElement, { asset: any; index: number; color: string; onClick: () => void }>(
    ({ asset, index, color, onClick }, ref) => {
        const pk = getPlatformKey(asset.platform);
        const pc = PLATFORM_CONFIG[pk] || PLATFORM_CONFIG.meta;
        const st = STATUS_BADGE[asset.status as keyof typeof STATUS_BADGE] || STATUS_BADGE.testing;

        return (
            <motion.div
                ref={ref}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
                whileHover={{ y: -6, scale: 1.01 }}
                onClick={onClick}
                className="flex flex-col rounded-2xl overflow-hidden cursor-pointer group"
                style={{
                    background: "rgba(10,10,16,0.95)",
                    border: `1px solid ${pc.color}35`,
                    boxShadow: `0 8px 32px ${pc.color}10`,
                    borderLeft: `3px solid ${pc.color}`
                }}
            >
                <div className="relative aspect-[4/3] overflow-hidden">
                    {asset.platform === "Google_Search" || asset.format === "Text Ad" ? (
                        <div className="w-full h-full bg-white border-b border-zinc-200 p-6 flex flex-col justify-end shadow-inner relative">
                            <div className="absolute top-4 left-6 flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-zinc-100 border border-zinc-200">
                                <Search size={10} className="text-zinc-400" />
                                <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Google Search</span>
                            </div>
                            <p className="text-[10px] text-zinc-900 font-bold mb-1 flex items-center gap-1.5">
                                Patrocinado
                                <span className="text-zinc-400">• {asset.display_url || "www.nanoai.app"}</span>
                            </p>
                            <h4 className="text-[#1a0dab] font-medium text-[17px] leading-tight hover:underline cursor-pointer mb-2 line-clamp-2 tracking-tight">{asset.headline || asset.label}</h4>
                            <p className="text-[#4d5156] text-[11px] leading-relaxed line-clamp-3">{asset.description || "Descubre todo lo que necesitas para llevar tus resultados al siguiente nivel. Empieza hoy mismo o agenda una demostración con nuestro equipo comercial."}</p>
                        </div>
                    ) : (
                        <>
                            <img src={asset.url || 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=600&auto=format&fit=crop'} alt={asset.label} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                            <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, transparent 30%, rgba(0,0,0,0.85))" }} />
                        </>
                    )}
                    
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black text-white shadow-lg"
                            style={{ background: pc.color, boxShadow: `0 2px 12px ${pc.color}60` }}>
                            <span className="text-sm">{pc.emoji}</span>
                            <span className="uppercase tracking-wide">{pc.label}</span>
                        </div>
                        <div className="px-2 py-1 rounded-full text-[8px] font-black text-white" style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}>
                            {asset.format}
                        </div>
                    </div>
                    <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full text-[8px] font-black" style={{ background: st.bg, color: st.color, border: `1px solid ${st.color}30` }}>
                        {st.label}
                    </div>
                    
                    {asset.platform !== "Google_Search" && asset.format !== "Text Ad" && (
                        <div className="absolute bottom-3 left-3 right-3">
                            <p className="text-white font-black text-sm leading-tight truncate px-1">{asset.label}</p>
                        </div>
                    )}
                </div>

                <div className="p-4 flex flex-col gap-3">
                    <div className="grid grid-cols-3 gap-1.5">
                        {[
                            { label: "ROAS", value: asset.roas > 0 ? `${asset.roas}x` : "—", good: true },
                            { label: "CTR", value: asset.ctr > 0 ? `${asset.ctr}%` : "—", good: asset.ctr >= 2 },
                            { label: "Conv.", value: fmt(asset.conversions), good: true },
                        ].map((m, i) => (
                            <div key={i} className="text-center py-2 rounded-xl" style={{ background: "rgba(255,255,255,0.03)" }}>
                                <p className="font-black text-base" style={{ color: m.value === "—" ? "#52525b" : m.good ? "#10b981" : "#f59e0b" }}>{m.value}</p>
                                <p className="text-[7px] text-zinc-600 uppercase tracking-wider">{m.label}</p>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 border-t border-white/5 pt-3">
                        {[
                            { icon: Heart, value: fmt(asset.likes), color: "#e1306c", label: "likes" },
                            { icon: MessageCircle, value: fmt(asset.comments), color: "#60a5fa", label: "com." },
                            { icon: Share2, value: fmt(asset.shares), color: "#a78bfa", label: "shares" },
                            { icon: Bookmark, value: fmt(asset.saves), color: "#10b981", label: "saved" },
                        ].map((m, i) => (
                            <div key={i} className="flex flex-col items-center gap-0.5">
                                <m.icon className="w-3 h-3" style={{ color: m.color }} />
                                <p className="text-[9px] font-black text-white">{m.value}</p>
                                <p className="text-[6px] text-zinc-700 uppercase">{m.label}</p>
                            </div>
                        ))}
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-white/5">
                        <div className="flex flex-col gap-0.5 text-left">
                            {asset.startDate && <p className="text-[7px] font-black text-zinc-500 uppercase tracking-widest">Pub: {new Date(asset.startDate).toLocaleDateString('es-ES')}</p>}
                            {asset.updatedAt && <p className="text-[7px] font-black text-blue-500/80 uppercase tracking-widest">Mod: {new Date(asset.updatedAt).toLocaleDateString('es-ES')}</p>}
                        </div>
                        <span className="text-[8px] font-black group-hover:translate-x-1 transition-transform" style={{ color: pc.color }}>Ver →</span>
                    </div>
                </div>
            </motion.div>
        );
    }
);

AssetCard.displayName = "AssetCard";

// ─── Main component ───────────────────────────────────────────────────────────

export default function WallOfSuccess() {
    const { activeClient } = useWorkspace();
    const [selectedAsset, setSelectedAsset] = useState<any>(null);
    const [filter, setFilter] = useState<"all" | "winner" | "testing" | "retired">("all");

    const color = activeClient.color;
    const assets = activeClient.topAssets || [];

    const filtered = filter === "all" ? assets : assets.filter(a => a.status === filter);

    // Grouping logic for sections
    const platformsWithAssets = Array.from(new Set(filtered.map(a => getPlatformKey(a.platform))));

    const totals = {
        likes: assets.reduce((s, a) => s + (a.likes || 0), 0),
        comments: assets.reduce((s, a) => s + (a.comments || 0), 0),
        shares: assets.reduce((s, a) => s + (a.shares || 0), 0),
        saves: assets.reduce((s, a) => s + (a.saves || 0), 0),
        reach: assets.reduce((s, a) => s + a.impressions, 0),
        spend: assets.reduce((s, a) => s + a.spend, 0),
    };

    return (
        <div className="space-y-6 px-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="h-px w-12 rounded-full" style={{ background: `linear-gradient(to right, ${color}, transparent)` }} />
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500">Sovereign Intelligence</p>
                        <h2 className="text-xl font-black text-white tracking-tight mt-0.5">Top-Performing Ad Assets</h2>
                    </div>
                </div>

                <div className="flex items-center gap-2 p-1 rounded-xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    {(["all", "winner", "testing", "retired"] as const).map(f => (
                        <button key={f} onClick={() => setFilter(f)}
                            className="px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all"
                            style={{
                                background: filter === f ? `${color}20` : "transparent",
                                color: filter === f ? color : "#52525b",
                                border: filter === f ? `1px solid ${color}40` : "1px solid transparent",
                            }}>
                            {f === "all" ? "Todos" : f === "winner" ? "🏆 Ganadores" : f === "testing" ? "🧪 Testing" : "💤 Retirados"}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                {[
                    { label: "Likes", value: totals.likes, icon: Heart, color: "#e1306c" },
                    { label: "Coms", value: totals.comments, icon: MessageCircle, color: "#60a5fa" },
                    { label: "Shares", value: totals.shares, icon: Share2, color: "#a78bfa" },
                    { label: "Saved", value: totals.saves, icon: Bookmark, color: "#10b981" },
                    { label: "Reach", value: fmt(totals.reach), icon: Eye, color: color },
                    { label: "Spend", value: `$${fmt(totals.spend)}`, icon: DollarSign, color: color },
                ].map((s, i) => (
                    <div key={i} className="flex items-center gap-2 p-2.5 rounded-lg" style={{ background: "rgba(10,10,16,0.9)", border: "1px solid rgba(255,255,255,0.04)" }}>
                        <s.icon className="w-3 h-3 flex-shrink-0" style={{ color: s.color }} />
                        <div>
                            <p className="font-black text-xs text-white leading-none">{s.value}</p>
                            <p className="text-[6px] text-zinc-700 uppercase tracking-wider mt-1">{s.label}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
                {[
                    { key: "meta", label: "Meta Ads Winners", icon: PLATFORM_CONFIG.meta.emoji, color: "#1877f2", sub: "FB & IG Intelligence" },
                    { key: "google", label: "Google Search & PMax", icon: PLATFORM_CONFIG.google.emoji, color: "#fbbc05", sub: "Search & Display" },
                    { key: "tiktok", label: "TikTok UGC & Reels", icon: PLATFORM_CONFIG.tiktok.emoji, color: "#ff0050", sub: "Vertical Performance" }
                ].map((section, sIdx) => {
                    const sectionAssets = filtered.filter(a => {
                        const pk = getPlatformKey(a.platform);
                        if (section.key === "meta") return ["meta", "facebook", "instagram"].includes(pk);
                        return pk === section.key;
                    });

                    if (sectionAssets.length === 0 && filter !== "all") return null;

                    return (
                        <div key={section.key} className="space-y-6 relative">
                            {/* Section Header */}
                            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 px-2">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-xl relative overflow-hidden"
                                        style={{ background: `linear-gradient(135deg, ${section.color}20, ${section.color}05)`, border: `1px solid ${section.color}20` }}>
                                        <div className="absolute inset-0 opacity-10" style={{ background: `radial-gradient(circle at center, ${section.color}, transparent)` }} />
                                        <span className="relative z-10">{section.icon}</span>
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <div className="w-1 h-1 rounded-full animate-pulse" style={{ backgroundColor: section.color }} />
                                            <p className="text-[7px] font-black uppercase tracking-widest opacity-40 text-zinc-600">Channel 0{sIdx + 1}</p>
                                        </div>
                                        <h3 className="text-xl font-black text-white tracking-tighter uppercase italic">
                                            {section.label}
                                        </h3>
                                        <p className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest mt-0.5">{section.sub}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Assets Grid - Vertical in columns */}
                            <div className="flex flex-col gap-3">
                                <AnimatePresence mode="popLayout">
                                    {sectionAssets.map((asset, i) => (
                                        <AssetCard key={`${asset.id}-${asset.platform}-${i}`} asset={asset} index={i} color={color} onClick={() => setSelectedAsset(asset)} />
                                    ))}
                                </AnimatePresence>
                                {sectionAssets.length === 0 && (
                                    <div className="py-12 flex items-center justify-center rounded-2xl border border-dashed border-white/5 bg-white/[0.01]">
                                        <p className="text-zinc-700 text-[9px] font-black uppercase tracking-widest italic text-center px-4">Awaiting Intel...</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <AnimatePresence>
                {selectedAsset && (
                    <AssetModal
                        asset={selectedAsset}
                        color={color}
                        onClose={() => setSelectedAsset(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
