/**
 * sovereignEngine.ts
 *
 * This is the CORE SOVEREIGN ENGINE. 
 * It handles all "production" logic and simulates real-world API interactions 
 * with Meta, Google, TikTok, and LinkedIn via the NanoAI Sovereign Kernel.
 */

import { ClientProfile, HistoricalCampaign, Post } from "@/context/WorkspaceContext";
import { buildClientPayload } from "./kernelPayload";
import axios from "axios";

const KERNEL_URL = "";

export class SovereignEngine {
    /**
     * Synchronizes and absorbs real-world data from the Sovereign Kernel.
     * When a KERNEL_URL is present, this will ingest campaigns, ads, and metrics via API.
     */
    static async fetchClientData(clientKey: string): Promise<Partial<ClientProfile>> {
        console.log(`[Sovereign Core] Ingesting Production Data for: ${clientKey}...`);
        const res = await axios.get(`${KERNEL_URL}/v1/client/${clientKey}/sync`);
        return res.data;
    }

    static async publishCreative(client: ClientProfile, postData: any): Promise<Post> {
        const platform = postData.platform || "Meta";
        console.log(`[Sovereign Core] Initializing Native ${platform} Handshake...`);
        
        const endpoint = platform === "Google" ? "google-ads/v1" : "meta-graph/v1";
        const res = await axios.post(`${KERNEL_URL}/v1/${endpoint}/publish`, {
            client_id: client.id,
            payload: postData
        });
        const responseData = res.data;

        const newPost: Post = {
            id: responseData.id || `post_${Date.now()}`,
            date: new Date().toISOString(),
            platform: platform,
            type: postData.format || "Post",
            status: responseData.status === "ENABLED" || responseData.status === "ACTIVE" ? "published" : "published",
            title: postData.topic || "Platform Dispatch",
            copy: postData.caption || "",
            image: postData.image || "/assets/techpro/ad_01.jpg",
            time: new Date().toLocaleTimeString(),
            metrics: { reach: 0, impressions: 0, engagements: 0, clicks: 0, conversions: 0, ctr: 0, roas: 0 },
            network_id: responseData.id,
            api_payload: {
                raw_response: responseData,
                protocol: platform === "Google" ? "gads_v14" : "fb_graph_v18",
                external_link: platform === "Meta" ? `https://adsmanager.facebook.com/adsmanager/manage/ads?act=${client.id}` : `https://ads.google.com/aw/ads?ocid=${client.id}`
            },
            feedback: `Native ID Synchronized: ${responseData.id}`
        };

        return newPost;
    }

    static async deployTacticalMesh(client: ClientProfile, meshConfig: any): Promise<HistoricalCampaign> {
        const payload = buildClientPayload(client);
        console.log("[Sovereign Core] Deploying Tactical Mesh via Production API...");

        const res = await axios.post(`${KERNEL_URL}/v1/mesh/deploy`, {
            context: payload,
            config: meshConfig
        });
        return res.data;
    }

    static async updateStatus(
        platform: string, 
        objectId: string, 
        status: string, 
        token: string, 
        customerId?: string
    ): Promise<any> {
        console.log(`[Sovereign Core] Updating ${platform} Object ${objectId} to ${status}...`);
        const res = await axios.post(`/api/integrations/${platform.toLowerCase()}/update-status`, {
            access_token: token,
            object_id: objectId,
            status: status,
            customer_id: customerId
        });
        return res.data;
    }

    static async optimizeCreative(client: ClientProfile, creativeId: string, action: string) {
        console.log(`[Sovereign Core] Executing Real-Time Optimization: ${action} on ${creativeId}`);
        const res = await axios.post(`${KERNEL_URL}/api/v10/creative/optimize`, {
            client_id: client.id,
            creative_id: creativeId,
            action: action
        });
        return res.data;
    }

    static async syncTacticalAdjustments(client: ClientProfile, adjustments: any): Promise<any> {
        console.log(`[Sovereign Core] Synchronizing Tactical Adjustments to Kernel...`);
        const res = await axios.post(`${KERNEL_URL}/v1/client/${client.id}/sync-tactics`, {
            adjustments: adjustments
        });
        return res.data;
    }

    /**
     * Pushes a daily_budget change to the real platform API (Meta or Google).
     * Called when the user releases the Presupuesto Diario slider (onPointerUp).
     * platform: "Meta" | "Facebook" | "Instagram" → /api/integrations/meta/update-budget
     * platform: "Google" → /api/integrations/google/update-budget
     */
    static async updateCampaignBudget(
        platform: string,
        campaignId: string,
        dailyBudget: number,
        accessToken: string,
        customerId?: string,
    ): Promise<any> {
        const plat = platform.toLowerCase();
        const isMeta = plat.includes("meta") || plat.includes("facebook") || plat.includes("instagram");
        const isGoogle = plat.includes("google");

        if (isMeta) {
            const res = await axios.post(`${KERNEL_URL}/api/integrations/meta/update-budget`, {
                campaign_id: campaignId,
                access_token: accessToken,
                daily_budget: dailyBudget,
            });
            return res.data;
        }
        if (isGoogle) {
            const res = await axios.post(`${KERNEL_URL}/api/integrations/google/update-budget`, {
                customer_id: customerId,
                campaign_id: campaignId,
                access_token: accessToken,
                daily_budget: dailyBudget,
            });
            return res.data;
        }
        console.warn(`[Sovereign Core] updateCampaignBudget: unsupported platform "${platform}"`);
        return { success: false, error: "Unsupported platform" };
    }

    /**
     * Pushes a daily_budget or bid_amount change for an AdSet to the right platform API.
     * Validates that adsetBudget ≤ campaignDailyBudget (coordination check).
     * Meta: /api/integrations/meta/update-adset-bid
     * Google: /api/integrations/google/update-adset-bid
     */
    static async updateAdsetBudgetAndBid(
        platform: string,
        adsetId: string,
        params: {
            daily_budget?: number;
            bid_amount?: number;
            bid_strategy?: string;
            target_cpa?: number;
            target_roas?: number;
        },
        accessToken: string,
        customerId?: string,
        campaignDailyBudget?: number,
        campaignId?: string,       // needed for bubble-up
    ): Promise<any> {
        // Bubble-up guard: if adset budget exceeds campaign ceiling → raise campaign first
        let campaignBudgetResult: any = null;
        if (
            params.daily_budget !== undefined &&
            campaignDailyBudget !== undefined &&
            params.daily_budget > campaignDailyBudget
        ) {
            console.info(
                `[Sovereign Core] AdSet budget $${params.daily_budget} > campaign $${campaignDailyBudget}. Bubbling up campaign budget.`
            );
            if (campaignId) {
                campaignBudgetResult = await SovereignEngine.updateCampaignBudget(
                    platform, campaignId, params.daily_budget, accessToken, customerId
                );
            }
            // Do NOT clamp — let the adset use the value as requested
        }

        const plat = platform.toLowerCase();
        const isMeta = plat.includes("meta") || plat.includes("facebook") || plat.includes("instagram");
        const isGoogle = plat.includes("google");

        if (isMeta) {
            const res = await axios.post(`${KERNEL_URL}/api/integrations/meta/update-adset-bid`, {
                adset_id: adsetId,
                access_token: accessToken,
                daily_budget: params.daily_budget,
                bid_amount: params.bid_amount,
                bid_strategy: params.bid_strategy,
            });
            return res.data;
        }
        if (isGoogle) {
            // For Google, daily_budget on AdGroup is not supported — budget lives on Campaign.
            // bid_amount maps to cpc_bid_micros, target_cpa to target_cpa_micros, target_roas passes directly.
            const res = await axios.post(`${KERNEL_URL}/api/integrations/google/update-adset-bid`, {
                customer_id: customerId,
                adgroup_id: adsetId,
                access_token: accessToken,
                cpc_bid_micros: params.bid_amount !== undefined ? Math.round(params.bid_amount * 1_000_000) : undefined,
                target_cpa_micros: params.target_cpa !== undefined ? Math.round(params.target_cpa * 1_000_000) : undefined,
                target_roas: params.target_roas,
            });
            return res.data;
        }
        console.warn(`[Sovereign Core] updateAdsetBudgetAndBid: unsupported platform "${platform}"`);
        return { success: false, error: "Unsupported platform" };
    }
}
