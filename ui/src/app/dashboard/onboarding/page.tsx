"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SovereignAPI } from "@/services/api";
import { ArrowRight, Hexagon } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import StartupModeSelector from "@/components/onboarding/StartupModeSelector";

export default function OnboardingPage() {
    const [step, setStep] = useState(0);
    const [mode, setMode] = useState<'brand' | 'agency' | null>(null);
    const [formData, setFormData] = useState({
        name: "",
        industry: "",
        mission: "",
        target_audience: "",
        tone: "Professional"
    });
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleModeSelect = (selectedMode: 'brand' | 'agency') => {
        setMode(selectedMode);
        setStep(1);
    };

    const handleStart = async () => {
        setLoading(true);
        try {
            const res = await SovereignAPI.initializeMission({
                ...formData,
                is_agency: mode === 'agency'
            });
            if (res.status === "success") {
                localStorage.setItem("sovereign_session", res.session_id);
                router.push("/dashboard");
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-8 overflow-y-auto">
            <AnimatePresence mode="wait">
                {step === 0 ? (
                    <motion.div key="selector" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <StartupModeSelector onSelect={handleModeSelect} />
                    </motion.div>
                ) : (
                    <motion.div key="form" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="max-w-2xl w-full space-y-12 py-12">
                        <header className="text-center space-y-4">
                            <div className="flex justify-center">
                                <Hexagon className="w-16 h-16 text-purple-600 animate-pulse" />
                            </div>
                            <h1 className="text-4xl font-bold tracking-tight">
                                {mode === 'agency' ? 'Núcleo de Agencia SEO' : 'Identidad de Marca'}
                            </h1>
                            <p className="text-zinc-500 font-light italic">
                                {mode === 'agency' ? 'Configurando motor multi-cliente V10.' : 'Configura el ADN de Negocio del NODO-MARKETING-EXPERTO.'}
                            </p>
                        </header>

                        <div className="space-y-6 glass p-10 rounded-3xl border-white/5">
                            <div className="space-y-2">
                                <label className="text-xs font-mono text-zinc-500 tracking-widest uppercase">
                                    {mode === 'agency' ? 'Nombre de la Agencia' : 'Nombre de Marca'}
                                </label>
                                <input
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-purple-500/50 outline-none transition-all font-light text-lg"
                                    placeholder={mode === 'agency' ? "e.g. Sovereign SEO Global" : "e.g. Nexus Corp"}
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-mono text-zinc-500 tracking-widest uppercase">Industria</label>
                                    <input
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:border-purple-500/50 outline-none transition-all font-light text-lg"
                                        placeholder="Tech, Fashion..."
                                        value={formData.industry}
                                        onChange={e => setFormData({ ...formData, industry: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-mono text-zinc-500 tracking-widest uppercase">Tono Sugerido</label>
                                    <select
                                        className="w-full bg-white/10 border border-white/10 rounded-xl px-4 py-3 outline-none"
                                        value={formData.tone}
                                        onChange={e => setFormData({ ...formData, tone: e.target.value })}
                                    >
                                        <option>Professional</option>
                                        <option>Aggressive</option>
                                        <option>Elegant</option>
                                        <option>Futuristic</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-mono text-zinc-500 tracking-widest uppercase">Misión / Modelo de Negocio</label>
                                <textarea
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 h-24 focus:border-purple-500/50 outline-none transition-all font-light text-lg"
                                    placeholder="Describe your strategy..."
                                    value={formData.mission}
                                    onChange={e => setFormData({ ...formData, mission: e.target.value })}
                                />
                            </div>

                            <button
                                disabled={loading}
                                onClick={handleStart}
                                className="w-full py-4 bg-purple-600 hover:bg-purple-500 flex items-center justify-center gap-2 rounded-2xl font-bold transition-all disabled:opacity-50"
                            >
                                {loading ? "Codificando ADN de Negocio..." : "Finalizar Identidad"}
                                <ArrowRight className="w-5 h-5" />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
