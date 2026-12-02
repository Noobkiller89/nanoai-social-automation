"use client";

import React, { useState, useRef, useEffect } from "react";
import { useLang } from "@/context/LanguageContext";
import { motion, AnimatePresence } from "framer-motion";
import {
    Play, Pause, Plus, Image as ImageIcon, Video, Type, Volume2,
    Settings, Download, Trash2, Clock, UploadCloud, MonitorPlay, Save
} from "lucide-react";

interface Slide {
    id: string;
    mediaFile?: File;
    mediaUrl?: string;     // local blob
    assetId?: string;      // server side id
    text: string;
    voice: string;
    duration: number;
}

const VOICES = [
    { id: "es-MX-JorgeNeural", label: "Jorge (ES-MX)" },
    { id: "es-MX-DaliaNeural", label: "Dalia (ES-MX)" },
    { id: "en-US-ChristopherNeural", label: "Christopher (EN-US)" },
    { id: "en-US-AriaNeural", label: "Aria (EN-US)" },
];

export default function VideoStudio() {
    const { t, lang } = useLang();
    const [slides, setSlides] = useState<Slide[]>([
        { id: "1", text: "¡Hola! Bienvenidos a NanoAI Video Studio.", voice: "es-MX-JorgeNeural", duration: 0 }
    ]);
    const [activeSlideIndex, setActiveSlideIndex] = useState(0);
    const [isUploading, setIsUploading] = useState(false);
    const [isRendering, setIsRendering] = useState(false);
    const [taskStatus, setTaskStatus] = useState<"processing" | "done" | "error" | null>(null);
    const [resultVideo, setResultVideo] = useState<string | null>(null);

    const activeSlide = slides[activeSlideIndex];

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, slideIndex: number) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Preview immediately
        const mediaUrl = URL.createObjectURL(file);
        const newSlides = [...slides];
        newSlides[slideIndex] = { ...newSlides[slideIndex], mediaFile: file, mediaUrl };
        setSlides(newSlides);

        // Upload to server
        setIsUploading(true);
        try {
            const formData = new FormData();
            formData.append("file", file);
            const res = await fetch("/api/video/upload-media", {
                method: "POST",
                body: formData
            });
            const data = await res.json();
            if (data.status === "success") {
                const s = [...slides];
                s[slideIndex].assetId = data.url; // Contains the URL path
                setSlides(s);
            }
        } catch (error) {
            console.error("Upload failed", error);
        }
        setIsUploading(false);
    };

    const handleAddSlide = () => {
        setSlides([...slides, {
            id: Date.now().toString(),
            text: "",
            voice: "es-MX-JorgeNeural",
            duration: 0
        }]);
        setActiveSlideIndex(slides.length);
    };

    const handleRemoveSlide = (idx: number) => {
        if (slides.length === 1) return;
        setSlides(slides.filter((_, i) => i !== idx));
        if (activeSlideIndex >= idx && activeSlideIndex > 0) setActiveSlideIndex(activeSlideIndex - 1);
    };

    const handleUpdateSlide = (idx: number, updates: Partial<Slide>) => {
        const newSlides = [...slides];
        newSlides[idx] = { ...newSlides[idx], ...updates };
        setSlides(newSlides);
    };

    const handleRender = async () => {
        // Validate
        for (const s of slides) {
            if (!s.assetId) {
                alert("Please map all slides with media (wait for upload) before rendering.");
                return;
            }
        }

        setIsRendering(true);
        setTaskStatus("processing");
        setResultVideo(null);

        try {
            const payload = {
                slides: slides.map((s) => ({
                    media_url: s.assetId,
                    text: s.text,
                    voice: s.voice,
                    duration: s.duration > 0 ? s.duration : null
                })),
                aspect_ratio: "9:16",
                subtitles: true
            };

            const res = await fetch("/api/video/render", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = await res.json();

            if (data.task_id) {
                pollStatus(data.task_id);
            } else {
                setTaskStatus("error");
                setIsRendering(false);
            }

        } catch (err) {
            console.error(err);
            setTaskStatus("error");
            setIsRendering(false);
        }
    };

    const pollStatus = async (taskId: string) => {
        const interval = setInterval(async () => {
            try {
                const res = await fetch(`/api/video/status/${taskId}`);
                const data = await res.json();
                if (data.status === "done") {
                    setResultVideo(`${data.video_url}`);
                    setTaskStatus("done");
                    setIsRendering(false);
                    clearInterval(interval);
                } else if (data.status === "error") {
                    setTaskStatus("error");
                    setIsRendering(false);
                    clearInterval(interval);
                }
            } catch (err) {
                console.error(err);
            }
        }, 5000);
    };


    return (
        <div className="h-full flex flex-col pt-6 pb-2 px-6">
            {/* INVISIBLE SCROLL CONTAINER TO PREVENT FULL PAGE SCROLLING */}
            <header className="flex items-center justify-between mb-6 flex-shrink-0">
                <div>
                    <h1 className="text-3xl font-black text-white glow-text">Video Studio 🎬</h1>
                    <p className="text-sm text-zinc-400 mt-1">Crea videos con subtítulos y audio IA al instante</p>
                </div>
                <div className="flex items-center gap-3">
                    <button className="h-10 px-4 rounded-xl flex items-center gap-2 text-sm font-bold border border-white/10 hover:bg-white/5 transition-all text-white glass">
                        <Save className="w-4 h-4 text-zinc-400" />
                        Guardar Borrador
                    </button>
                    <button onClick={handleRender} disabled={isRendering} className="h-10 px-6 rounded-xl flex items-center gap-2 text-sm font-bold transition-all text-white glow-primary overflow-hidden relative group"
                        style={{ background: "linear-gradient(135deg, #8b5cf6, #c084fc)" }}>
                        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform" />
                        {isRendering ? (
                            <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        ) : (
                            <MonitorPlay className="w-4 h-4" />
                        )}
                        <span className="relative z-10">{isRendering ? "Procesando..." : "Exportar Video"}</span>
                    </button>
                </div>
            </header>

            <div className="flex-grow flex gap-6 overflow-hidden min-h-0">
                {/* LEFT: TIMELINE & CURRENT SLIDE */}
                <div className="flex-grow flex flex-col gap-6 min-w-0">

                    {/* Preview Canvas Zone */}
                    <div className="flex-grow glass-card rounded-2xl flex items-center justify-center p-6 border border-white/5 relative overflow-hidden group">
                        {/* Background subtle elements */}
                        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.02]" />

                        {resultVideo ? (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-4 z-10">
                                <video src={resultVideo} controls autoPlay className="max-h-full max-w-full rounded-xl shadow-2xl glass" />
                                <a href={resultVideo} download className="px-4 py-2 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold text-sm flex items-center gap-2 border border-emerald-500/30 hover:bg-emerald-500/30 transition-all">
                                    <Download className="w-4 h-4" />
                                    Descargar MP4
                                </a>
                            </div>
                        ) : (
                            <div className="relative w-full h-full flex items-center justify-center z-10">
                                <div className="aspect-[9/16] h-full max-h-full bg-black/40 rounded-xl overflow-hidden border border-white/10 shadow-2xl flex flex-col relative group-hover:border-purple-500/30 transition-colors">
                                    {activeSlide.mediaUrl ? (
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            {activeSlide.mediaFile?.type.startsWith('video/') ? (
                                                <video src={activeSlide.mediaUrl} className="w-full h-full object-cover" loop muted autoPlay playsInline />
                                            ) : (
                                                <img src={activeSlide.mediaUrl} className="w-full h-full object-cover" />
                                            )}
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                                        </div>
                                    ) : (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-zinc-600">
                                            <ImageIcon className="w-12 h-12 opacity-50" />
                                            <p className="text-xs font-bold font-mono">1080x1920</p>
                                        </div>
                                    )}

                                    {/* Subtitle mockup overlay */}
                                    {activeSlide.text && (
                                        <div className="absolute bottom-16 left-0 right-0 px-6 z-20">
                                            <div className="bg-black/40 backdrop-blur-sm p-3 rounded-xl border border-white/10 shadow-xl">
                                                <p className="text-white font-black text-center text-sm md:text-base leading-snug drop-shadow-md">
                                                    {activeSlide.text}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Upload overlay */}
                                    <label className="absolute inset-0 cursor-pointer hidden group-hover:flex items-center justify-center bg-black/40 backdrop-blur-[2px] z-30 transition-all">
                                        <input type="file" accept="image/*,video/*" className="hidden" onChange={(e) => handleFileUpload(e, activeSlideIndex)} />
                                        <div className="w-12 h-12 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center border border-purple-500/30 backdrop-blur-md">
                                            {isUploading ? <div className="w-5 h-5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" /> : <UploadCloud className="w-5 h-5" />}
                                        </div>
                                    </label>
                                </div>
                            </div>
                        )}

                    </div>

                    {/* Timeline */}
                    <div className="h-40 glass-card rounded-2xl p-4 flex flex-col flex-shrink-0">
                        <div className="flex items-center justify-between mb-3 px-1">
                            <h3 className="text-xs font-black text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                                <Clock className="w-3.5 h-3.5" />
                                Secuencia ({slides.length} slides)
                            </h3>
                        </div>
                        <div className="flex-grow flex gap-3 overflow-x-auto custom-scrollbar pb-2 items-center px-1">
                            {slides.map((s, idx) => (
                                <button key={s.id} onClick={() => setActiveSlideIndex(idx)}
                                    className={`relative h-full aspect-video rounded-xl flex-shrink-0 overflow-hidden border-2 transition-all ${activeSlideIndex === idx ? "border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.4)]" : "border-white/5 hover:border-white/20"}`}>
                                    {s.mediaUrl ? (
                                        <img src={s.mediaUrl} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full bg-white/5 flex items-center justify-center">
                                            <p className="text-lg font-black text-zinc-700">{idx + 1}</p>
                                        </div>
                                    )}

                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-2 text-left">
                                        <p className="text-[10px] font-bold text-white truncate w-full">{s.text || "Sin texto"}</p>
                                        <p className="text-[8px] text-zinc-400 font-mono mt-0.5">{s.duration ? `${s.duration}s` : "Auto"}</p>
                                    </div>

                                    {activeSlideIndex === idx && (
                                        <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_5px_#a855f7]" />
                                    )}
                                </button>
                            ))}

                            <button onClick={handleAddSlide} className="h-full aspect-video rounded-xl flex-shrink-0 border-2 border-dashed border-white/10 hover:border-purple-500/50 hover:bg-purple-500/5 transition-all flex flex-col items-center justify-center gap-2 group">
                                <Plus className="w-6 h-6 text-zinc-500 group-hover:text-purple-400 transition-colors" />
                                <span className="text-[10px] uppercase font-black tracking-widest text-zinc-600 group-hover:text-purple-400 transition-colors">Añadir</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* RIGHT: SLIDE SETTINGS */}
                <div className="w-80 flex-shrink-0 glass-card rounded-2xl p-5 flex flex-col overflow-y-auto custom-scrollbar max-h-full">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-sm font-black text-white flex items-center gap-2">
                            <Settings className="w-4 h-4 text-purple-400" />
                            Propiedades Slide {activeSlideIndex + 1}
                        </h2>
                        <button onClick={() => handleRemoveSlide(activeSlideIndex)} className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="space-y-6">
                        {/* AI Voice Generator Text */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                                <Type className="w-3.5 h-3.5 text-purple-400" />
                                Guión / Subtítulos
                            </label>
                            <textarea
                                value={activeSlide.text}
                                onChange={(e) => handleUpdateSlide(activeSlideIndex, { text: e.target.value })}
                                className="w-full h-32 bg-black/40 border border-white/10 rounded-xl p-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all resize-none"
                                placeholder="Escribe el texto que la IA narrará aquí. Esto también aparecerá como subtítulos estilo TikTok."
                            />
                        </div>

                        {/* Voice selector */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                                <Volume2 className="w-3.5 h-3.5 text-blue-400" />
                                Voz IA
                            </label>
                            <div className="bg-black/40 border border-white/10 rounded-xl p-1">
                                {VOICES.map(v => (
                                    <button
                                        key={v.id}
                                        onClick={() => handleUpdateSlide(activeSlideIndex, { voice: v.id })}
                                        className={`w-full py-2 px-3 text-left text-xs font-semibold rounded-lg transition-all flex items-center justify-between ${activeSlide.voice === v.id ? "bg-white/10 text-white" : "text-zinc-500 hover:text-zinc-300 hover:bg-white/5"}`}
                                    >
                                        {v.label}
                                        {activeSlide.voice === v.id && <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_5px_#60a5fa]" />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Duration Override */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                                Duración (Segundos)
                            </label>
                            <div className="flex items-center gap-3">
                                <input
                                    type="number"
                                    value={activeSlide.duration || ""}
                                    onChange={(e) => handleUpdateSlide(activeSlideIndex, { duration: parseFloat(e.target.value) || 0 })}
                                    placeholder="Auto (se adapta al texto)"
                                    className="flex-grow bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500/50 transition-all"
                                />
                            </div>
                            <p className="text-[9px] text-zinc-500 mt-1">Si dejas 0 o Auto, el video durará exactamente lo que tarde la TTS en leer el texto.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Ambient glows inside component bounds */}
            <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-purple-500/5 rounded-full blur-[150px] pointer-events-none" />
            <div className="absolute top-1/2 left-0 w-[300px] h-[300px] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none" />
        </div>
    );
}

