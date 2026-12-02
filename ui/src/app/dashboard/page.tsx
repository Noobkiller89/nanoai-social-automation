"use client";

import { useWorkspace } from "@/context/WorkspaceContext";
import OnboardingFlow from "@/components/onboarding/OnboardingFlow";
import DashboardLayout from "@/components/dashboard/DashboardLayout";

export default function DashboardPage() {
    const { onboarded, setOnboarded } = useWorkspace();

    if (onboarded === null) {
        return (
            <div className="min-h-screen bg-[#050507] flex flex-col items-center justify-center gap-4 text-white">
                <div className="w-16 h-1 bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500 animate-pulse" style={{ width: "60%" }} />
                </div>
                <p className="text-[10px] uppercase font-bold tracking-widest text-zinc-500">Cargando Tablero...</p>
            </div>
        );
    }

    if (!onboarded) {
        return <OnboardingFlow onComplete={() => setOnboarded(true)} />;
    }

    return <DashboardLayout />;
}
