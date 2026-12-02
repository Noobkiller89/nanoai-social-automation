"use client";
// Force TS re-evaluation after context update

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Target,
  Shield,
  TrendingUp,
  DollarSign,
  MousePointerClick,
  Eye,
  Activity,
  Sparkles,
  Save,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  BarChart3,
  Users,
  Zap,
  X,
  Type,
  Info,
  Clock,
  ShoppingCart,
  Globe,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLang } from "@/context/LanguageContext";
import axios from "axios";

const KERNEL = "";

export default function KPISettingsView() {
  const { activeClient, updateClient } = useWorkspace();
  const { t, lang } = useLang();
  const defaultConfig = {
    targetRoas: 4.5,
    targetCpa: 25,
    maxDailySpend: 500,
    monthlyBudgetCap: 15000,
    minCtr: 1.5,
    maxCpm: 12,
    freqCap: 3,
    scaleRoasTrigger: 5.0,
    mainObjective: "SALES",
    syncFrequency: "4h",
    alertSensitivity: "high",
  };

  const [config, setConfig] = useState(activeClient.kpiConfig || defaultConfig);
  const [saved, setSaved] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [activeNetwork, setActiveNetwork] = useState<string>("all");
  const [expandedCampaign, setExpandedCampaign] = useState<string | null>(null);

  const handleSave = () => {
    updateClient({
      ...activeClient,
      kpiConfig: config,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const runOptimization = async () => {
    setIsOptimizing(true);
    try {
      await axios.post(`/api/creator/generate`, { project_id: activeClient.id });
    } catch (error) {
      console.error("Optimization Error:", error);
    } finally {
      setIsOptimizing(false);
    }
  };

  const color = activeClient.color;

  const sections = [
    {
      title: t.masterGoals,
      description: t.defineIaGoals,
      items: [
        {
          key: "mainObjective",
          label: t.mainObjective,
          icon: Target,
          type: "select",
          options: [
            { value: "SALES", label: t.salesRoasFocus },
            { value: "LEAD_GENERATION", label: t.leadsCpaFocus },
            { value: "AWARENESS", label: t.brandingAwareness },
          ],
          help: t.changeIaPriority,
        },
        {
          key: "targetRoas",
          label: t.masterRoas,
          icon: TrendingUp,
          suffix: "x",
          min: 1,
          max: 20,
          step: 0.1,
          help: t.globalTargetRoas,
        },
        {
          key: "targetCpa",
          label: t.cpaLimit,
          icon: Target,
          prefix: "$",
          min: 1,
          max: 1000,
          step: 1,
          help: t.maxCostPerConv,
        },
        {
          key: "minCtr",
          label: t.minQualityCtr,
          icon: MousePointerClick,
          suffix: "%",
          min: 0.1,
          max: 10,
          step: 0.1,
          help: t.limitWeakAds,
        },
      ],
    },
    {
      title: t.budgetScaling,
      description: t.scalingRules,
      items: [
        {
          key: "maxDailySpend",
          label: t.maxDailySpend,
          icon: DollarSign,
          prefix: "$",
          min: 10,
          max: 5000,
          step: 10,
          help: t.globalSafetyLimit,
        },
        {
          key: "monthlyBudgetCap",
          label: t.monthlyBudgetCap,
          icon: Activity,
          prefix: "$",
          min: 100,
          max: 100000,
          step: 100,
          help: t.systemStopValue,
        },
        {
          key: "scaleRoasTrigger",
          label: t.scaleRoasTrigger,
          icon: Sparkles,
          suffix: "x",
          min: 1,
          max: 10,
          step: 0.1,
          help: t.autoScalingRoas,
        },
      ],
    },
    {
      title: t.syncAlerts,
      description: t.engineSpeedControl,
      items: [
        {
          key: "syncFrequency",
          label: t.syncFrequency,
          icon: RefreshCw,
          type: "select",
          options: [
            { value: "4h", label: t.every4Hours },
            { value: "8h", label: t.every8Hours },
            { value: "12h", label: t.every12Hours },
            { value: "24h", label: t.onceADay },
          ],
          help: t.apiLockInterval,
        },
        {
          key: "alertSensitivity",
          label: t.alertSensitivity,
          icon: AlertTriangle,
          type: "select",
          options: [
            { value: "high", label: t.highSensitivity },
            { value: "medium", label: t.mediumSensitivity },
            { value: "low", label: t.lowSensitivity },
          ],
          help: t.alertTriggerTiming,
        },
      ],
    },
  ];

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-32">

      {/* ── 4-Pillar Real vs. Target Scorecard ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">

        {/* Performance (Ventas) */}
        {(() => {
          const camps = activeClient.campaigns.filter(c => ['SALES'].includes((c.objective || '').toUpperCase().replace(/-/g, '_')));
          const realRoas = camps.length > 0 ? camps.reduce((s, c) => s + (c.roas || 0), 0) / camps.length : 0;
          const targetRoas = config.targetRoas || 4.5;
          const pct = Math.min(100, Math.round((realRoas / targetRoas) * 100));
          const over = realRoas >= targetRoas;
          const conv = camps.reduce((s, c) => s + (c.conversions || 0), 0);
          const spend = camps.reduce((s, c) => s + (c.spend || 0), 0);
          return (
            <div className="p-6 rounded-[2rem] bg-[#0a0f0d] border border-emerald-500/10 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target size={14} className="text-emerald-500" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300">Performance (Ventas)</span>
                </div>
                <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-lg ${over ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                  {over ? '▲ SOBRE' : '▼ BAJO'}
                </span>
              </div>
              <div>
                <div className="flex justify-between items-end mb-1">
                  <span className="text-[7px] font-black uppercase tracking-widest text-zinc-600">ROAS Real vs. Objetivo</span>
                  <span className={`text-[9px] font-black ${over ? 'text-emerald-400' : 'text-rose-400'}`}>{over ? '+' : ''}{(realRoas - targetRoas).toFixed(1)}x</span>
                </div>
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-700 ${over ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[7px] font-black text-white">{realRoas.toFixed(1)}x real</span>
                  <span className="text-[7px] font-black text-zinc-600">{targetRoas}x objetivo</span>
                </div>
              </div>
              <div className="flex justify-between border-t border-emerald-500/10 pt-3">
                <div><span className="text-emerald-400 font-black text-sm">${spend.toLocaleString()}</span><span className="text-[7px] font-black uppercase text-zinc-600 block">GASTO</span></div>
                <div><span className="text-emerald-400 font-black text-sm">{conv}</span><span className="text-[7px] font-black uppercase text-zinc-600 block">CONV</span></div>
                <div><span className="text-emerald-400 font-black text-sm">{camps.length}</span><span className="text-[7px] font-black uppercase text-zinc-600 block">CAMP</span></div>
              </div>
            </div>
          );
        })()}

        {/* Growth (Leads) */}
        {(() => {
          const camps = activeClient.campaigns.filter(c => ['LEAD_GENERATION', 'LEADS'].includes((c.objective || '').toUpperCase().replace(/-/g, '_')));
          const totalLeads = camps.reduce((s, c) => s + (c.conversions || 0), 0);
          const spend = camps.reduce((s, c) => s + (c.spend || 0), 0);
          const realCpa = totalLeads > 0 ? spend / totalLeads : 0;
          const targetCpa = config.targetCpa || 25;
          const good = realCpa <= targetCpa || realCpa === 0;
          const pct = Math.min(100, realCpa > 0 ? Math.round((targetCpa / realCpa) * 100) : 100);
          return (
            <div className="p-6 rounded-[2rem] bg-[#0c0d12] border border-blue-500/10 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users size={14} className="text-blue-500" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300">Growth (Leads)</span>
                </div>
                <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-lg ${good ? 'bg-blue-500/20 text-blue-400' : 'bg-rose-500/10 text-rose-400'}`}>
                  {good ? '▲ EFICIENTE' : '▼ ALTO CPA'}
                </span>
              </div>
              <div>
                <div className="flex justify-between items-end mb-1">
                  <span className="text-[7px] font-black uppercase tracking-widest text-zinc-600">CPA Real vs. Límite</span>
                  <span className={`text-[9px] font-black ${good ? 'text-blue-400' : 'text-rose-400'}`}>{good ? '-' : '+'}{Math.abs(realCpa - targetCpa).toFixed(1)}</span>
                </div>
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-700 ${good ? 'bg-blue-500' : 'bg-rose-500'}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[7px] font-black text-white">${realCpa.toFixed(1)} real</span>
                  <span className="text-[7px] font-black text-zinc-600">${targetCpa} límite</span>
                </div>
              </div>
              <div className="flex justify-between border-t border-blue-500/10 pt-3">
                <div><span className="text-blue-400 font-black text-sm">{totalLeads}</span><span className="text-[7px] font-black uppercase text-zinc-600 block">LEADS</span></div>
                <div><span className="text-blue-400 font-black text-sm">${spend.toFixed(0)}</span><span className="text-[7px] font-black uppercase text-zinc-600 block">GASTO</span></div>
                <div><span className="text-blue-400 font-black text-sm">{camps.length}</span><span className="text-[7px] font-black uppercase text-zinc-600 block">CAMP</span></div>
              </div>
            </div>
          );
        })()}

        {/* Tráfico (Engagement) */}
        {(() => {
          const camps = activeClient.campaigns.filter(c => ['OUTBOUND_TRAFFIC', 'TRAFFIC'].includes((c.objective || '').toUpperCase().replace(/-/g, '_')));
          const clicks = camps.reduce((s, c) => s + Math.round((c.impressions || 0) * ((c.ctr || 1) / 100)), 0);
          const spend = camps.reduce((s, c) => s + (c.spend || 0), 0);
          const realCpc = clicks > 0 ? spend / clicks : 0;
          const targetCpc = (config as any).targetCpc || 1.2;
          const good = realCpc <= targetCpc || realCpc === 0;
          const pct = Math.min(100, realCpc > 0 ? Math.round((targetCpc / realCpc) * 100) : 100);
          const ctr = camps.length > 0 ? camps.reduce((s, c) => s + (c.ctr || 0), 0) / camps.length : 0;
          return (
            <div className="p-6 rounded-[2rem] bg-[#0e0a12] border border-fuchsia-500/10 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MousePointerClick size={14} className="text-fuchsia-500" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300">Tráfico (Engagement)</span>
                </div>
                <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-lg ${good ? 'bg-fuchsia-500/20 text-fuchsia-400' : 'bg-rose-500/10 text-rose-400'}`}>
                  {good ? '▲ EFICIENTE' : '▼ ALTO CPC'}
                </span>
              </div>
              <div>
                <div className="flex justify-between items-end mb-1">
                  <span className="text-[7px] font-black uppercase tracking-widest text-zinc-600">CPC Real vs. Máximo</span>
                  <span className={`text-[9px] font-black ${good ? 'text-fuchsia-400' : 'text-rose-400'}`}>{good ? '-' : '+'}{Math.abs(realCpc - targetCpc).toFixed(2)}</span>
                </div>
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-700 ${good ? 'bg-fuchsia-500' : 'bg-rose-500'}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[7px] font-black text-white">${realCpc.toFixed(2)} real</span>
                  <span className="text-[7px] font-black text-zinc-600">${targetCpc} máx</span>
                </div>
              </div>
              <div className="flex justify-between border-t border-fuchsia-500/10 pt-3">
                <div><span className="text-fuchsia-400 font-black text-sm">{clicks > 1000 ? (clicks / 1000).toFixed(1) + 'k' : clicks}</span><span className="text-[7px] font-black uppercase text-zinc-600 block">CLICS</span></div>
                <div><span className="text-fuchsia-400 font-black text-sm">{ctr.toFixed(2)}%</span><span className="text-[7px] font-black uppercase text-zinc-600 block">CTR</span></div>
                <div><span className="text-fuchsia-400 font-black text-sm">{camps.length}</span><span className="text-[7px] font-black uppercase text-zinc-600 block">CAMP</span></div>
              </div>
            </div>
          );
        })()}

        {/* Branding (Recall) */}
        {(() => {
          const camps = activeClient.campaigns.filter(c => ['AWARENESS', 'BRANDING'].includes((c.objective || '').toUpperCase().replace(/-/g, '_')));
          const source = camps.length > 0 ? camps : activeClient.campaigns;
          const imp = source.reduce((s, c) => s + (c.impressions || 0), 0);
          const spend = source.reduce((s, c) => s + (c.spend || 0), 0);
          const realCpm = imp > 0 ? (spend / (imp / 1000)) : 0;
          const targetCpm = (config as any).targetCpm || 3.0;
          const good = realCpm <= targetCpm || realCpm === 0;
          const pct = Math.min(100, realCpm > 0 ? Math.round((targetCpm / realCpm) * 100) : 100);
          return (
            <div className="p-6 rounded-[2rem] bg-[#120f0a] border border-amber-500/10 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield size={14} className="text-amber-500" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-300">Branding (Recall)</span>
                </div>
                <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-lg ${good ? 'bg-amber-500/20 text-amber-400' : 'bg-rose-500/10 text-rose-400'}`}>
                  {good ? '▲ EFICIENTE' : '▼ ALTO CPM'}
                </span>
              </div>
              <div>
                <div className="flex justify-between items-end mb-1">
                  <span className="text-[7px] font-black uppercase tracking-widest text-zinc-600">CPM Real vs. Límite</span>
                  <span className={`text-[9px] font-black ${good ? 'text-amber-400' : 'text-rose-400'}`}>{good ? '-' : '+'}{Math.abs(realCpm - targetCpm).toFixed(2)}</span>
                </div>
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-700 ${good ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[7px] font-black text-white">${realCpm.toFixed(2)} real</span>
                  <span className="text-[7px] font-black text-zinc-600">${targetCpm} límite</span>
                </div>
              </div>
              <div className="flex justify-between border-t border-amber-500/10 pt-3">
                <div><span className="text-amber-400 font-black text-sm">{imp > 1000000 ? (imp / 1000000).toFixed(1) + 'M' : imp > 1000 ? (imp / 1000).toFixed(0) + 'k' : imp}</span><span className="text-[7px] font-black uppercase text-zinc-600 block">IMPR.</span></div>
                <div><span className="text-amber-400 font-black text-sm">${spend.toFixed(0)}</span><span className="text-[7px] font-black uppercase text-zinc-600 block">GASTO</span></div>
                <div><span className="text-amber-400 font-black text-sm">{camps.length}</span><span className="text-[7px] font-black uppercase text-zinc-600 block">CAMP</span></div>
              </div>
            </div>
          );
        })()}
      </div>



      {/* AI Insight Box */}
      <div className="p-8 rounded-[2.5rem] bg-indigo-500/5 border border-indigo-500/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-10 opacity-5">
          <Shield size={120} className="text-indigo-500" />
        </div>
        <div className="flex items-start gap-6 relative z-10">
          <div className="p-4 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/20">
            <Sparkles size={24} />
          </div>
          <div>
            <h4 className="text-xl font-black text-white uppercase tracking-tighter mb-2">
              {t.strategicRecommendation}
            </h4>
            <p className="text-zinc-400 text-sm leading-relaxed max-w-2xl font-medium">
              {t.aiInsightNarrative}{" "}
              <span className="text-white font-bold">{activeClient.name}</span>,
              {t.aiInsightDetect}{" "}
              <span className="text-emerald-400 font-bold">
                {t.aiInsightRoasVal}
              </span>{" "}
              {t.aiInsightRoasScale}{" "}
              <span className="text-indigo-400 font-bold">
                {t.maxDailySpend}
              </span>{" "}
              {t.aiInsightTo}{" "}
              <span className="text-white font-bold">$1,500</span>{" "}
              {t.aiInsightCapture} Meta Ads.
            </p>
            <div className="flex gap-4 mt-6">
              <button className="px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black text-white uppercase tracking-widest hover:bg-white/10 transition-all">
                {t.applyAllSuggestions}
              </button>
              <button className="px-5 py-2.5 rounded-xl text-[10px] font-black text-zinc-500 uppercase tracking-widest hover:text-white transition-all">
                {t.ignoreNow}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Warning box */}
      <div className="p-6 rounded-3xl bg-amber-500/5 border border-amber-500/10 flex items-center gap-4">
        <AlertTriangle className="text-amber-500 w-5 h-5 flex-shrink-0" />
        <p className="text-[10px] text-amber-200/60 font-medium">
          <span className="text-amber-400 font-black uppercase mr-2 tracking-widest">
            {t.attentionLabel}:
          </span>
          {t.parameterImpactWarning}
        </p>
      </div>
      {/* V10 Naming Convention Console */}
      <div className="p-8 rounded-[3rem] bg-white/[0.02] border border-white/[0.05] space-y-6">
        <div className="flex items-center gap-3">
          <Type className="text-purple-400 w-5 h-5" />
          <h3 className="text-sm font-black text-white uppercase tracking-widest italic">
            {t.namingConsole}
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
              {t.namingTemplate}
            </label>
            <input
              placeholder="[{{DATE}}] {{CLIENT}} | {{NAME}} | V10"
              className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-white text-xs font-mono focus:outline-none focus:border-purple-500/50 transition-all"
              onChange={(e) => {
                axios.post(`${KERNEL}/api/v10/config/agency`, {
                  naming_template: e.target.value,
                });
              }}
            />
            <div className="flex flex-wrap gap-2">
              {["{{DATE}}", "{{CLIENT}}", "{{NAME}}", "{{VERSION}}"].map(
                (tag) => (
                  <span
                    key={tag}
                    className="px-2 py-1 rounded-md bg-white/5 text-[9px] font-mono text-zinc-400 border border-white/5 cursor-pointer hover:bg-white/10 transition-colors"
                  >
                    {tag}
                  </span>
                ),
              )}
            </div>
          </div>
          <div className="p-6 rounded-2xl bg-black/40 border border-dashed border-white/5">
            <p className="text-[9px] font-black text-zinc-600 uppercase mb-3">
              {t.previewNaming}
            </p>
            <p className="text-white text-sm font-black font-mono">
              [
              {activeClient.synced_at
                ? activeClient.synced_at.split("T")[0]
                : "YYYY-MM-DD"}
              ] {activeClient.name.toUpperCase()} | BLACKFRIDAY_C1 | V10PRO
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
