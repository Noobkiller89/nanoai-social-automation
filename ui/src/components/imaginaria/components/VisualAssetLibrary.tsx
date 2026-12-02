"use client";

import React from 'react';
import { Plus, Search, Globe, Link as LinkIcon, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWorkspace } from '@/context/WorkspaceContext';

interface VisualAssetLibraryProps {
    onAddAsset: (url: string) => void;
    onClose: () => void;
}

export default function VisualAssetLibrary({ onAddAsset, onClose }: VisualAssetLibraryProps) {
    const { activeClient, updateClient } = useWorkspace();
    const brandAssets = activeClient?.brandAssets;
    
    // Merge configured logos with the primary brand logo
    const allLogos = [
        ...(activeClient?.logo ? [activeClient.logo] : []),
        ...(brandAssets?.logos || [])
    ];
    
    // Unique list
    const uniqueLogos = Array.from(new Set(allLogos));

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !activeClient) return;

        const reader = new FileReader();
        reader.onload = (f) => {
            const dataUrl = f.target?.result as string;
            const updatedClient = {
                ...activeClient,
                brandAssets: {
                    ...activeClient.brandAssets,
                    logos: [...(activeClient.brandAssets?.logos || []), dataUrl]
                }
            };
            updateClient(updatedClient);
        };
        reader.readAsDataURL(file);
    };

    return (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-10 sm:p-20" onClick={onClose}>
            {/* Backdrop Blur */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-[#050508]/60 backdrop-blur-2xl"
            />

            <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 40 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 40 }}
                transition={{ type: "spring", damping: 30, stiffness: 300 }}
                className="bg-[#0a0a0f] border border-white/10 rounded-[3rem] w-full max-w-5xl max-h-[85vh] overflow-hidden flex flex-col shadow-[0_40px_100px_rgba(0,0,0,0.9)] relative z-10"
                onClick={e => e.stopPropagation()}
            >
                {/* Header Asset Library */}
                <div className="p-10 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
                    <div>
                        <div className="flex items-center gap-4 mb-2">
                            <div className="w-12 h-12 rounded-[1.25rem] bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                                <Sparkles className="w-6 h-6 text-indigo-500" />
                            </div>
                            <div>
                                <h3 className="text-2xl font-black text-white tracking-tighter">Content Library</h3>
                                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-[0.3em] mt-1">Imaginaria Brand Ecosystem</p>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-4 bg-white/5 hover:bg-white/10 rounded-3xl text-zinc-500 hover:text-white transition-all border border-white/5"
                    >
                        <Plus className="w-6 h-6 rotate-45" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-12 custom-scrollbar space-y-16">
                    {/* Brand Logos */}
                    <div>
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-1 h-4 bg-indigo-500 rounded-full" />
                            <h4 className="text-xs font-black text-white uppercase tracking-widest">Activos de Marca Validados</h4>
                        </div>

                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                            {uniqueLogos.map((logo, i) => (
                                <motion.button
                                    whileHover={{ y: -5, scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    key={i}
                                    onClick={() => { onAddAsset(logo); onClose(); }}
                                    className="group aspect-square bg-[#030305] rounded-[2rem] p-8 border border-white/5 hover:border-indigo-500/40 transition-all flex items-center justify-center relative overflow-hidden shadow-2xl"
                                >
                                    <div className="absolute inset-x-0 bottom-0 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 opacity-0 group-hover:opacity-100 transition-all text-[9px] font-black text-white text-center uppercase tracking-widest translate-y-full group-hover:translate-y-0">
                                        Usar Activo
                                    </div>
                                    <img src={logo} className="w-full h-full object-contain transition-transform group-hover:scale-110" />
                                </motion.button>
                            ))}

                            <label className="aspect-square bg-white/5 border-2 border-dashed border-white/10 hover:border-indigo-500/50 rounded-[2rem] flex flex-col items-center justify-center gap-4 cursor-pointer transition-all group overflow-hidden relative">
                                <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                                <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center group-hover:bg-indigo-500/10 transition-colors">
                                    <Plus className="w-8 h-8 text-zinc-500 group-hover:text-indigo-400" />
                                </div>
                                <span className="text-[10px] font-black text-zinc-500 group-hover:text-zinc-300 uppercase tracking-widest">Subir Activo</span>
                                <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} />
                            </label>

                            {uniqueLogos.length === 0 && (
                                <div className="col-span-full py-20 bg-white/[0.02] border border-dashed border-white/10 rounded-[2.5rem] flex flex-col items-center justify-center gap-4 text-zinc-600">
                                    <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
                                        <Plus className="w-6 h-6 opacity-20" />
                                    </div>
                                    <p className="text-[11px] font-bold tracking-widest uppercase">No hay logos configurados</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Color Palette */}
                    <div>
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-1 h-4 bg-purple-500 rounded-full" />
                            <h4 className="text-xs font-black text-white uppercase tracking-widest">Paleta Cromática</h4>
                        </div>

                        <div className="flex flex-wrap gap-6">
                            {[activeClient?.color, activeClient?.secondaryColor, ...(brandAssets?.colors || [])]
                                .filter(Boolean)
                                .map((color, i) => (
                                    <div key={i} className="group flex flex-col items-center gap-4">
                                        <motion.div
                                            whileHover={{ scale: 1.1, rotate: 5 }}
                                            className="w-20 h-20 rounded-[1.5rem] border border-white/10 shadow-2xl relative overflow-hidden"
                                            style={{ backgroundColor: color }}
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-tr from-black/20 to-transparent pointer-events-none" />
                                        </motion.div>
                                        <span className="text-[10px] font-black text-zinc-600 bg-white/5 px-3 py-1 rounded-full uppercase tracking-tighter border border-white/5">{color}</span>
                                    </div>
                                ))}
                        </div>
                    </div>

                    {/* Integrated Services */}
                    <div>
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-1 h-4 bg-emerald-500 rounded-full" />
                            <h4 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Servicios Integrados (Próximamente)</h4>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 opacity-30">
                            {[
                                { icon: <Globe />, label: "Google Drive Assets", color: "blue" },
                                { icon: <Search />, label: "Bing Media Search", color: "purple" },
                                { icon: <LinkIcon />, label: "Dynamic URL Assets", color: "emerald" }
                            ].map((service, i) => (
                                <div key={i} className="p-8 bg-white/[0.03] rounded-[2rem] border border-white/5 flex flex-col items-center gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
                                        {React.cloneElement(service.icon as React.ReactElement, { className: `w-6 h-6 text-${service.color}-500` })}
                                    </div>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500">{service.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
