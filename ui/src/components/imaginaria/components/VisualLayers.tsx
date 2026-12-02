"use client";

import React from 'react';
import { Layers, ArrowUp, ArrowDown, Eye, EyeOff, Lock, Unlock, Trash2, Type as TypeIcon, Image as ImageIcon, Square } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Layer } from '../types';

interface VisualLayersProps {
    layers: Layer[];
    selectedId: string | null;
    onSelect: (id: string) => void;
    onToggleVisibility: (id: string) => void;
    onToggleLock: (id: string) => void;
    onDelete: (id: string) => void;
    onMoveUp: (id: string) => void;
    onMoveDown: (id: string) => void;
}

export default function VisualLayers({
    layers, selectedId, onSelect, onToggleVisibility, onToggleLock, onDelete, onMoveUp, onMoveDown
}: VisualLayersProps) {
    return (
        <div className="flex-1 flex flex-col overflow-hidden pt-6 border-t border-white/5 mt-6">
            <div className="flex items-center gap-2 mb-4">
                <div className="w-1 h-3 bg-indigo-500 rounded-full" />
                <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Capas del Proyecto</span>
                <span className="ml-auto text-[8px] bg-white/5 px-2 py-0.5 rounded-md border border-white/10 text-zinc-500 font-bold">{layers.length}</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-2">
                {layers.map((layer) => (
                    <motion.div
                        layout
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        key={layer.id}
                        className={`group flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer ${selectedId === layer.id
                            ? "bg-indigo-500/10 border-indigo-500/30 ring-1 ring-indigo-500/20"
                            : "bg-white/[0.02] border-white/[0.05] hover:border-white/10 hover:bg-white/[0.04]"
                            }`}
                        onClick={() => onSelect(layer.id)}
                    >
                        {/* Thumbnail / Icon */}
                        <div className={`w-10 h-10 rounded-xl overflow-hidden border flex items-center justify-center flex-shrink-0 transition-colors ${selectedId === layer.id ? "border-indigo-500/40 bg-indigo-500/20" : "border-white/10 bg-black/40"}`}>
                            {layer.thumbnail ? (
                                <img src={layer.thumbnail} alt="" className="w-full h-full object-cover" />
                            ) : layer.type.includes('text') ? (
                                <TypeIcon size={16} className={selectedId === layer.id ? "text-indigo-400" : "text-zinc-600"} />
                            ) : layer.type.includes('image') ? (
                                <ImageIcon size={16} className={selectedId === layer.id ? "text-indigo-400" : "text-zinc-600"} />
                            ) : (
                                <Square size={16} className={selectedId === layer.id ? "text-indigo-400" : "text-zinc-600"} />
                            )}
                        </div>

                        <div className="flex-1 min-w-0">
                            <p className={`text-[11px] font-bold truncate ${selectedId === layer.id ? "text-white" : "text-zinc-400"}`}>{layer.name}</p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[7px] text-zinc-600 font-black uppercase tracking-wider">{layer.type}</span>
                                {!layer.visible && <div className="w-1 h-1 rounded-full bg-red-500" />}
                            </div>
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                            <button
                                onClick={(e) => { e.stopPropagation(); onToggleVisibility(layer.id); }}
                                className={`p-2 rounded-xl transition-colors ${layer.visible ? "text-zinc-600 hover:text-white" : "text-red-500 bg-red-500/10"}`}
                            >
                                {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); onDelete(layer.id); }}
                                className="p-2 text-zinc-600 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>
                    </motion.div>
                ))}

                {layers.length === 0 && (
                    <div className="py-12 flex flex-col items-center justify-center border-2 border-dashed border-white/5 rounded-[2rem] text-zinc-700">
                        <Layers size={24} className="opacity-10 mb-3" />
                        <p className="text-[10px] font-bold tracking-widest uppercase">Sin capas</p>
                    </div>
                )}
            </div>
        </div>
    );
}
