"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, Users, ArrowRight, Building2, Briefcase } from "lucide-react";

export default function StartupModeSelector({ onSelect }: { onSelect: (mode: 'brand' | 'agency') => void }) {
    const [selected, setSelected] = useState<'brand' | 'agency' | null>(null);

    return (
        <div className="flex flex-col items-center justify-center space-y-12">
            <div className="text-center space-y-4">
                <h2 className="text-4xl font-bold tracking-tight">Estructura de Trabajo</h2>
                <p className="text-zinc-500">¿Cómo planeas operar tu NanoAI V10?</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl px-4">
                {/* Solo Brand */}
                <motion.div
                    whileHover={{ scale: 1.02 }}
                    onClick={() => setSelected('brand')}
                    className={`p-8 rounded-[2rem] border-2 cursor-pointer transition-all ${selected === 'brand' ? 'bg-purple-600/10 border-purple-500 glow-primary' : 'bg-white/5 border-white/5 hover:border-white/10'
                        }`}
                >
                    <div className="flex flex-col items-center space-y-6">
                        <div className={`p-6 rounded-2xl ${selected === 'brand' ? 'bg-purple-500 text-white' : 'bg-zinc-800 text-zinc-400'}`}>
                            <User className="w-12 h-12" />
                        </div>
                        <div className="text-center">
                            <h3 className="text-2xl font-bold">Marca Propia</h3>
                            <p className="text-zinc-500 mt-2 text-sm">Gestiona un solo negocio con enfoque total en crecimiento vertical.</p>
                        </div>
                    </div>
                </motion.div>

                {/* Agency / SEO Agent */}
                <motion.div
                    whileHover={{ scale: 1.02 }}
                    onClick={() => setSelected('agency')}
                    className={`p-8 rounded-[2rem] border-2 cursor-pointer transition-all ${selected === 'agency' ? 'bg-blue-600/10 border-blue-500 glow-primary' : 'bg-white/5 border-white/5 hover:border-white/10'
                        }`}
                >
                    <div className="flex flex-col items-center space-y-6">
                        <div className={`p-6 rounded-2xl ${selected === 'agency' ? 'bg-blue-500 text-white' : 'bg-zinc-800 text-zinc-400'}`}>
                            <Users className="w-12 h-12" />
                        </div>
                        <div className="text-center">
                            <h3 className="text-2xl font-bold">Agencia / SEO</h3>
                            <p className="text-zinc-500 mt-2 text-sm">Escala múltiples empresas. El motor se divide para gestionar clientes independientes.</p>
                        </div>
                    </div>
                </motion.div>
            </div>

            <AnimatePresence>
                {selected && (
                    <motion.button
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        onClick={() => onSelect(selected)}
                        className={`px-12 py-4 rounded-xl font-bold flex items-center gap-3 transition-all ${selected === 'brand' ? 'bg-purple-600 hover:bg-purple-500' : 'bg-blue-600 hover:bg-blue-500'
                            }`}
                    >
                        Siguiente Paso
                        <ArrowRight className="w-5 h-5" />
                    </motion.button>
                )}
            </AnimatePresence>
        </div>
    );
}
