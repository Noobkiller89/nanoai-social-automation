/**
 * kernelPayload.ts
 *
 * Builds a standard ClientContext payload from the active client profile.
 * This is sent with EVERY kernel API call so the motor always has full
 * context — whether the source is real API data or injected demo data.
 * The motor itself never needs to know which mode it's running in.
 */

import type { ClientProfile } from "@/context/WorkspaceContext";

export type PlatformService = "meta" | "google" | "tiktok" | "linkedin" | "twitter" | "youtube" | "whatsapp";

export interface ClientContext {
    client_id: string;
    client_name: string;
    client_industry: string;
    client_website: string;
    monthly_budget: number;
    platforms: string[];

    // KPI targets
    target_roas: number;
    target_cpa: number;
    max_daily_spend: number;
    min_ctr: number;

    // Current performance
    current_roas: number;
    current_cpa: number;
    current_ctr: number;
    daily_spend: number;
    revenue: number;
    impressions: number;
    conversions: number;

    // Connected platforms (name only — tokens never leave the backend)
    connected_platforms: string[];

    // Top performing assets summary
    top_assets: {
        name: string;
        platform: string;
        format: string;
        roas: number;
        ctr: number;
        status: string;
    }[];

    // Active campaign summary
    active_campaigns: {
        id: string;
        name: string;
        platform: string;
        objective: string;
        roas: number;
        cpa: number;
        ctr: number;
        spend: number;
        budget: number;
        status: string;
    }[];

    // Data mode — the motor uses same pipeline, but may log/tag this
    data_mode: "real" | "demo";
}

/**
 * Build a ClientContext from a ClientProfile.
 * Pass hasRealConnections=true if at least one apiConnection is live
 * (i.e. has a token from a real OAuth flow, not just demo data).
 */
export function buildClientPayload(
    client: ClientProfile,
    hasRealConnections?: boolean
): ClientContext {
    const connectedPlatforms = client.apiConnections
        .filter((a) => a.connected)
        .map((a) => a.service);

    const isReal =
        hasRealConnections ?? false;  // tokens live on workspace.platformTokens, not ApiConnection


    return {
        client_id: String(client.id),
        client_name: client.name,
        client_industry: client.industry,
        client_website: client.website,
        monthly_budget: client.monthlyBudget,
        platforms: client.platforms,

        target_roas: client.kpiConfig.targetRoas,
        target_cpa: client.kpiConfig.targetCpa,
        max_daily_spend: client.kpiConfig.maxDailySpend,
        min_ctr: client.kpiConfig.minCtr,

        current_roas: client.metrics.roas,
        current_cpa: client.metrics.cpa,
        current_ctr: client.metrics.ctr,
        daily_spend: client.metrics.dailySpend,
        revenue: client.metrics.revenue,
        impressions: client.metrics.impressions,
        conversions: client.metrics.conversions,

        connected_platforms: connectedPlatforms,

        top_assets: client.topAssets.slice(0, 5).map((a) => ({
            name: a.label,
            platform: a.platform,
            format: a.format,
            roas: a.roas,
            ctr: a.ctr,
            status: a.status,
        })),

        active_campaigns: client.campaigns
            .filter((c) => c.status === "active")
            .slice(0, 3)
            .map((c) => ({
                id: c.id,
                name: c.name,
                platform: c.platform,
                objective: c.objective,
                roas: c.roas,
                cpa: c.cpa,
                ctr: c.ctr,
                spend: c.spend,
                budget: c.budget,
                status: c.status,
            })),

        data_mode: isReal ? "real" : "demo",
    };
}
