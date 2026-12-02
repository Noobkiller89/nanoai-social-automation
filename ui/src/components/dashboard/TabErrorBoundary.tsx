"use client";
import React from "react";
import { RefreshCw, AlertTriangle } from "lucide-react";

interface State { error: Error | null }
interface Props { children: React.ReactNode; label?: string }

export default class TabErrorBoundary extends React.Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { error: null };
    }
    static getDerivedStateFromError(error: Error) { return { error }; }
    componentDidCatch(error: Error, info: React.ErrorInfo) {
        console.error(`[TabErrorBoundary:${this.props.label}]`, error, info);
    }
    render() {
        if (this.state.error) {
            return (
                <div className="flex flex-col items-center justify-center h-full min-h-[30vh] gap-4 p-8">
                    <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                        <AlertTriangle size={20} className="text-rose-400" />
                    </div>
                    <div className="text-center space-y-1">
                        <p className="text-[10px] font-black uppercase tracking-widest text-rose-400">
                            Error en {this.props.label || "este módulo"}
                        </p>
                        <p className="text-[8px] text-zinc-600 max-w-xs break-words font-mono">
                            {this.state.error.message}
                        </p>
                    </div>
                    <button
                        onClick={() => this.setState({ error: null })}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-zinc-400 text-[8px] font-black uppercase tracking-widest hover:bg-white/10 transition-all">
                        <RefreshCw size={10} /> Reintentar
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}
