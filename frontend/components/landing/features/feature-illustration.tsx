"use client";

import * as React from "react";
import {
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  TrendingUp,
  FileText,
  BarChart3,
  Lightbulb,
  LayoutGrid,
} from "lucide-react";

interface FeatureIllustrationProps {
  type: "summary" | "health" | "explain" | "recommendations" | "quality" | "dashboard";
}

/* Shared miniature "app screenshot" language:
   - every preview has a header bar (icon + title + status pill) with a bottom rule
   - content below is built from the same bordered-module vocabulary
   - same outer frame (h-[95px], 10px padding), same gap rhythm, nothing touches an edge */

const headerRow = "flex items-center justify-between gap-space-2";
const titleRow = "flex items-center gap-space-2 text-[9px] font-bold text-foreground min-w-0";
const pill = "shrink-0 text-[7px] px-space-2 py-0.5 rounded-full font-bold";
const cell = "rounded-md border border-border/40 bg-background/40";

export function FeatureIllustration({ type }: FeatureIllustrationProps) {
  // 1. AI Executive Summary — a compact executive brief: header, narrative, KPI strip
  const renderSummary = () => (
    <div className="w-full h-[95px] bg-background/50 border border-border/50 rounded-lg p-space-2.5 flex flex-col gap-space-1.5 select-none text-left overflow-hidden relative">
      <div className={headerRow}>
        <div className={titleRow}>
          <FileText className="h-3 w-3 text-primary shrink-0" />
          <span className="truncate">Executive Brief</span>
        </div>
        <span className={`${pill} bg-success/10 text-success border border-success/20`}>Excellent</span>
      </div>

      <p className="text-[8px] text-muted-foreground leading-snug line-clamp-2">
        Revenue grew <span className="text-primary font-semibold">18%</span> YoY, led by Electronics. North America remains the strongest region.
      </p>

      <div className="mt-auto grid grid-cols-3 gap-space-1.5">
        {[
          { label: "Rows", value: "24.5k" },
          { label: "Columns", value: "12" },
          { label: "Quality", value: "94" },
        ].map((s) => (
          <div key={s.label} className={`${cell} px-space-1.5 py-1 text-center`}>
            <div className="text-[7px] text-muted-foreground truncate">{s.label}</div>
            <div className="text-[9px] font-bold text-foreground tabular-nums">{s.value}</div>
          </div>
        ))}
      </div>
    </div>
  );

  // 2. Business Health Score — ring hero + score breakdown rows
  const renderHealth = () => (
    <div className="w-full h-[95px] bg-background/50 border border-border/50 rounded-lg p-space-2.5 flex flex-col gap-space-1.5 select-none text-left">
      <div className={headerRow}>
        <div className={titleRow}>
          <ShieldCheck className="h-3 w-3 text-success shrink-0" />
          <span>Health Score</span>
        </div>
        <span className={`${pill} bg-success/10 text-success border border-success/20`}>Excellent</span>
      </div>

      <div className="flex items-center gap-space-3 flex-1 min-h-0">
        <div className="relative h-12 w-12 shrink-0">
          <svg className="w-full h-full -rotate-90 text-success">
            <circle cx="24" cy="24" r="20" className="stroke-muted" strokeWidth="5" fill="none" />
            <circle cx="24" cy="24" r="20" className="stroke-current" strokeWidth="5" fill="none" strokeDasharray="126" strokeDashoffset="8" strokeLinecap="round" />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[12px] font-bold text-foreground">94</span>
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-space-1">
          {[
            { label: "Metrics passed", value: "14 / 14", tone: "text-foreground" },
            { label: "Alerts", value: "2", tone: "text-amber-500" },
          ].map((r) => (
            <div key={r.label} className={`${cell} flex items-center justify-between px-space-2 py-1.5`}>
              <span className="text-[7px] text-muted-foreground truncate">{r.label}</span>
              <span className={`text-[8px] font-bold tabular-nums ${r.tone}`}>{r.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // 3. Explain Chart — chart hero + AI insight strip
  const renderExplain = () => {
    const data = [10, 18, 14, 28, 22, 35];
    const width = 200;
    const height = 40;
    const padding = 5;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const points = data.map((val, idx) => {
      const x = padding + idx * (chartWidth / (data.length - 1));
      const y = height - padding - (val / 35) * chartHeight;
      return `${x},${y}`;
    }).join(" L ");

    return (
      <div className="w-full h-[95px] bg-background/50 border border-border/50 rounded-lg p-space-2.5 flex flex-col gap-space-1.5 select-none text-left overflow-hidden relative">
        <div className={headerRow}>
          <div className={titleRow}>
            <BarChart3 className="h-3 w-3 text-primary shrink-0" />
            <span>Explain Chart</span>
          </div>
          <span className={`${pill} bg-primary/10 text-primary border border-primary/20`}>AI</span>
        </div>

        <div className="flex-1 min-h-0 flex items-center justify-center">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full text-primary">
            <path d={`M ${points}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx={padding + 5 * (chartWidth / (data.length - 1))} cy={height - padding - chartHeight} r="3" className="fill-background stroke-primary stroke-[2]" />
          </svg>
        </div>

        <div className="flex items-center gap-space-2 rounded-md border border-primary/20 bg-primary/5 px-space-2 py-1">
          <Sparkles className="h-2.5 w-2.5 text-primary shrink-0 animate-pulse" />
          <span className="text-[7px] font-semibold text-primary truncate">Q2 spiked 38% — Electronics demand</span>
        </div>
      </div>
    );
  };

  // 4. AI Recommendations — recommendation cards
  const renderRecommendations = () => (
    <div className="w-full h-[95px] bg-background/50 border border-border/50 rounded-lg p-space-2.5 flex flex-col gap-space-1.5 select-none text-left">
      <div className={headerRow}>
        <div className={titleRow}>
          <Lightbulb className="h-3 w-3 text-primary shrink-0" />
          <span>Recommendations</span>
        </div>
        <span className={`${pill} bg-primary/10 text-primary border border-primary/20`}>2 recs</span>
      </div>

      <div className="flex flex-col justify-center gap-space-1.5 flex-1 min-h-0">
        {[
          { icon: <TrendingUp className="h-3 w-3 text-primary shrink-0" />, text: <>Grow <span className="font-semibold text-foreground bg-secondary px-0.5 rounded">APAC</span> margins</> },
          { icon: <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0" />, text: <>Fix missing <span className="font-semibold text-foreground bg-secondary px-0.5 rounded">Customer_ID</span></> },
        ].map((row, i) => (
          <div key={i} className={`${cell} flex items-center gap-space-2 px-space-2 py-1.5`}>
            {row.icon}
            <span className="text-[8px] text-muted-foreground truncate">{row.text}</span>
          </div>
        ))}
      </div>
    </div>
  );

  // 5. Data Quality — diagnostics grid
  const renderQuality = () => (
    <div className="w-full h-[95px] bg-background/50 border border-border/50 rounded-lg p-space-2.5 flex flex-col gap-space-1.5 select-none text-left">
      <div className={headerRow}>
        <div className={titleRow}>
          <ShieldCheck className="h-3 w-3 text-success shrink-0" />
          <span>Diagnostics</span>
        </div>
        <span className={`${pill} bg-success/10 text-success border border-success/20`}>94 / 100</span>
      </div>

      <div className="grid grid-cols-2 gap-space-1.5 flex-1 min-h-0 content-center">
        {[
          { icon: <ShieldCheck className="h-3 w-3 text-success shrink-0" />, label: "0 Duplicates" },
          { icon: <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0" />, label: "Missing IDs" },
          { icon: <ShieldCheck className="h-3 w-3 text-success shrink-0" />, label: "Valid Types" },
          { icon: <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0" />, label: "3 Outliers" },
        ].map((r, i) => (
          <div key={i} className={`${cell} flex items-center gap-space-1.5 px-space-2 py-1.5`}>
            {r.icon}
            <span className="text-[8px] text-muted-foreground truncate">{r.label}</span>
          </div>
        ))}
      </div>
    </div>
  );

  // 6. Interactive Dashboard — KPI mini-cards + bar chart
  const renderDashboard = () => (
    <div className="w-full h-[95px] bg-background/50 border border-border/50 rounded-lg p-space-2.5 flex flex-col gap-space-1.5 select-none text-left">
      <div className={headerRow}>
        <div className={titleRow}>
          <LayoutGrid className="h-3 w-3 text-primary shrink-0" />
          <span>Dashboard</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
        </div>
      </div>

      <div className="flex gap-space-2 flex-1 min-h-0">
        <div className="flex flex-col gap-space-1 flex-1 min-w-0">
          {[
            { label: "Revenue", value: "$2.4M" },
            { label: "Orders", value: "14.2k" },
          ].map((k) => (
            <div key={k.label} className={`${cell} flex-1 px-space-2 py-1`}>
              <div className="text-[7px] text-muted-foreground truncate">{k.label}</div>
              <div className="text-[9px] font-bold text-foreground tabular-nums">{k.value}</div>
            </div>
          ))}
        </div>
        <div className="flex-[1.5] rounded-md border border-border/40 bg-background/40 p-1 flex items-end">
          <svg viewBox="0 0 40 20" className="w-full h-full text-primary">
            <line x1="5" y1="18" x2="35" y2="18" stroke="currentColor" className="opacity-10" />
            <rect x="7" y="10" width="4" height="8" className="fill-primary/60" />
            <rect x="14" y="6" width="4" height="12" className="fill-primary/80" />
            <rect x="21" y="12" width="4" height="6" className="fill-primary/40" />
            <rect x="28" y="4" width="4" height="14" className="fill-primary" />
          </svg>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full flex-shrink-0 mb-space-3">
      {type === "summary" && renderSummary()}
      {type === "health" && renderHealth()}
      {type === "explain" && renderExplain()}
      {type === "recommendations" && renderRecommendations()}
      {type === "quality" && renderQuality()}
      {type === "dashboard" && renderDashboard()}
    </div>
  );
}
export default FeatureIllustration;
