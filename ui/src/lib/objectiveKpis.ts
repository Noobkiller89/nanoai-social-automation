/**
 * objectiveKpis.ts
 *
 * Maps each advertising platform's standard campaign objectives to:
 *  - The KPIs that matter most for that objective
 *  - The recommended optimization direction (lower/higher is better)
 *  - The benchmark context for the AI optimizer
 *
 * This is the single source of truth used by:
 *  - CampaignsView  → shows only relevant KPIs per campaign
 *  - KPICommandCenter → surfaces correct targets per objective
 *  - Backend Gemini prompt → tells AI what to optimize for
 *  - Demo data → campaigns have objectives mapped to this list
 */

export type ObjectiveCategory = "awareness" | "traffic" | "engagement" | "leads" | "sales" | "video_views" | "store_visits" | "product_sales";

export interface KpiField {
    key: string;          // field name matching CampaignData / or derived
    label: string;        // display label
    unit: string;         // "$", "%", "x", "", "k"
    better: "lower" | "higher";
    primary: boolean;     // show prominently vs secondary indicator
}

export interface ObjectiveDef {
    key: ObjectiveCategory;
    label: string;
    emoji: string;
    description: string;
    primaryKpis: KpiField[];
    secondaryKpis: KpiField[];
    /** One-line contextual tip for the AI optimizer */
    aiHint: string;
}

// ─── Shared KPI definitions ────────────────────────────────────────────────────
const KPI = {
    roas: { key: "roas", label: "ROAS", unit: "x", better: "higher", primary: true } as KpiField,
    cpa: { key: "cpa", label: "CPA", unit: "$", better: "lower", primary: true } as KpiField,
    ctr: { key: "ctr", label: "CTR", unit: "%", better: "higher", primary: true } as KpiField,
    cpm: { key: "cpm", label: "CPM", unit: "$", better: "lower", primary: true } as KpiField,
    cpc: { key: "cpc", label: "CPC", unit: "$", better: "lower", primary: true } as KpiField,
    cpl: { key: "cpl", label: "Costo/Lead", unit: "$", better: "lower", primary: true } as KpiField,
    cvr: { key: "cvr", label: "Conv. Rate", unit: "%", better: "higher", primary: true } as KpiField,
    reach: { key: "reach", label: "Alcance", unit: "k", better: "higher", primary: true } as KpiField,
    freq: { key: "frequency", label: "Frecuencia", unit: "x", better: "lower", primary: false } as KpiField,
    impr: { key: "impressions", label: "Impresiones", unit: "k", better: "higher", primary: false } as KpiField,
    eng: { key: "engRate", label: "Eng. Rate", unit: "%", better: "higher", primary: true } as KpiField,
    vtr: { key: "vtr", label: "VTR", unit: "%", better: "higher", primary: true } as KpiField,   // View-Through Rate
    spend: { key: "spend", label: "Spend", unit: "$", better: "lower", primary: false } as KpiField,
    conv: { key: "conversions", label: "Conversiones", unit: "", better: "higher", primary: false } as KpiField,

};

// ─── Objective definitions ─────────────────────────────────────────────────────
export const OBJECTIVES: ObjectiveDef[] = [
    {
        key: "awareness",
        label: "Reconocimiento",
        emoji: "📣",
        description: "Aumenta visibilidad de marca, alcance máximo e impresiones",
        primaryKpis: [KPI.cpm, KPI.reach, KPI.freq],
        secondaryKpis: [KPI.impr, KPI.spend],
        aiHint: "Objetivo: máximo alcance con CPM eficiente. Optimiza para impresiones únicas, controla frecuencia < 3x para evitar fatiga. No evalúes ROAS ni CPA en esta etapa.",
    },
    {
        key: "traffic",
        label: "Tráfico",
        emoji: "🔗",
        description: "Envía personas a un sitio web, app o destino externo",
        primaryKpis: [KPI.cpc, KPI.ctr],
        secondaryKpis: [KPI.impr, KPI.freq, KPI.spend],
        aiHint: "Objetivo: CPC bajo y CTR alto. Un CTR > 1.5% es bueno; < 1% indica problema creativo o de audiencia. Optimiza el hook visual y el CTA del copy.",
    },
    {
        key: "engagement",
        label: "Interacción",
        emoji: "💬",
        description: "Más mensajes, reproducciones de video, reacciones y comentarios",
        primaryKpis: [KPI.eng, KPI.cpm],
        secondaryKpis: [KPI.reach, KPI.freq, KPI.spend],
        aiHint: "Objetivo: maximizar engagement rate. Evalúa shares/saves como señal de contenido valioso. El CTR no es el KPI principal — importa la interacción post-impresión.",
    },
    {
        key: "leads",
        label: "Leads",
        emoji: "📋",
        description: "Recopila información de clientes mediante formularios o mensajes",
        primaryKpis: [KPI.cpl, KPI.cvr, KPI.ctr],
        secondaryKpis: [KPI.cpa, KPI.impr, KPI.spend],
        aiHint: "Objetivo: minimizar Costo por Lead (CPL). Evalúa la tasa de conversión del formulario. Simplifica el form (menos campos = más conversiones). Testa diferentes CTAs.",
    },

    {
        key: "sales",
        label: "Ventas",
        emoji: "💰",
        description: "Conversiones, ventas de catálogo y compras en sitio web",
        primaryKpis: [KPI.roas, KPI.cpa, KPI.cvr],
        secondaryKpis: [KPI.ctr, KPI.conv, KPI.spend],
        aiHint: "Objetivo: maximizar ROAS y minimizar CPA. Un ROAS < objetivo indica problema de audiencia o creativo. Analiza el funnel completo: impresión → clic → compra.",
    },
    {
        key: "video_views",
        label: "Visualizaciones",
        emoji: "▶️",
        description: "Maximiza la cantidad de personas que ven el video completo",
        primaryKpis: [KPI.vtr, KPI.cpm, KPI.reach],
        secondaryKpis: [KPI.freq, KPI.spend],
        aiHint: "Objetivo: VTR (View-Through Rate) alto y CPV bajo. Los primeros 3 segundos son críticos; si el hook falla, la gente no termina el video.",
    },
    {
        key: "store_visits",
        label: "Visitas a Tienda",
        emoji: "🏪",
        description: "Lleva clientes a tiendas físicas con anuncios geolocalizados",
        primaryKpis: [KPI.cpm, KPI.reach, KPI.freq],
        secondaryKpis: [KPI.ctr, KPI.spend],
        aiHint: "Objetivo: alcance geolocalizado. CPM eficiente en radio objetivo. Usa extensiones de ubicación y horario de tienda. La frecuencia de 4-6x es aceptable para retención local.",
    },
    {
        key: "product_sales",
        label: "Ventas de Catálogo",
        emoji: "🛍️",
        description: "Muestra productos dinámicos del catálogo para impulsar ventas directas",
        primaryKpis: [KPI.roas, KPI.cpa, KPI.ctr],
        secondaryKpis: [KPI.cvr, KPI.conv, KPI.spend],
        aiHint: "Objetivo: ROAS de catálogo. Evalúa qué SKUs tienen ROAS > objetivo y aumenta puja en ellos. Excluye productos sin stock del catálogo activo.",
    },
];

// ─── Per-platform available objectives ────────────────────────────────────────
export const PLATFORM_OBJECTIVES: Record<string, ObjectiveCategory[]> = {
    meta: ["awareness", "traffic", "engagement", "leads", "sales"],
    google: ["sales", "leads", "traffic", "awareness", "store_visits"],
    tiktok: ["awareness", "traffic", "video_views", "engagement", "leads", "sales", "product_sales"],
    linkedin: ["awareness", "traffic", "engagement", "leads"],
    twitter: ["awareness", "traffic", "engagement", "leads"],
    youtube: ["awareness", "video_views", "traffic"],
    whatsapp: ["leads", "engagement"],
};

/** Get the ObjectiveDef for a given key */
export function getObjective(key: ObjectiveCategory): ObjectiveDef {
    return OBJECTIVES.find(o => o.key === key) ?? OBJECTIVES.find(o => o.key === "sales")!;
}

/** Get ALL objectives available for a given platform */
export function getObjectivesForPlatform(platform: string): ObjectiveDef[] {
    const keys = PLATFORM_OBJECTIVES[platform.toLowerCase()] ?? PLATFORM_OBJECTIVES.meta;
    return keys.map(k => getObjective(k));
}
