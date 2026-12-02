"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, Cpu, Sparkles, ChevronRight, ShieldCheck, AlertCircle } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";

export default function LoginView() {
    const { login } = useWorkspace();
    const [password, setPassword] = useState("");
    const [error, setError] = useState(false);
    const [isBooting, setIsBooting] = useState(false);
    const [bootLogs, setBootLogs] = useState<string[]>([]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(false);

        if (login(password)) {
            setIsBooting(true);
            await startBootSequence();
        } else {
            setError(true);
            setPassword("");
        }
    };

    const startBootSequence = async () => {
        const logs = [
            "Initializing Sovereign Kernel v10.4...",
            "Loading DNA Ledger protocols...",
            "Establishing OAuth handshake with Meta Graph...",
            "Validating Google Ads MCC tokens...",
            "Injecting AdSet context into Vision models...",
            "Sovereign OS Ready. Access Granted."
        ];

        for (const log of logs) {
            setBootLogs(prev => [...prev.slice(-3), log]);
            await new Promise(r => setTimeout(r, 600));
        }
        
        // Final transition handled by the parent (page.tsx) as state changes
    };

    return (
        <div className="fixed inset-0 bg-[#060608] flex items-center justify-center font-sans overflow-hidden">
            {/* Ambient background */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/10 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-violet-600/10 rounded-full blur-[120px]" />
            </div>

            <AnimatePresence mode="wait">
                {!isBooting ? (
                    <motion.div
                        key="login-box"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="w-full max-w-md p-8 rounded-3xl z-10 relative"
                    >
                        <div className="text-center mb-8">
                            <div className="inline-flex p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 mb-4">
                                <Cpu className="w-8 h-8 text-indigo-400" />
                            </div>
                            <h1 className="text-white text-3xl font-black tracking-tighter mb-2">NanoAI</h1>
                            <p className="text-zinc-500 text-sm font-medium">Sovereign OS V10 • Digital Intelligence</p>
                        </div>

                        <form onSubmit={handleLogin} className="space-y-4">
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                    <Lock className={`w-4 h-4 transition-colors ${error ? 'text-red-400' : 'text-zinc-500 group-focus-within:text-indigo-400'}`} />
                                </div>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter Access Key"
                                    className={`w-full bg-zinc-900/50 border ${error ? 'border-red-500/50' : 'border-white/5 focus:border-indigo-500/30'} rounded-2xl py-4 pl-12 pr-4 text-white placeholder-zinc-600 focus:outline-none focus:ring-4 focus:ring-indigo-500/5 transition-all text-sm font-medium`}
                                    autoFocus
                                />
                                {error && (
                                    <motion.div 
                                        initial={{ opacity: 0, x: -5 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="absolute right-4 inset-y-0 flex items-center"
                                    >
                                        <AlertCircle className="w-4 h-4 text-red-500" />
                                    </motion.div>
                                )}
                            </div>

                            <motion.button
                                whileHover={{ scale: 1.01 }}
                                whileTap={{ scale: 0.98 }}
                                className="w-full bg-white text-black font-black py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-zinc-200 transition-colors"
                            >
                                START SYSTEM
                                <ChevronRight className="w-4 h-4" />
                            </motion.button>
                        </form>

                        <div className="mt-8 flex items-center justify-center gap-4 text-[10px] uppercase tracking-widest font-black text-zinc-700">
                            <span className="flex items-center gap-1.5"><ShieldCheck className="w-3 h-3" /> Secure Node</span>
                            <span className="w-1 h-1 rounded-full bg-zinc-800" />
                            <span className="flex items-center gap-1.5"><Sparkles className="w-3 h-3" /> V10 Engine</span>
                        </div>
                    </motion.div>
                ) : (
                    <motion.div
                        key="boot-sequence"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="w-full max-w-lg p-12 text-center"
                    >
                        <div className="flex flex-col items-center gap-6">
                            <div className="relative">
                                <motion.div 
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                                    className="w-24 h-24 rounded-full border-t-2 border-r-2 border-indigo-500/40"
                                />
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
                                </div>
                            </div>
                            
                            <div className="w-full space-y-2 text-left bg-black/40 border border-white/5 p-6 rounded-2xl font-mono text-[10px]">
                                {bootLogs.map((log, i) => (
                                    <motion.div 
                                        key={i}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="flex items-center gap-2"
                                    >
                                        <span className="text-indigo-500 opacity-50">{">"}</span>
                                        <span className={i === bootLogs.length - 1 ? "text-indigo-400 font-bold" : "text-zinc-500"}>
                                            {log}
                                        </span>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
