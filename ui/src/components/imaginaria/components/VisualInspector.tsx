"use client";

import React from 'react';
import { Settings, Wand2, FlipHorizontal, FlipVertical, Trash2, Maximize, Palette, Sparkles, SlidersHorizontal, ArrowUpRight, PenTool } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWorkspace } from '@/context/WorkspaceContext';

interface VisualInspectorProps {
    selectedObject: any;
    onUpdateProperty: (prop: string, value: any) => void;
    onDelete: () => void;
    onFlipX: () => void;
    onFlipY: () => void;
    onRefineEdges?: () => void;
    onSuggestCopy?: () => void;
}

export default function VisualInspector({
    selectedObject, onUpdateProperty, onDelete, onFlipX, onFlipY, onRefineEdges, onSuggestCopy
}: VisualInspectorProps) {
    const { activeClient } = useWorkspace();
    const brandColors = activeClient?.brandAssets?.colors || [];

    if (!selectedObject) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
                <motion.div
                    animate={{ y: [0, -10, 0] }}
                    transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                    className="w-20 h-20 bg-indigo-500/5 rounded-[2.5rem] border border-indigo-500/10 flex items-center justify-center mb-8 relative"
                >
                    <Maximize className="w-10 h-10 text-indigo-500/20" />
                    <div className="absolute inset-0 bg-indigo-500/5 blur-xl rounded-full" />
                </motion.div>
                <h3 className="text-zinc-400 text-[10px] font-black uppercase tracking-[0.3em] mb-3">Editor Inactivo</h3>
                <p className="text-zinc-600 text-[11px] leading-relaxed font-medium">Selecciona un elemento para desbloquear las herramientas de diseño avanzado.</p>
            </div>
        );
    }

    const type = selectedObject.type;
    const isImage = type === 'image' || type === 'FabricImage';
    const isText = type === 'i-text' || type === 'textbox' || type === 'text';

    return (
        <div className="space-y-10">
            {/* Header / Active Element */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                        <Settings size={14} className="text-indigo-400" />
                    </div>
                    <div>
                        <h2 className="text-[10px] font-black uppercase tracking-widest text-white">Propiedades</h2>
                        <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-widest mt-0.5">{type}</p>
                    </div>
                </div>
            </div>

            {/* Transform Section */}
            <div className="space-y-6">
                <div className="flex items-center gap-2 mb-2">
                    <div className="w-1 h-3 bg-indigo-500 rounded-full" />
                    <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Transformación</span>
                </div>

                {/* Opacity Control */}
                <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-4">
                    <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest">
                        <span className="text-zinc-500">Opacidad</span>
                        <span className="text-white">{(selectedObject.opacity * 100).toFixed(0)}%</span>
                    </div>
                    <input
                        type="range" min="0" max="1" step="0.01"
                        value={selectedObject.opacity || 1}
                        onChange={(e) => onUpdateProperty('opacity', parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-zinc-900 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                </div>

                {/* Rotation Control */}
                <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-4">
                    <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest">
                        <span className="text-zinc-500">Rotación</span>
                        <span className="text-white">{(selectedObject.angle || 0).toFixed(0)}°</span>
                    </div>
                    <input
                        type="range" min="0" max="360" step="1"
                        value={selectedObject.angle || 0}
                        onChange={(e) => onUpdateProperty('angle', parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-zinc-900 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                </div>

                {/* Flip Actions */}
                <div className="flex gap-2">
                    <button
                        onClick={onFlipX}
                        className={`flex-1 py-3 rounded-2xl text-[9px] font-black uppercase flex items-center justify-center gap-2 transition-all border ${selectedObject.flipX ? "bg-indigo-500/20 border-indigo-500/30 text-indigo-400" : "bg-white/5 border-white/5 text-zinc-500 hover:bg-white/10"}`}
                    >
                        <FlipHorizontal size={14} /> Flip X
                    </button>
                    <button
                        onClick={onFlipY}
                        className={`flex-1 py-3 rounded-2xl text-[9px] font-black uppercase flex items-center justify-center gap-2 transition-all border ${selectedObject.flipY ? "bg-indigo-500/20 border-indigo-500/30 text-indigo-400" : "bg-white/5 border-white/5 text-zinc-500 hover:bg-white/10"}`}
                    >
                        <FlipVertical size={14} /> Flip Y
                    </button>
                </div>
            </div>

            {/* Appearance Section */}
            {!isImage && (
                <div className="space-y-6 pt-6 border-t border-white/5">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-1 h-3 bg-purple-500 rounded-full" />
                        <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Apariencia</span>
                    </div>

                    <div className="grid grid-cols-5 gap-2">
                        {brandColors.map((color, i) => (
                            <button
                                key={i}
                                className={`w-10 h-10 rounded-xl border-2 transition-transform hover:scale-110 ${selectedObject.fill === color ? "border-white shadow-[0_0_15px_rgba(255,255,255,0.3)]" : "border-transparent"}`}
                                style={{ backgroundColor: color }}
                                onClick={() => onUpdateProperty('fill', color)}
                            />
                        ))}
                        <div className="relative group w-10 h-10">
                            <input
                                type="color"
                                className="absolute inset-0 w-full h-full rounded-xl bg-zinc-900 border border-white/10 cursor-pointer appearance-none p-0 overflow-hidden opacity-0 z-10"
                                onChange={(e) => onUpdateProperty('fill', e.target.value)}
                                value={typeof selectedObject.fill === 'string' ? selectedObject.fill : '#ffffff'}
                            />
                            <div className="w-full h-full rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center">
                                <Palette size={16} className="text-white" />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Typography Section */}
            {isText && (
                <div className="space-y-6 pt-6 border-t border-white/5">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-1 h-3 bg-emerald-500 rounded-full" />
                        <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Tipografía</span>
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={onSuggestCopy}
                        className="w-full py-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-3 shadow-xl shadow-indigo-600/20"
                    >
                        <Sparkles size={16} /> Refinar con Imaginaria
                    </motion.button>

                    <div className="space-y-3">
                        <label className="text-[8px] font-black text-zinc-600 uppercase tracking-widest ml-1">Font Family</label>
                        <select
                            value={selectedObject.fontFamily}
                            onChange={(e) => onUpdateProperty('fontFamily', e.target.value)}
                            className="w-full bg-[#0a0a0f] text-white text-[11px] font-bold p-3.5 rounded-2xl border border-white/10 focus:outline-none focus:border-indigo-500 transition-all appearance-none"
                            style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='white'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 1rem center', backgroundSize: '1em' }}
                        >
                            <option value="Inter">Inter (Display)</option>
                            <option value="Outfit">Outfit (Agency)</option>
                            <option value="Roboto">Roboto (Clean)</option>
                            <option value="Montserrat">Montserrat (Bold Modern)</option>
                            <option value="Bebas Neue">Bebas Neue (Impact)</option>
                            <option value="Playfair Display">Playfair Display (Elegant)</option>
                            <option value="DM Sans">DM Sans (Minimal)</option>
                            {(activeClient?.brandAssets?.fonts || []).map((f: string) => (
                                <option key={f} value={f}>{f} (Brand)</option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => onUpdateProperty('fontStyle', selectedObject.fontStyle === 'italic' ? 'normal' : 'italic')} className={`py-3 text-[9px] font-black rounded-xl border uppercase transition-all ${selectedObject.fontStyle === 'italic' ? "bg-indigo-500 border-indigo-500 text-white shadow-lg shadow-indigo-500/20" : "bg-white/5 border-white/5 text-zinc-500"}`}>Italic</button>
                    </div>

                    {/* Stroke and Shadow Section */}
                    <div className="space-y-6 pt-4 border-t border-white/5">
                        <div className="flex items-center gap-2">
                             <PenTool size={12} className="text-zinc-500" />
                             <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Contorno & Glow</span>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-3">
                                <p className="text-[7px] font-black text-zinc-500 uppercase">Grosor Borde</p>
                                <input
                                    type="range" min="0" max="20" step="1"
                                    value={selectedObject.strokeWidth || 0}
                                    onChange={(e) => onUpdateProperty('strokeWidth', parseInt(e.target.value))}
                                    className="w-full h-1 bg-zinc-900 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                />
                            </div>
                            <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-3">
                                <p className="text-[7px] font-black text-zinc-500 uppercase">Color Borde</p>
                                <input
                                    type="color"
                                    value={selectedObject.stroke || "#000000"}
                                    onChange={(e) => onUpdateProperty('stroke', e.target.value)}
                                    className="w-full h-8 bg-zinc-900 border-none cursor-pointer rounded-lg"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="flex items-center gap-2">
                            <SlidersHorizontal size={12} className="text-zinc-500" />
                            <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Ajustes de Texto</span>
                        </div>
                        
                        {/* Letter Spacing */}
                        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-4">
                            <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-widest">
                                <span className="text-zinc-500">Espaciado (Kern)</span>
                                <span className="text-white">{(selectedObject.charSpacing || 0)}</span>
                            </div>
                            <input
                                type="range" min="-100" max="1000" step="10"
                                value={selectedObject.charSpacing || 0}
                                onChange={(e) => onUpdateProperty('charSpacing', parseInt(e.target.value))}
                                className="w-full h-1 bg-zinc-900 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                            />
                        </div>

                        {/* Line Height */}
                        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-4">
                            <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-widest">
                                <span className="text-zinc-500">Interlineado</span>
                                <span className="text-white">{(selectedObject.lineHeight || 1).toFixed(1)}</span>
                            </div>
                            <input
                                type="range" min="0.5" max="3" step="0.1"
                                value={selectedObject.lineHeight || 1}
                                onChange={(e) => onUpdateProperty('lineHeight', parseFloat(e.target.value))}
                                className="w-full h-1 bg-zinc-900 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                            />
                        </div>

                        {/* Alignment */}
                        <div className="flex p-1 bg-zinc-900 rounded-xl border border-white/5 gap-1">
                            {['left', 'center', 'right'].map(align => (
                                <button 
                                    key={align}
                                    onClick={() => onUpdateProperty('textAlign', align)}
                                    className={`flex-1 py-1.5 rounded-lg text-[8px] font-black uppercase transition-all ${selectedObject.textAlign === align ? 'bg-white text-black' : 'text-zinc-600 hover:text-white'}`}
                                >
                                    {align}
                                </button>
                            ))}
                        </div>

                        {/* Uppercase Toggle */}
                        <button 
                            onClick={() => {
                                const newText = selectedObject.text || "";
                                onUpdateProperty('text', newText === newText.toUpperCase() ? newText.toLowerCase() : newText.toUpperCase());
                            }}
                            className="w-full py-3 bg-white/5 border border-white/5 rounded-xl text-[9px] font-black uppercase text-zinc-500 hover:text-white flex items-center justify-center gap-2"
                        >
                            <ArrowUpRight size={14} /> Toggle Mayúsculas
                        </button>
                    </div>
                </div>
            )}

            {/* AI Refinement Section */}
            {isImage && (
                <div className="space-y-6 pt-6 border-t border-white/5">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-1 h-3 bg-amber-500 rounded-full" />
                        <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">IA Experimental</span>
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={onRefineEdges}
                        className="w-full py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-3 border border-white/10"
                    >
                        <Wand2 size={16} className="text-amber-400" /> Refinar Bordes
                    </motion.button>
                </div>
            )}

            {/* Delete Action */}
            <div className="pt-8 mt-auto">
                <button
                    onClick={onDelete}
                    className="w-full py-4 bg-red-500/5 hover:bg-red-500/15 text-red-500 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 border border-red-500/10 group"
                >
                    <Trash2 size={16} className="group-hover:rotate-12 transition-transform" /> Eliminar Objeto
                </button>
            </div>
        </div>
    );
}
