"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  DollarSign, 
  ShoppingBag, 
  Percent, 
  Users, 
  TrendingUp, 
  FileSpreadsheet, 
  CheckCircle2,
  Sparkles,
  ShieldAlert,
  Rocket
} from "lucide-react";
import { DatasetItem } from "../sample-datasets";
import { KpiCard } from "./kpi-card";
import { PreviewChart } from "./preview-chart";
import { ExecutiveSummaryPreview } from "./executive-summary-preview";
import { AiSummaryPreview } from "./ai-summary-preview";
import { UploadAnimation } from "./upload-animation";
import { CircularScore } from "@/components/dashboard/circular-score";

interface DashboardPreviewProps {
  dataset?: DatasetItem;
  status: "idle" | "uploading" | "analyzing" | "generating" | "ready";
}

export function DashboardPreview({ dataset, status }: DashboardPreviewProps) {
  const isLoading = status === "uploading" || status === "analyzing" || status === "generating";
  const isIdle = status === "idle";
  const isReady = status === "ready";

  // Compute dataset-specific KPIs dynamically
  const getKpis = (dsId: string) => {
    switch (dsId) {
      case "sales":
        return [
          { label: "Revenue", value: "$2.4M", change: "+18%", isPositive: true, icon: <DollarSign className="h-4 w-4" /> },
          { label: "Orders", value: "14,230", change: "+9%", isPositive: true, icon: <ShoppingBag className="h-4 w-4" /> },
          { label: "Profit Margin", value: "28.4%", change: "+4%", isPositive: true, icon: <Percent className="h-4 w-4" /> },
          { label: "Customers", value: "9,120", change: "+12%", isPositive: true, icon: <Users className="h-4 w-4" /> },
        ];
      case "churn":
        return [
          { label: "Active Users", value: "8,450", change: "-2%", isPositive: false, icon: <Users className="h-4 w-4" /> },
          { label: "Churn Rate", value: "14.2%", change: "+1.5%", isPositive: false, icon: <TrendingUp className="h-4 w-4" /> },
          { label: "Support Tickets", value: "1,120", change: "+24%", isPositive: false, icon: <ShieldAlert className="h-4 w-4" /> },
          { label: "Retained Value", value: "$640K", change: "+5%", isPositive: true, icon: <DollarSign className="h-4 w-4" /> },
        ];
      case "marketing":
        return [
          { label: "Conversions", value: "15,310", change: "+28%", isPositive: true, icon: <CheckCircle2 className="h-4 w-4" /> },
          { label: "ROAS", value: "3.8x", change: "+14%", isPositive: true, icon: <TrendingUp className="h-4 w-4" /> },
          { label: "Ad Spend", value: "$45K", change: "+5%", isPositive: true, icon: <DollarSign className="h-4 w-4" /> },
          { label: "Click-Through", value: "2.4%", change: "+8%", isPositive: true, icon: <Percent className="h-4 w-4" /> },
        ];
      case "retail":
        return [
          { label: "Stock Levels", value: "32,100", change: "-4%", isPositive: false, icon: <ShoppingBag className="h-4 w-4" /> },
          { label: "Stockout Rate", value: "5.6%", change: "-12%", isPositive: true, icon: <TrendingUp className="h-4 w-4" /> },
          { label: "Reorder Alerts", value: "42", change: "+15%", isPositive: false, icon: <ShieldAlert className="h-4 w-4" /> },
          { label: "Turnover Rate", value: "4.8x", change: "+20%", isPositive: true, icon: <Percent className="h-4 w-4" /> },
        ];
      default:
        return [];
    }
  };

  // Compute dataset-specific executive sections with shortened, scan-friendly sentences
  const getExecutiveSections = (dsId: string) => {
    switch (dsId) {
      case "sales":
        return [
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
          {
            key: "opportunities",
            title: "Opportunities",
            tone: "text-emerald-500",
            icon: <Rocket className="h-3.5 w-3.5" />,
            items: [
              "Scale Electronics promotions in Europe.",
            ],
          },
        ];
      case "churn":
        return [
          {
            key: "key_findings",
            title: "Key Findings",
            tone: "text-primary",
            icon: <Sparkles className="h-3.5 w-3.5" />,
            items: [
              "Average tenure remains stable at 32.4 months.",
              "Auto-pay users show 65% higher retention.",
            ],
          },
          {
            key: "risks",
            title: "Risks & Diagnostics",
            tone: "text-red-500",
            icon: <ShieldAlert className="h-3.5 w-3.5" />,
            items: [
              "Fiber Optic plan churn spiked to 22.5%.",
              "Ticket frequency correlates with churn risk.",
            ],
          },
          {
            key: "opportunities",
            title: "Opportunities",
            tone: "text-emerald-500",
            icon: <Rocket className="h-3.5 w-3.5" />,
            items: [
              "Target monthly users with contract upgrades.",
            ],
          },
        ];
      case "marketing":
        return [
          {
            key: "key_findings",
            title: "Key Findings",
            tone: "text-primary",
            icon: <Sparkles className="h-3.5 w-3.5" />,
            items: [
              "Conversions jumped 28% to 15,310 units.",
              "Paid Search leads channel performance.",
            ],
          },
          {
            key: "risks",
            title: "Risks & Diagnostics",
            tone: "text-red-500",
            icon: <ShieldAlert className="h-3.5 w-3.5" />,
            items: [
              "CTR showed high volatility in late June.",
              "Cost_Per_Click has minor anomalies.",
            ],
          },
          {
            key: "opportunities",
            title: "Opportunities",
            tone: "text-emerald-500",
            icon: <Rocket className="h-3.5 w-3.5" />,
            items: [
              "Shift budget from affiliates to search.",
            ],
          },
        ];
      case "retail":
        return [
          {
            key: "key_findings",
            title: "Key Findings",
            tone: "text-primary",
            icon: <Sparkles className="h-3.5 w-3.5" />,
            items: [
              "Inventory turnover rate rose 20% to 4.8x.",
              "Stockout rates fell 12% across core lines.",
            ],
          },
          {
            key: "risks",
            title: "Risks & Diagnostics",
            tone: "text-red-500",
            icon: <ShieldAlert className="h-3.5 w-3.5" />,
            items: [
              "Winter Apparel remains overstocked in West.",
              "Supplier lead times contain missing values.",
            ],
          },
          {
            key: "opportunities",
            title: "Opportunities",
            tone: "text-emerald-500",
            icon: <Rocket className="h-3.5 w-3.5" />,
            items: [
              "Automate electronics reorder trigger points.",
            ],
          },
        ];
      default:
        return [];
    }
  };

  const getOverview = (dsId: string) => {
    switch (dsId) {
      case "sales":
        return "Revenue grew 18% with Electronics leading. North America remains strongest market. APAC margins declined 4.2%.";
      case "churn":
        return "Overall user retention is stable. Churn peaked in Fiber Optic plans. Support frequency strongly correlates with churn risk.";
      case "marketing":
        return "Q2 campaigns yielded a solid 3.8x ROAS. Paid Search and Social Ads drive majority conversion velocity.";
      case "retail":
        return "Inventory turn rate holds healthy at 4.8x. Stockouts minimized. Seasonal winter apparel lines remain overstocked.";
      default:
        return "";
    }
  };

  const kpiList = dataset ? getKpis(dataset.id) : [];
  const execSections = dataset ? getExecutiveSections(dataset.id) : [];
  const overviewText = dataset ? getOverview(dataset.id) : "";

  return (
    <div className="w-full rounded-2xl border border-border/40 bg-zinc-50/80 dark:bg-zinc-900/50 backdrop-blur-md p-space-4 lg:p-space-5 shadow-2xl relative min-h-[510px] flex flex-col overflow-hidden group/board">
      
      {/* Interactive border-glow effect */}
      <div className="absolute inset-0 border border-primary/0 group-hover/board:border-primary/10 rounded-2xl transition-all duration-normal pointer-events-none" />

      {/* Loading & Analyzing Workflow Animation */}
      <AnimatePresence>
        {isLoading && <UploadAnimation status={status} />}
      </AnimatePresence>

      {/* Idle placeholder state */}
      {isIdle && (
        <div className="flex-1 flex flex-col items-center justify-center p-space-8 text-center min-h-[460px]">
          <div className="relative mb-space-4">
            <div className="absolute inset-0 bg-primary/10 rounded-full blur-md animate-pulse" />
            <div className="relative h-14 w-14 rounded-full border bg-card flex items-center justify-center text-primary">
              <Sparkles className="h-7 w-7" />
            </div>
          </div>
          <h3 className="text-base font-semibold text-foreground">Interactive AI Analyst Preview</h3>
          <p className="text-xs text-muted-foreground max-w-sm mt-space-2 leading-relaxed">
            Drag your file or select a sample dataset on the left to see the AI profile the columns, clean anomalies, and build this interactive dashboard.
          </p>
        </div>
      )}

      {/* Dashboard Preview Content */}
      {dataset && isReady && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col gap-space-4 flex-1"
        >
          {/* Header Row */}
          <div className="flex items-center justify-between border-b border-border/60 pb-space-3">
            <div className="flex items-center gap-space-3">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
                <FileSpreadsheet className="h-4 w-4" />
              </div>
              <div className="text-left">
                <h4 className="text-sm font-semibold text-foreground truncate max-w-[150px] sm:max-w-[200px] tracking-tight">
                  {dataset.fileName}
                </h4>
                <p className="text-[10px] text-muted-foreground mt-0.5">Local sandbox workspace</p>
              </div>
            </div>

            {/* Health Score Circular Integration - increased size slightly */}
            <div className="flex items-center gap-space-4">
              <div className="scale-[0.9] origin-right">
                <CircularScore
                  score={dataset.healthScore}
                  status={dataset.healthLevel}
                  size={72}
                  strokeWidth={6}
                />
              </div>
            </div>
          </div>

          {/* KPI Cards Row - increased card spacing */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-space-4">
            {kpiList.map((kpi) => (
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

          {/* Core Analytics Split Panel - balanced equally to widen the AI cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-space-4 lg:gap-space-5">

            {/* Left side: Charts */}
            <div className="flex flex-col gap-space-4 text-left">
              <div className="rounded-xl border border-border/60 p-space-4 bg-background/50 shadow-xs hover:border-primary/20 transition-all duration-normal">
                <PreviewChart type="bar" data={dataset.chartData} />
              </div>
              <div className="rounded-xl border border-border/60 p-space-4 bg-background/50 shadow-xs hover:border-primary/20 transition-all duration-normal">
                <PreviewChart type="donut" data={dataset.secondaryChartData} />
              </div>
            </div>

            {/* Right side: AI insights + Summary */}
            <div className="flex flex-col gap-space-4 text-left">
              {/* Executive Summary */}
              <ExecutiveSummaryPreview
                qualityStatus={dataset.healthLevel}
                records={dataset.stats.rows}
                variables={dataset.stats.cols}
                qualityScore={dataset.healthScore}
                overviewText={overviewText}
                sections={execSections}
              />

              {/* Glowing AI summary */}
              <AiSummaryPreview
                insights={dataset.insights}
                visible={isReady}
              />
            </div>

          </div>

        </motion.div>
      )}

    </div>
  );
}
export default DashboardPreview;
