"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  DollarSign, 
  ShoppingBag, 
  Percent, 
  Users, 
  FileSpreadsheet, 
  Sparkles,
  ShieldAlert,
  Rocket,
  CheckCircle2
} from "lucide-react";
import { KpiCard } from "../dashboard-preview/kpi-card";
import { PreviewChart } from "../dashboard-preview/preview-chart";
import { ExecutiveSummaryPreview } from "../dashboard-preview/executive-summary-preview";
import { AiSummaryPreview } from "../dashboard-preview/ai-summary-preview";
import { DemoHealthScore } from "./health-score";

interface AiStageProps {
  revealLevel: number; // 1 = Executive Summary, 2 = AI Recommendations, 3 = Health Score Highlight, 4 = Explain Chart Popover
}

export function AiStage({ revealLevel }: AiStageProps) {
  const kpis = [
    { label: "Revenue", value: "$2.4M", change: "+18%", isPositive: true, icon: <DollarSign className="h-4 w-4" /> },
    { label: "Orders", value: "14,230", change: "+9%", isPositive: true, icon: <ShoppingBag className="h-4 w-4" /> },
    { label: "Profit Margin", value: "28.4%", change: "+4%", isPositive: true, icon: <Percent className="h-4 w-4" /> },
    { label: "Customers", value: "9,120", change: "+12%", isPositive: true, icon: <Users className="h-4 w-4" /> },
  ];

  const chartData = {
    title: "Monthly Revenue (2025)",
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    values: [62000, 78000, 94000, 89000, 105000, 120000, 115000, 98000, 110000, 125000, 138000, 150000],
  };

  const secondaryChartData = {
    title: "Sales by Region",
    labels: ["North America", "Europe", "APAC", "LATAM"],
    values: [45, 25, 20, 10],
  };

  const overviewText = "Revenue grew 18% with Electronics leading. North America remains strongest market. APAC margins declined 4.2%.";

  const execSections = [
    {
      key: "key_findings",
      title: "Key Findings",
      tone: "text-primary",
      icon: <Sparkles className="h-3.5 w-3.5" />,
      items: [
        "Revenue grew 18% YoY, peaking in Q2.",
        "North America drives 45% of total sales.",
      ],
    },
    {
      key: "risks",
      title: "Risks & Diagnostics",
      tone: "text-red-500",
      icon: <ShieldAlert className="h-3.5 w-3.5" />,
      items: [
        "APAC profit margin dipped 4.2% QoQ.",
        "Customer_ID has 0.15% missing entries.",
      ],
    },
  ];

  const aiInsights = [
    "Revenue concentrated in Electronics.",
    "Average order value increased.",
    "23% of missing values found in Customer_ID.",
    "Recommend investigating APAC margins.",
  ];

  return (
    <div className="w-full flex flex-col gap-space-4 select-none text-left">

      {/* Header Row */}
      <div className="flex items-center justify-between border-b border-border/60 pb-space-3">
        <div className="flex items-center gap-space-3 min-w-0">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <FileSpreadsheet className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-bold text-foreground truncate tracking-tight">
              Sales_Analytics_2025.xlsx
            </h4>
            <p className="text-[9px] text-muted-foreground mt-0.5">Local workspace sandbox</p>
          </div>
        </div>

        {/* Health Score + Analysis Complete badge */}
        <div className="flex items-center gap-space-3 shrink-0">
          {revealLevel === 4 && (
            <motion.div
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              className="hidden sm:inline-flex items-center gap-space-2 rounded-full bg-success/15 px-space-3 py-1.5 border border-success/35 text-[9px] font-bold text-success animate-pulse"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span className="leading-none">Analysis Complete</span>
            </motion.div>
          )}

          {/* Progress ring rendered directly — no outer ring/highlight wrapper */}
          <DemoHealthScore score={94} size={64} strokeWidth={7} />
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-space-3">
        {kpis.map((kpi) => (
          <KpiCard
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
            change={kpi.change}
            isPositive={kpi.isPositive}
            icon={kpi.icon}
          />
        ))}
      </div>

      {/* Main split grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-space-4 items-stretch">

        {/* Left column: SVG Charts with potential popover overlay */}
        <div className="flex flex-col justify-between gap-space-4 relative">
          
          <div className="rounded-xl border border-border/60 p-space-3 bg-background/50 shadow-xs relative hover:border-primary/20 transition-all">
            <PreviewChart type="bar" data={chartData} />

            {/* Explain Chart Overlay Popup */}
            <AnimatePresence>
              {revealLevel >= 4 && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="absolute bottom-space-3 left-space-4 right-space-4 bg-primary/10 border border-primary/20 backdrop-blur-md rounded-lg px-space-3 pt-space-2 pb-space-1.5 text-left shadow-lg"
                >
                  <div className="flex items-center gap-space-3 text-[8px] font-bold text-primary mb-1 uppercase tracking-wider">
                    <Sparkles className="h-2.5 w-2.5 animate-pulse" />
                    <span>Explain Chart Analysis</span>
                  </div>
                  <p className="text-[9px] text-foreground leading-snug font-medium">
                    Outlier peak in Q2 — revenue spiked 38% driven by Electronics demand.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="rounded-xl border border-border/60 p-space-3 bg-background/50 shadow-xs hover:border-primary/20 transition-all">
            <PreviewChart type="donut" data={secondaryChartData} />
          </div>
        </div>

        {/* Right column: AI details */}
        <div className="flex flex-col justify-between gap-space-4">
          {/* Executive Summary card */}
          {revealLevel >= 1 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <ExecutiveSummaryPreview
                qualityStatus="Excellent"
                records="24,520"
                variables="12"
                qualityScore={94}
                overviewText={overviewText}
                sections={execSections}
              />
            </motion.div>
          )}

          {/* AI recommendations card */}
          {revealLevel >= 2 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <AiSummaryPreview
                insights={aiInsights}
                visible={revealLevel >= 2}
              />
            </motion.div>
          )}
        </div>

      </div>

    </div>
  );
}
export default AiStage;
