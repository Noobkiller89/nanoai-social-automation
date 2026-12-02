"use client";

import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    MousePointer2, Hand, Type, Square, Circle, Triangle,
    Minus, Star, Hexagon, PenTool, Scissors,
    ImagePlus, Trash2, LayoutTemplate,
    Maximize2, Diamond
} from 'lucide-react';

interface VisualToolbarProps {
    addText: () => void;
    addRect: () => void;
    addCircle: () => void;
    addTriangle: () => void;
    addStar: () => void;
    addPolygon: () => void;
    addLine: () => void;
    addArrow: () => void;
    setBackgroundColor: (color: string) => void;
    startPointCrop: () => void;
    isCroppingMode: boolean;
    isPanningMode: boolean;
    setIsPanningMode: (v: boolean) => void;
    isDrawingMode: boolean;
    setIsDrawingMode: (v: boolean) => void;
    recenterCanvas: () => void;
    handleClearCanvas: () => void;
    showAssets: () => void;
    onUploadImage: (dataUrl: string) => void;
    activeColor: string;
}

function ToolBtn({ icon, label, active = false, onClick, danger = false, accent = false }: {
    icon: React.ReactNode;
    label: string;
    active?: boolean;
    danger?: boolean;
    accent?: boolean;
    onClick: () => void;
}) {
    return (
        <motion.button
            whileHover={{ scale: 1.08, x: 3 }}
            whileTap={{ scale: 0.9 }}
            onClick={onClick}
            title={label}
            className={`relative w-10 h-10 flex items-center justify-center rounded-xl transition-all group ${active
                ? 'bg-indigo-500 text-white shadow-[0_0_18px_rgba(99,102,241,0.5)]'
                : danger
                    ? 'text-red-500/40 hover:bg-red-500/10 hover:text-red-400'
                    : accent
                        ? 'text-violet-400 hover:bg-violet-500/10 hover:text-violet-300'
                        : 'text-zinc-500 hover:bg-white/8 hover:text-zinc-200'
                }`}
        >
            {icon}
            <span className="absolute left-[calc(100%+8px)] top-1/2 -translate-y-1/2 px-2 py-1 bg-zinc-900 border border-white/10 rounded-lg text-[9px] font-bold text-white whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-[999] shadow-xl">
                {label}
            </span>
        </motion.button>
    );
}

function Divider() {
    return <div className="w-7 h-px bg-white/[0.06] my-1 mx-auto flex-shrink-0" />;
}

/** A toolbar group that shows a flyout submenu on hover */
function FlyoutGroup({ icon, label, active = false, children }: {
    icon: React.ReactNode;
    label: string;
    active?: boolean;
    children: React.ReactNode;
}) {
    const [open, setOpen] = useState(false);
    return (
        <div
            className="relative"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
        >
            <motion.button
                whileHover={{ scale: 1.08, x: 3 }}
                whileTap={{ scale: 0.9 }}
                title={label}
                className={`relative w-10 h-10 flex items-center justify-center rounded-xl transition-all group ${active ? 'bg-indigo-500 text-white' : 'text-zinc-500 hover:bg-white/8 hover:text-zinc-200'
                    }`}
            >
                {icon}
                {/* Small arrow indicating submenu */}
                <span className="absolute bottom-0.5 right-0.5 w-1.5 h-1.5 text-[4px] text-zinc-700">▶</span>
            </motion.button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, x: -8, scale: 0.95 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -8, scale: 0.95 }}
                        transition={{ duration: 0.12 }}
                        className="absolute left-[calc(100%+8px)] top-0 bg-[#0e0e16] border border-white/10 rounded-2xl p-2 shadow-2xl z-[999] flex flex-col gap-1 min-w-[140px]"
                    >
                        {children}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function SubItem({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/8 transition-all text-xs font-bold text-left w-full"
        >
            <span className="text-zinc-500">{icon}</span>
            {label}
        </button>
    );
}

export default function VisualToolbar({
    addText, addRect, addCircle, addTriangle, addStar, addPolygon, addLine, addArrow,
    setBackgroundColor, startPointCrop, isCroppingMode, isPanningMode, setIsPanningMode,
    isDrawingMode, setIsDrawingMode, recenterCanvas, handleClearCanvas, showAssets,
    onUploadImage, activeColor
}: VisualToolbarProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const dataUrl = ev.target?.result as string;
            if (dataUrl) onUploadImage(dataUrl);
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    return (
        <aside className="w-14 border-r border-white/[0.05] bg-[#08080f]/90 backdrop-blur-2xl flex flex-col items-center py-4 gap-1.5 z-10 shadow-2xl flex-shrink-0">

            {/* ── Select & Pan ── */}
            <ToolBtn
                icon={<MousePointer2 size={16} />}
                label="Seleccionar (V)"
                active={!isPanningMode && !isDrawingMode && !isCroppingMode}
                onClick={() => { setIsPanningMode(false); setIsDrawingMode(false); }}
            />
            <ToolBtn
                icon={<Hand size={16} />}
                label="Mover Canvas (H)"
                active={isPanningMode}
                onClick={() => { setIsPanningMode(!isPanningMode); setIsDrawingMode(false); }}
            />

            <Divider />

            {/* ── Text ── */}
            <ToolBtn icon={<Type size={16} />} label="Texto (T)" onClick={addText} />

            <Divider />

            {/* ── Shapes flyout ── */}
            <FlyoutGroup icon={<Square size={16} />} label="Formas">
                <SubItem icon={<Square size={13} />} label="Rectángulo" onClick={addRect} />
                <SubItem icon={<Circle size={13} />} label="Círculo" onClick={addCircle} />
                <SubItem icon={<Triangle size={13} />} label="Triángulo" onClick={addTriangle} />
                <SubItem icon={<Minus size={13} />} label="Línea" onClick={addLine} />
                <SubItem icon={<Star size={13} />} label="Estrella" onClick={addStar} />
                <SubItem icon={<Hexagon size={13} />} label="Hexágono" onClick={addPolygon} />
                <SubItem icon={<Diamond size={13} />} label="Diamante" onClick={addPolygon} />
            </FlyoutGroup>

            <Divider />

            {/* ── Images ── */}
            <ToolBtn
                icon={<ImagePlus size={16} />}
                label="Subir Imagen Local"
                onClick={() => fileInputRef.current?.click()}
            />
            <ToolBtn
                icon={<LayoutTemplate size={16} />}
                label="Asset Library / Logos"
                onClick={showAssets}
                accent
            />
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />

            <Divider />

            {/* ── Draw & Crop ── */}
            <ToolBtn
                icon={<PenTool size={16} />}
                label="Dibujo Libre (B)"
                active={isDrawingMode}
                onClick={() => { setIsDrawingMode(!isDrawingMode); setIsPanningMode(false); }}
            />
            <ToolBtn
                icon={<Scissors size={16} />}
                label="Recorte por Puntos"
                active={isCroppingMode}
                onClick={startPointCrop}
                accent
            />

            <Divider />

            {/* ── Canvas ── */}
            <ToolBtn icon={<Maximize2 size={16} />} label="Ajustar vista (F)" onClick={recenterCanvas} />

            {/* Background color */}
            <div className="relative group w-10 h-10 flex items-center justify-center cursor-pointer">
                <div
                    className="w-6 h-6 rounded-lg border border-white/20 shadow-md cursor-pointer hover:scale-110 transition-transform overflow-hidden relative"
                    title="Color de Fondo"
                >
                    <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg,#0d0d20,#4a0080,#0d0d20)' }} />
                    <input
                        type="color"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        onChange={(e) => setBackgroundColor(e.target.value)}
                        defaultValue="#ffffff"
                    />
                </div>
                <span className="absolute left-[calc(100%+8px)] top-1/2 -translate-y-1/2 px-2 py-1 bg-zinc-900 border border-white/10 rounded-lg text-[9px] font-bold text-white whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-xl">
                    Fondo
                </span>
            </div>

            {/* ── Bottom: Branding + Clear ── */}
            <div className="mt-auto flex flex-col items-center gap-2 pb-1">
                <div className="[writing-mode:vertical-lr] rotate-180">
                    <span className="text-[6px] font-black text-zinc-800 uppercase tracking-[0.35em]">IMAGINARIA</span>
                </div>
                <motion.button
                    whileHover={{ scale: 1.1, rotate: 8 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={handleClearCanvas}
                    className="w-10 h-10 flex items-center justify-center text-red-500/25 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all border border-transparent hover:border-red-500/20"
                    title="Limpiar Canvas"
                >
                    <Trash2 size={16} />
                </motion.button>
            </div>
        </aside>
    );
}
