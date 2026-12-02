/**
 * useAIAlerts — shared hook used by ExecutiveSummary AND PerformanceView.
 * Tries /api/alerts from the kernel first (real sync data).
 * Falls back to client-side generation from workspace campaigns if kernel is empty/unavailable.
 */
"use client";
import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { useWorkspace } from "@/context/WorkspaceContext";

export interface AIAlert {
    id: string;
    severity: "critical" | "warning" | "success";
    icon: string;
    color: string;
    title: string;
    text: string;
    time: string;
    tab: string;
    platform: string;
    campaignId: string;
    campaignName?: string;
    adSetId?: string;
    suggestion?: string;
}

function generateLocalAlerts(campaigns: any[], kpi: any): AIAlert[] {
    const alerts: AIAlert[] = [];
    const targetRoas = kpi?.targetRoas || 4;
    const targetCpa  = kpi?.targetCpa  || 50;
    const targetCtr  = kpi?.minCtr     || 1.5;
    const sensitivity = kpi?.alertSensitivity || "high";
    const factor = sensitivity === "high" ? 0.95 : sensitivity === "medium" ? 0.8 : 0.6;

    for (const c of campaigns) {
        const roas  = c.roas  || 0;
        const cpa   = c.cpa   || 0;
        const ctr   = c.ctr   || 0;
        const spend = c.spend || 0;
        if (spend < 10) continue;

        const obj = (c.objective || "SALES").toUpperCase().replace(/_/g, " ");

        // ROAS check
        if (roas < targetRoas * factor) {
            const sev: "critical" | "warning" = roas < targetRoas * 0.5 ? "critical" : "warning";
            let suggestion = roas < targetRoas * 0.5
                ? "Considera pausar y revisar segmentación."
                : roas < targetRoas * 0.75
                    ? "Aumenta bid cap 15-20% y excluye audiencias con CPA elevado."
                    : "Prueba Lookalike 2% o aumenta presupuesto 10% para escalar.";
            alerts.push({
                id: `roas_${c.id}`, severity: sev,
                icon: sev === "critical" ? "AlertCircle" : "TrendingDown",
                color: sev === "critical" ? "text-rose-400" : "text-amber-400",
                title: `ROAS bajo target · ${c.name.slice(0, 28)}`,
                text: `ROAS ${roas.toFixed(2)}x vs objetivo ${targetRoas}x en campaña ${obj}. ${suggestion}`,
                time: "Ahora", tab: "kpi",
                platform: (c.platform || "meta").toLowerCase(),
                campaignId: c.id, campaignName: c.name, suggestion,
            });
        }

        // CPA check
        if (cpa > targetCpa / factor) {
            const sev: "critical" | "warning" = cpa > targetCpa * 1.5 ? "critical" : "warning";
            const suggestion = "Activa Retargeting 30d — reduce CPA 25-40% con audiencia caliente.";
            alerts.push({
                id: `cpa_${c.id}`, severity: sev,
                icon: sev === "critical" ? "AlertCircle" : "TrendingUp",
                color: sev === "critical" ? "text-rose-400" : "text-amber-400",
                title: `CPA elevado · ${c.name.slice(0, 28)}`,
                text: `CPA $${cpa.toFixed(0)} supera el límite $${targetCpa}. ${suggestion}`,
                time: "Ahora", tab: "kpi",
                platform: (c.platform || "meta").toLowerCase(),
                campaignId: c.id, campaignName: c.name, suggestion,
            });
        }

        // CTR check
        if (ctr < targetCtr * 0.6) {
            const suggestion = "Nuevos creativos con hook en los 3 primeros segundos — Reels tienen CTR 40-60% mayor.";
            alerts.push({
                id: `ctr_${c.id}`, severity: "warning",
                icon: "MousePointer2",
                color: "text-sky-400",
                title: `CTR bajo · ${c.name.slice(0, 28)}`,
                text: `CTR ${ctr.toFixed(2)}% vs mínimo ${targetCtr}%. ${suggestion}`,
                time: "Ahora", tab: "kpi",
                platform: (c.platform || "meta").toLowerCase(),
                campaignId: c.id, campaignName: c.name, suggestion,
            });
        }

        // All green
        if (roas >= targetRoas && cpa > 0 && cpa <= targetCpa) {
            const suggestion = "Siguiente: A/B test de audiencia o +15% presupuesto para detectar techo de escala.";
            alerts.push({
                id: `ok_${c.id}`, severity: "success",
                icon: "CheckCircle2", color: "text-emerald-400",
                title: `Rendimiento óptimo · ${c.name.slice(0, 28)}`,
                text: `ROAS ${roas.toFixed(1)}x y CPA $${cpa.toFixed(0)} dentro de parámetros. ${suggestion}`,
                time: "Ahora", tab: "kpi",
                platform: (c.platform || "meta").toLowerCase(),
                campaignId: c.id, campaignName: c.name, suggestion,
            });
        }
    }

    // Sort: critical → warning → success
    return alerts.sort((a, b) => {
        const o: Record<string, number> = { critical: 0, warning: 1, success: 2 };
        return o[a.severity] - o[b.severity];
    });
}

export function useAIAlerts() {
    const { activeClient } = useWorkspace();
    const [kernelAlerts, setKernelAlerts] = useState<AIAlert[] | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!activeClient?.id) return;
        let isMounted = true;
        const controller = new AbortController();
        setLoading(true);
        const KERNEL = "";
        axios.get<AIAlert[]>(`${KERNEL}/api/alerts?client_id=${activeClient.id}`, { signal: controller.signal })
            .then(res => {
                if (!isMounted) return;
                const data = Array.isArray(res.data) ? res.data : [];
                setKernelAlerts(data.map(a => ({ ...a, tab: a.tab === "campaigns" ? "kpi" : a.tab })));
            })
            .catch(err => {
                if (!isMounted || axios.isCancel(err)) return;
                setKernelAlerts([]);
            })
            .finally(() => { if (isMounted) setLoading(false); });
        return () => { isMounted = false; controller.abort(); };
    }, [activeClient?.id]);

    const clientAlerts = useMemo(
        () => generateLocalAlerts(activeClient?.campaigns || [], activeClient?.kpiConfig),
        [activeClient?.campaigns, activeClient?.kpiConfig]
    );

    // Use kernel alerts if available, else generated
    const alerts = kernelAlerts !== null && kernelAlerts.length > 0 ? kernelAlerts : clientAlerts;

    return { alerts, loading };
}
