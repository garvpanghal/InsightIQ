"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { DollarSign, ShoppingBag, Percent, Users, FileSpreadsheet, CheckCircle2 } from "lucide-react";
import { KpiCard } from "../dashboard-preview/kpi-card";
import { PreviewChart } from "../dashboard-preview/preview-chart";
import { DemoHealthScore } from "./health-score";

interface DashboardStageProps {
  revealIndex: number; // Controls staggering: 1 = KPIs, 2 = Charts, 3 = Score
}

export function DashboardStage({ revealIndex }: DashboardStageProps) {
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

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
      },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
  };

  return (
    <div className="w-full flex flex-col gap-space-4 select-none text-left">
      {/* Header bar */}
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

        {/* Health Score — demo ring, breathing room from the card's top-right */}
        <AnimatePresence>
          {revealIndex >= 3 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="shrink-0 ml-space-2"
            >
              <DemoHealthScore score={94} size={64} strokeWidth={7} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* KPI Cards Row */}
      {revealIndex >= 1 && (
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 lg:grid-cols-4 gap-space-3"
        >
          {kpis.map((kpi, idx) => (
            <motion.div key={kpi.label} variants={item}>
              <KpiCard
                label={kpi.label}
                value={kpi.value}
                change={kpi.change}
                isPositive={kpi.isPositive}
                icon={kpi.icon}
              />
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Charts Grid */}
      {revealIndex >= 2 && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-space-4"
        >
          <div className="rounded-xl border border-border/60 p-space-4 bg-background/30 shadow-xs hover:border-primary/20 transition-all duration-normal">
            <PreviewChart type="bar" data={chartData} />
          </div>
          <div className="rounded-xl border border-border/60 p-space-4 bg-background/30 shadow-xs hover:border-primary/20 transition-all duration-normal">
            <PreviewChart type="donut" data={secondaryChartData} />
          </div>
        </motion.div>
      )}
    </div>
  );
}
import { AnimatePresence } from "framer-motion";
export default DashboardStage;
