"use client";

import { createContext, useContext, useState, ReactNode } from "react";

export interface ClientAsset {
    id: string;
    url: string;
    format: "Video" | "Image" | "Carousel" | "Story" | "Reel";
    platform: string;
    roas: number;
    ctr: number;
    spend: number;
    impressions: number;
    conversions: number;
    label: string;
    status: "winner" | "testing" | "retired";
    // Engagement
    likes?: number;
    comments?: number;
    shares?: number;
    saves?: number;
    clicks?: number;
    // Optional extra
    message?: string;
    full_picture?: string;
}

export interface CampaignData {
    id: string;
    name: string;
    platform: string;
    status: "active" | "paused" | "scheduled" | "completed";
    budget: number;
    spend: number;
    roas: number;
    cpa: number;
    ctr: number;
    impressions: number;
    conversions: number;
    startDate: string;
    endDate: string;
    objective: string;
    assets: { image: string; format: string }[];
}

export interface KPIConfig {
    targetRoas: number;
    targetCpa: number;
    maxDailySpend: number;
    monthlyBudgetCap: number;
    minCtr: number;
    maxCpm: number;
    freqCap: number;
    scaleRoasTrigger: number;
}

export interface KPIMetrics {
    roas: number;
    dailySpend: number;
    cpa: number;
    ctr: number;
    cpm: number;
    frequency: number;
    conversions: number;
    revenue: number;
    impressions: number;
    clicks: number;
    weeklyChange: { roas: number; cpa: number; ctr: number; spend: number };
    chartData: { day: string; revenue: number; spend: number; roas: number }[];
}

export interface CopyEntry {
    id: string;
    platform: string;
    headline: string;
    primary: string;
    cta: string;
    score: number;
    grade: "A" | "B" | "C";
    trigger: string;
    createdAt: string;
    status: "active" | "testing" | "archived";
}

export interface ClientProfile {
    id: number;
    key: string;
    name: string;
    industry: "E-commerce" | "SaaS" | "Restauración";
    logo: string;
    color: string;
    secondaryColor: string;
    website: string;
    monthlyBudget: number;
    description: string;
    platforms: string[];
    apiConnections?: { service: string; connected: boolean; impressions?: number; spend?: number; }[];
    kpiConfig: KPIConfig;
    metrics: KPIMetrics;
    assets: ClientAsset[];
    campaigns: CampaignData[];
    copyHistory: CopyEntry[];
    contentGrid: {
        day: string; type: string; platform: string; status: string;
        title: string; image: string; time: string;
    }[];
}

const CLIENTS: ClientProfile[] = [
    {
        id: 1,
        key: "ecostyle",
        name: "EcoStyle Fashion",
        industry: "E-commerce",
        logo: "/assets/ecostyle/ad_01.jpg",
        color: "#10b981",
        secondaryColor: "#064e3b",
        website: "ecostyle.com",
        monthlyBudget: 8500,
        description: "Marca de moda sostenible y orgánica",
        platforms: ["Meta", "Instagram", "Google Shopping"],
        apiConnections: [
            { service: "instagram", connected: true, impressions: 165000, spend: 3100 },
            { service: "facebook", connected: true, impressions: 94000, spend: 1240 },
            { service: "google", connected: true, impressions: 91000, spend: 1842 },
            { service: "tiktok", connected: true, impressions: 620000, spend: 2140 },
            { service: "youtube", connected: true, impressions: 180000, spend: 1320 },
            { service: "whatsapp", connected: true, impressions: 12000, spend: 480 },
            { service: "linkedin", connected: false },
            { service: "twitter", connected: false }
        ],
        kpiConfig: { targetRoas: 4.5, targetCpa: 38, maxDailySpend: 1200, monthlyBudgetCap: 28000, minCtr: 1.8, maxCpm: 10.50, freqCap: 4, scaleRoasTrigger: 5.5 },
        metrics: {
            roas: 5.21,
            dailySpend: 847,
            cpa: 32.40,
            ctr: 3.1,
            cpm: 8.20,
            frequency: 3.2,
            conversions: 387,
            revenue: 48732,
            impressions: 284000,
            clicks: 8804,
            weeklyChange: { roas: 0.34, cpa: -2.10, ctr: 0.4, spend: 120 },
            chartData: [
                { day: "Lun", revenue: 6800, spend: 820, roas: 4.9 },
                { day: "Mar", revenue: 7200, spend: 830, roas: 5.1 },
                { day: "Mié", revenue: 6400, spend: 800, roas: 4.8 },
                { day: "Jue", revenue: 8100, spend: 870, roas: 5.4 },
                { day: "Vie", revenue: 9300, spend: 890, roas: 5.8 },
                { day: "Sáb", revenue: 10200, spend: 960, roas: 6.2 },
                { day: "Dom", revenue: 8732, spend: 847, roas: 5.2 },
            ]
        },
        assets: [
            { id: "eco1", url: "/assets/ecostyle/ad_01.jpg", full_picture: "/assets/ecostyle/ad_01.jpg", format: "Video", platform: "Instagram", roas: 6.2, ctr: 4.1, spend: 2840, impressions: 94000, conversions: 87, label: "Forest Editorial — Otoño", status: "winner", likes: 4820, comments: 312, shares: 1140, saves: 2890, clicks: 3854, message: "El bosque habla. Esta temporada, EcoStyle se inspira en la naturaleza. Lana orgánica, diseño atemporal." },
            { id: "eco2", url: "/assets/ecostyle/ad_02.jpg", full_picture: "/assets/ecostyle/ad_02.jpg", format: "Carousel", platform: "Meta", roas: 4.8, ctr: 2.9, spend: 1240, impressions: 68000, conversions: 41, label: "Flat Lay Colección Verde", status: "testing", likes: 1920, comments: 87, shares: 430, saves: 940, clicks: 1972, message: "Cada pieza cuenta una historia. Colección verde EcoStyle — moda con propósito." },
            { id: "eco3", url: "/assets/ecostyle/ad_03.jpg", full_picture: "/assets/ecostyle/ad_03.jpg", format: "Image", platform: "Instagram", roas: 5.7, ctr: 3.6, spend: 980, impressions: 71000, conversions: 56, label: "Street Style Otoño", status: "winner", likes: 3410, comments: 198, shares: 820, saves: 1740, clicks: 2556, message: "El estsilo fácil del otoño. Prendas que combinan solas." },
            { id: "eco4", url: "/assets/ecostyle/ad_04.jpg", full_picture: "/assets/ecostyle/ad_04.jpg", format: "Story", platform: "Instagram", roas: 2.4, ctr: 1.2, spend: 420, impressions: 51000, conversions: 10, label: "Accessories Drop", status: "retired", likes: 890, comments: 42, shares: 115, saves: 340, clicks: 612, message: "Últimas unidades. Accesorios reciclados de edición limitada." },
        ],
        campaigns: [
            { id: "ec1", name: "Colección Otoño — Conversiones", platform: "Meta + Instagram", status: "active", budget: 8500, spend: 5234, roas: 5.21, cpa: 32.40, ctr: 3.1, impressions: 284000, conversions: 161, startDate: "Feb 1", endDate: "Mar 31", objective: "Conversiones", assets: [{ image: "/assets/ecostyle/ad_01.jpg", format: "Video" }, { image: "/assets/ecostyle/ad_03.jpg", format: "Image" }] },
            { id: "ec2", name: "Accessories Drop", platform: "Instagram", status: "paused", budget: 3000, spend: 1842, roas: 2.4, cpa: 47.20, ctr: 1.4, impressions: 89000, conversions: 39, startDate: "Feb 10", endDate: "Feb 28", objective: "Ventas", assets: [{ image: "/assets/ecostyle/ad_04.jpg", format: "Story" }] },
            { id: "ec3", name: "Google Shopping — Orgánico", platform: "Google", status: "scheduled", budget: 4000, spend: 0, roas: 0, cpa: 0, ctr: 0, impressions: 0, conversions: 0, startDate: "Mar 1", endDate: "Mar 31", objective: "Tráfico", assets: [] },
            { id: "ec4", name: "#EcoStyle Otoño Viral", platform: "TikTok", status: "active", budget: 3200, spend: 2140, roas: 6.8, cpa: 24.10, ctr: 5.4, impressions: 620000, conversions: 89, startDate: "Feb 5", endDate: "Mar 5", objective: "Branding", assets: [{ image: "/assets/ecostyle/ad_01.jpg", format: "Video" }] },
            { id: "ec5", name: "EcoStyle YouTube Pre-roll", platform: "YouTube", status: "active", budget: 2500, spend: 1320, roas: 3.9, cpa: 38.00, ctr: 2.1, impressions: 180000, conversions: 35, startDate: "Feb 12", endDate: "Mar 12", objective: "Awareness", assets: [{ image: "/assets/ecostyle/ad_02.jpg", format: "Video" }] },
            { id: "ec6", name: "Facebook Re-marketing Fashion", platform: "Facebook", status: "active", budget: 1800, spend: 1240, roas: 4.2, cpa: 29.50, ctr: 2.8, impressions: 94000, conversions: 42, startDate: "Feb 8", endDate: "Mar 8", objective: "Retargeting", assets: [{ image: "/assets/ecostyle/ad_03.jpg", format: "Carousel" }] },
            { id: "ec7", name: "WhatsApp Promo Exclusiva VIP", platform: "WhatsApp", status: "active", budget: 800, spend: 480, roas: 7.1, cpa: 18.20, ctr: 8.2, impressions: 12000, conversions: 26, startDate: "Feb 20", endDate: "Mar 20", objective: "Conversiones", assets: [] },
        ],
        copyHistory: [
            { id: "cp1", platform: "Instagram", headline: "Colección Otoño", primary: "¿Lista para reinventar tu armario? 👗 Colección otoño EcoStyle — lana orgánica, diseño consciente. Envío gratis.", cta: "Comprar Ahora", score: 91, grade: "A", trigger: "emotion", createdAt: "Hoy 17:45", status: "active" },
            { id: "cp2", platform: "Meta", headline: "Accessories Drop", primary: "Cada detalle importa. Nuestra nueva colección de accesorios reciclados llegó. Solo por tiempo limitado.", cta: "Ver Colección", score: 78, grade: "B", trigger: "scarcity", createdAt: "Ayer", status: "testing" },
        ],
        contentGrid: [
            { day: "Lun Mar 3", type: "Reel", platform: "Instagram", status: "scheduled", title: "Colección Otoño Launch Reel", image: "/assets/ecostyle/ad_01.jpg", time: "18:00" },
            { day: "Jue Mar 6", type: "Story", platform: "Instagram", status: "scheduled", title: "Behind the Scenes Producción", image: "/assets/ecostyle/ad_02.jpg", time: "19:00" },
            { day: "Lun Feb 24", type: "Carousel", platform: "Meta", status: "published", title: "Flat Lay Colección Verde", image: "/assets/ecostyle/ad_02.jpg", time: "18:00" },
        ]
    },
    {
        id: 2,
        key: "techpro",
        name: "TechPro Solutions",
        industry: "SaaS",
        logo: "/assets/techpro/ad_01.jpg",
        color: "#8b5cf6",
        secondaryColor: "#1e1b4b",
        website: "techpro.ai",
        monthlyBudget: 15000,
        description: "Plataforma SaaS de automatización con IA",
        platforms: ["LinkedIn", "Google Ads", "Meta"],
        apiConnections: [
            { service: "linkedin", connected: true, impressions: 146000, spend: 8741 },
            { service: "google", connected: true, impressions: 88000, spend: 3200 },
            { service: "meta", connected: true, impressions: 72000, spend: 2840 },
            { service: "facebook", connected: true, impressions: 8000, spend: 400 },
            { service: "instagram", connected: true, impressions: 7000, spend: 440 },
            { service: "twitter", connected: true, impressions: 210000, spend: 1620 },
            { service: "youtube", connected: true, impressions: 0, spend: 0 },
            { service: "whatsapp", connected: true, impressions: 3200, spend: 120 },
            { service: "tiktok", connected: false }
        ],
        kpiConfig: { targetRoas: 3.5, targetCpa: 65, maxDailySpend: 2000, monthlyBudgetCap: 50000, minCtr: 1.2, maxCpm: 18.00, freqCap: 3, scaleRoasTrigger: 4.5 },
        metrics: {
            roas: 4.07,
            dailySpend: 1240,
            cpa: 58.20,
            ctr: 1.9,
            cpm: 14.80,
            frequency: 2.8,
            conversions: 150,
            revenue: 79200,
            impressions: 146000,
            clicks: 2774,
            weeklyChange: { roas: 0.21, cpa: -4.50, ctr: 0.2, spend: 240 },
            chartData: [
                { day: "Lun", revenue: 10200, spend: 1200, roas: 3.8 },
                { day: "Mar", revenue: 11800, spend: 1250, roas: 4.1 },
                { day: "Mié", revenue: 10900, spend: 1190, roas: 3.9 },
                { day: "Jue", revenue: 12400, spend: 1260, roas: 4.3 },
                { day: "Vie", revenue: 13800, spend: 1280, roas: 4.7 },
                { day: "Sáb", revenue: 11200, spend: 1220, roas: 4.0 },
                { day: "Dom", revenue: 8900, spend: 1040, roas: 3.7 },
            ]
        },
        assets: [
            { id: "tp1", url: "/assets/techpro/ad_01.jpg", full_picture: "/assets/techpro/ad_01.jpg", format: "Image", platform: "LinkedIn", roas: 4.8, ctr: 2.4, spend: 3200, impressions: 58000, conversions: 55, label: "SaaS Dashboard — Dark Mode", status: "winner", likes: 1240, comments: 218, shares: 390, saves: 610, clicks: 1392, message: "El dashboard que tu equipo necesitaba. Automatización real, insights en tiempo real." },
            { id: "tp2", url: "/assets/techpro/ad_02.jpg", full_picture: "/assets/techpro/ad_02.jpg", format: "Video", platform: "LinkedIn", roas: 3.9, ctr: 1.8, spend: 2800, impressions: 42000, conversions: 44, label: "AI Automation — Meeting", status: "testing", likes: 880, comments: 142, shares: 210, saves: 410, clicks: 756, message: "Tu próxima reunión ya tiene agenda automática. TechPro IA." },
            { id: "tp3", url: "/assets/techpro/ad_03.jpg", full_picture: "/assets/techpro/ad_03.jpg", format: "Image", platform: "Meta", roas: 3.2, ctr: 1.5, spend: 1900, impressions: 31000, conversions: 30, label: "Cybershield Campaign", status: "testing", likes: 540, comments: 67, shares: 120, saves: 230, clicks: 465, message: "Tus datos, protegidos. Cybershield Enterprise por TechPro." },
            { id: "tp4", url: "/assets/techpro/ad_04.jpg", full_picture: "/assets/techpro/ad_04.jpg", format: "Image", platform: "Meta", roas: 4.1, ctr: 2.0, spend: 840, impressions: 15000, conversions: 21, label: "Human-AI Collab", status: "winner", likes: 720, comments: 94, shares: 180, saves: 340, clicks: 300, message: "Humanos + IA = el equipo del futuro. Empieza gratis hoy." },
        ],
        campaigns: [
            { id: "tp1", name: "AI Automation Q1 — Leads", platform: "LinkedIn + Google", status: "active", budget: 15000, spend: 8741, roas: 4.07, cpa: 58.20, ctr: 1.9, impressions: 146000, conversions: 150, startDate: "Ene 15", endDate: "Abr 15", objective: "Lead Gen", assets: [{ image: "/assets/techpro/ad_04.jpg", format: "Image" }, { image: "/assets/techpro/ad_02.jpg", format: "Video" }] },
            { id: "tp2", name: "Free Trial — Awareness", platform: "Google", status: "active", budget: 6000, spend: 3200, roas: 3.2, cpa: 72.00, ctr: 1.4, impressions: 88000, conversions: 44, startDate: "Feb 1", endDate: "Mar 31", objective: "Registro", assets: [{ image: "/assets/techpro/ad_01.jpg", format: "Image" }] },
            { id: "tp3", name: "Meta B2B Decision Makers", platform: "Meta", status: "active", budget: 5000, spend: 2840, roas: 3.6, cpa: 64.00, ctr: 1.7, impressions: 72000, conversions: 44, startDate: "Feb 10", endDate: "Mar 31", objective: "Lead Gen", assets: [{ image: "/assets/techpro/ad_03.jpg", format: "Image" }] },
            { id: "tp4", name: "TechPro Twitter/X Awareness", platform: "Twitter", status: "active", budget: 2500, spend: 1620, roas: 2.8, cpa: 82.00, ctr: 1.2, impressions: 210000, conversions: 20, startDate: "Feb 15", endDate: "Mar 15", objective: "Branding", assets: [] },
            { id: "tp5", name: "YouTube Explainer — AI Features", platform: "YouTube", status: "scheduled", budget: 4000, spend: 0, roas: 0, cpa: 0, ctr: 0, impressions: 0, conversions: 0, startDate: "Mar 5", endDate: "Abr 5", objective: "Awareness", assets: [{ image: "/assets/techpro/ad_02.jpg", format: "Video" }] },
        ],
        copyHistory: [
            { id: "cp1", platform: "LinkedIn", headline: "AI Automation", primary: "Your team does strategy. Our AI does the rest. 14-day free trial — no credit card.", cta: "Start Free Trial", score: 88, grade: "A", trigger: "authority", createdAt: "Hoy 09:00", status: "active" },
            { id: "cp2", platform: "Meta", headline: "Free Trial CTA", primary: "Still doing manual reporting? TechPro automates 80% of your workflow — see it live.", cta: "Book a Demo", score: 74, grade: "B", trigger: "curiosity", createdAt: "Ayer", status: "testing" },
        ],
        contentGrid: [
            { day: "Mié Mar 5", type: "Carousel", platform: "LinkedIn", status: "scheduled", title: "AI Automation: 5 casos de uso", image: "/assets/techpro/ad_01.jpg", time: "09:00" },
            { day: "Sáb Mar 8", type: "Image", platform: "Meta", status: "draft", title: "Free Trial CTA — Weekend", image: "/assets/techpro/ad_03.jpg", time: "11:00" },
        ]
    },
    {
        id: 3,
        key: "gourmet",
        name: "Gourmet Garden",
        industry: "Restauración",
        logo: "/assets/gourmet/ad_01.jpg",
        color: "#f59e0b",
        secondaryColor: "#451a03",
        website: "gourmetgarden.co",
        monthlyBudget: 4200,
        description: "Restaurante gourmet farm-to-table",
        platforms: ["Instagram", "Meta"],
        apiConnections: [
            { service: "instagram", connected: true, impressions: 198000, spend: 1540 },
            { service: "facebook", connected: true, impressions: 126000, spend: 1640 },
            { service: "tiktok", connected: true, impressions: 340000, spend: 980 },
            { service: "google", connected: true, impressions: 48000, spend: 820 },
            { service: "whatsapp", connected: true, impressions: 1500, spend: 50 },
            { service: "youtube", connected: true, impressions: 0, spend: 0 },
            { service: "linkedin", connected: false },
            { service: "twitter", connected: false }
        ],
        kpiConfig: { targetRoas: 3.0, targetCpa: 45, maxDailySpend: 600, monthlyBudgetCap: 12000, minCtr: 1.5, maxCpm: 8.00, freqCap: 5, scaleRoasTrigger: 4.0 },
        metrics: {
            roas: 3.82,
            dailySpend: 387,
            cpa: 41.20,
            ctr: 2.4,
            cpm: 7.10,
            frequency: 4.1,
            conversions: 94,
            revenue: 18732,
            impressions: 126000,
            clicks: 3024,
            weeklyChange: { roas: 0.18, cpa: -1.80, ctr: 0.3, spend: 45 },
            chartData: [
                { day: "Lun", revenue: 2100, spend: 360, roas: 3.5 },
                { day: "Mar", revenue: 2300, spend: 370, roas: 3.8 },
                { day: "Mié", revenue: 2700, spend: 380, roas: 4.1 },
                { day: "Jue", revenue: 2900, spend: 395, roas: 4.3 },
                { day: "Vie", revenue: 3800, spend: 430, roas: 5.1 },
                { day: "Sáb", revenue: 4200, spend: 450, roas: 5.6 },
                { day: "Dom", revenue: 732, spend: 387, roas: 3.8 },
            ]
        },
        assets: [
            { id: "gg1", url: "/assets/gourmet/ad_04.jpg", full_picture: "/assets/gourmet/ad_04.jpg", format: "Video", platform: "Instagram", roas: 5.6, ctr: 3.8, spend: 1420, impressions: 54000, conversions: 34, label: "Viernes de Brasa — Wagyu", status: "winner", likes: 6240, comments: 482, shares: 2140, saves: 3820, clicks: 2052, message: "Los Viernes son para el fuego 🔥 Wagyu A5 en brasa de leña. Pocas reservas disponibles." },
            { id: "gg2", url: "/assets/gourmet/ad_01.jpg", full_picture: "/assets/gourmet/ad_01.jpg", format: "Image", platform: "Meta", roas: 4.2, ctr: 2.6, spend: 980, impressions: 38000, conversions: 28, label: "Plato estrella — Salmón", status: "winner", likes: 2810, comments: 190, shares: 720, saves: 1640, clicks: 988, message: "El salmón que te hará olvidar todos los demás. Farm-to-table, sin compromisos." },
            { id: "gg3", url: "/assets/gourmet/ad_02.jpg", full_picture: "/assets/gourmet/ad_02.jpg", format: "Carousel", platform: "Instagram", roas: 3.1, ctr: 2.1, spend: 640, impressions: 24000, conversions: 20, label: "Farm-to-Table Ingredients", status: "testing", likes: 1480, comments: 94, shares: 340, saves: 870, clicks: 504, message: "Del campo a tu mesa. Cada ingrediente elegido con intención." },
            { id: "gg4", url: "/assets/gourmet/ad_03.jpg", full_picture: "/assets/gourmet/ad_03.jpg", format: "Story", platform: "Instagram", roas: 2.8, ctr: 1.7, spend: 310, impressions: 10000, conversions: 12, label: "Terraza Romántica", status: "testing", likes: 920, comments: 61, shares: 190, saves: 560, clicks: 170, message: "Una noche que no olvidarás. Terraza con vista al mar y cocina de temporada." },
        ],
        campaigns: [
            { id: "gg1", name: "Viernes de Brasa — Reservas", platform: "Instagram + Meta", status: "scheduled", budget: 4200, spend: 0, roas: 0, cpa: 0, ctr: 0, impressions: 0, conversions: 0, startDate: "Mar 1", endDate: "Mar 31", objective: "Reservas", assets: [{ image: "/assets/gourmet/ad_04.jpg", format: "Video" }, { image: "/assets/gourmet/ad_01.jpg", format: "Story" }] },
            { id: "gg2", name: "Menú Temporada — Visibilidad", platform: "Meta", status: "active", budget: 2800, spend: 1640, roas: 3.82, cpa: 41.20, ctr: 2.4, impressions: 126000, conversions: 40, startDate: "Feb 15", endDate: "Mar 15", objective: "Alcance", assets: [{ image: "/assets/gourmet/ad_02.jpg", format: "Carousel" }] },
            { id: "gg3", name: "TikTok Gastronomía Viral", platform: "TikTok", status: "active", budget: 1600, spend: 980, roas: 5.1, cpa: 28.00, ctr: 6.8, impressions: 340000, conversions: 35, startDate: "Feb 18", endDate: "Mar 18", objective: "Branding", assets: [{ image: "/assets/gourmet/ad_04.jpg", format: "Video" }] },
            { id: "gg4", name: "Google Maps Restaurante Local", platform: "Google", status: "active", budget: 1200, spend: 820, roas: 4.4, cpa: 22.00, ctr: 3.9, impressions: 48000, conversions: 37, startDate: "Feb 10", endDate: "Mar 31", objective: "Tráfico Local", assets: [] },
            { id: "gg5", name: "Instagram Foodie Influence", platform: "Instagram", status: "active", budget: 3000, spend: 1540, roas: 4.9, cpa: 35.00, ctr: 4.1, impressions: 198000, conversions: 44, startDate: "Feb 1", endDate: "Mar 31", objective: "Reservas", assets: [{ image: "/assets/gourmet/ad_01.jpg", format: "Image" }, { image: "/assets/gourmet/ad_03.jpg", format: "Story" }] },
            { id: "gg6", name: "YouTube Cocina en Vivo", platform: "YouTube", status: "scheduled", budget: 900, spend: 0, roas: 0, cpa: 0, ctr: 0, impressions: 0, conversions: 0, startDate: "Mar 10", endDate: "Mar 31", objective: "Awareness", assets: [] },
        ],
        copyHistory: [
            { id: "cp1", platform: "Instagram", headline: "Viernes de Brasa", primary: "Los Viernes son para el fuego 🔥 Wagyu A5 en brasa de leña. Pocas reservas disponibles.", cta: "Reservar Ahora", score: 94, grade: "A", trigger: "scarcity", createdAt: "Hoy 12:00", status: "active" },
            { id: "cp2", platform: "Meta", headline: "Terraza Romántica", primary: "Una noche que no olvidarás. Terraza con vista al mar, cocina de temporada, vinos seleccionados.", cta: "Ver Disponibilidad", score: 82, grade: "A", trigger: "emotion", createdAt: "Lun Feb 24", status: "active" },
        ],
        contentGrid: [
            { day: "Mar Mar 4", type: "Image", platform: "Meta", status: "scheduled", title: "Menú del Día — Temporada", image: "/assets/gourmet/ad_02.jpg", time: "12:00" },
            { day: "Vie Mar 7", type: "Video", platform: "Instagram", status: "scheduled", title: "Viernes de Brasa — Evento", image: "/assets/gourmet/ad_04.jpg", time: "18:30" },
            { day: "Mar Feb 25", type: "Story", platform: "Instagram", status: "published", title: "Mesa romántica — Reserva ya", image: "/assets/gourmet/ad_03.jpg", time: "20:00" },
        ]
    }
];

interface ClientContextValue {
    clients: ClientProfile[];
    activeClient: ClientProfile;
    setActiveClient: (client: ClientProfile) => void;
}

const ClientContext = createContext<ClientContextValue>({
    clients: CLIENTS,
    activeClient: CLIENTS[0],
    setActiveClient: () => { }
});

export function ClientProvider({ children }: { children: ReactNode }) {
    const [activeClient, setActiveClient] = useState<ClientProfile>(CLIENTS[0]);
    return (
        <ClientContext.Provider value={{ clients: CLIENTS, activeClient, setActiveClient }}>
            {children}
        </ClientContext.Provider>
    );
}

export function useClient() {
    return useContext(ClientContext);
}
