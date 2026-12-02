"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Shield, AlertTriangle, Lock, CheckCircle2, X } from "lucide-react";
import { useState } from "react";

interface SecurityOverrideModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    actionType: "publish" | "budget";
    details: {
        amount?: string;
        platform?: string;
        campaign?: string;
    };
    lang: "es" | "en";
}

export default function SecurityOverrideModal({ isOpen, onClose, onConfirm, actionType, details, lang }: SecurityOverrideModalProps) {
    const [step, setStep] = useState(1);
    const [pin, setPin] = useState("");

    const handleConfirmStep1 = () => setStep(2);
    const handleFinalConfirm = () => {
        onConfirm();
        onClose();
        setStep(1);
        setPin("");
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
            <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/90 backdrop-blur-2xl" 
                onClick={onClose} 
            />
            
            <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-md rounded-[2.5rem] border border-white/10 overflow-hidden shadow-2xl"
                style={{ background: "rgba(10,10,14,0.98)" }}
            >
                {/* Header with glow */}
                <div className={`p-8 text-center relative overflow-hidden ${actionType === 'publish' ? 'bg-purple-500/5' : 'bg-rose-500/5'}`}>
                    <div className={`mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-6 border ${actionType === 'publish' ? 'border-purple-500/20 text-purple-400' : 'border-rose-500/20 text-rose-400'}`}>
                        <Shield className="w-8 h-8" />
                    </div>
                    
                    <h2 className="text-2xl font-black text-white tracking-tighter uppercase">
                        {lang === 'es' ? 'Sovereign Override' : 'Sovereign Override'}
                    </h2>
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.3em] mt-2">
                        {lang === 'es' ? 'Protocolo de Seguridad de Doble Capa' : 'Double-Layer Security Protocol'}
                    </p>
                    
                    <button onClick={onClose} className="absolute top-6 right-6 text-zinc-600 hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-8 space-y-6">
                    <AnimatePresence mode="wait">
                        {step === 1 ? (
                            <motion.div 
                                key="step1"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                className="space-y-6"
                            >
                                <div className="p-6 rounded-3xl bg-white/5 border border-white/5 space-y-4">
                                    <div className="flex items-center gap-3">
                                        <AlertTriangle className="text-amber-400" size={18} />
                                        <span className="text-xs font-black text-white uppercase">{lang === 'es' ? 'Confirmación de Riesgo' : 'Risk Confirmation'}</span>
                                    </div>
                                    <p className="text-sm text-zinc-400 leading-relaxed">
                                        {actionType === 'publish' 
                                            ? (lang === 'es' 
                                                ? `Estás a punto de publicar un activo real en la campaña "${details.campaign}" en ${details.platform}. Esta acción implica gasto directo de presupuesto.` 
                                                : `You are about to publish a real asset to the campaign "${details.campaign}" on ${details.platform}. This action involves direct budget spending.`)
                                            : (lang === 'es'
                                                ? `Estás autorizando un cambio de presupuesto por valor de ${details.amount}. Esta acción modificará tus limites de gasto en tiempo real.`
                                                : `You are authorizing a budget change of ${details.amount}. This action will modify your spending limits in real-time.`)
                                        }
                                    </p>
                                </div>

                                <button 
                                    onClick={handleConfirmStep1}
                                    className="w-full py-4 rounded-2xl bg-white text-black font-black text-[11px] uppercase tracking-widest hover:bg-zinc-200 transition-all flex items-center justify-center gap-2"
                                >
                                    <CheckCircle2 size={16} />
                                    {lang === 'es' ? 'Entiendo el riesgo, Continuar' : 'I understand the risk, Continue'}
                                </button>
                            </motion.div>
                        ) : (
                            <motion.div 
                                key="step2"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="space-y-6"
                            >
                                <div className="space-y-4 text-center">
                                    <div className="inline-flex p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 mb-2">
                                        <Lock size={24} />
                                    </div>
                                    <p className="text-xs font-black text-white uppercase tracking-widest">{lang === 'es' ? 'Verificación de Autoridad' : 'Authority Verification'}</p>
                                    <p className="text-[10px] text-zinc-500">{lang === 'es' ? 'Introduce el PIN de seguridad (Simulación: pulsa Confirmar)' : 'Enter security PIN (Simulation: click Confirm)'}</p>
                                </div>

                                <input 
                                    type="password" 
                                    value={pin}
                                    onChange={(e) => setPin(e.target.value)}
                                    placeholder="••••"
                                    className="w-full text-center text-4xl font-black py-4 bg-transparent outline-none tracking-[0.5em] text-white"
                                />

                                <div className="grid grid-cols-2 gap-4">
                                    <button 
                                        onClick={() => setStep(1)}
                                        className="py-4 rounded-2xl bg-white/5 border border-white/10 text-zinc-400 font-black text-[11px] uppercase tracking-widest"
                                    >
                                        {lang === 'es' ? 'Atrás' : 'Back'}
                                    </button>
                                    <button 
                                        onClick={handleFinalConfirm}
                                        className="py-4 rounded-2xl bg-emerald-500 text-black font-black text-[11px] uppercase tracking-widest hover:bg-emerald-400 transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                                    >
                                        {lang === 'es' ? 'Confirmar Acción' : 'Confirm Action'}
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div className="p-6 bg-white/[0.02] border-t border-white/5 text-center">
                    <p className="text-[8px] text-zinc-600 font-black uppercase tracking-widest">
                        {lang === 'es' ? 'Seguridad Garantizada por Sovereign Engine V10' : 'Security Guaranteed by Sovereign Engine V10'}
                    </p>
                </div>
            </motion.div>
        </div>
    );
}
