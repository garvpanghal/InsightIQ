"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { UploadCloud, Cpu, LayoutGrid, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface StepItem {
  number: string;
  title: string;
  caption: string;
  icon: React.ReactNode;
  illustration: React.ReactNode;
}

export function HowItWorks() {
  const steps: StepItem[] = [
    {
      number: "01",
      title: "Upload Dataset",
      caption: "Upload any CSV or Excel spreadsheet.",
      icon: <UploadCloud className="h-5 w-5" />,
      illustration: (
        <div className="w-full h-28 bg-card/40 border border-border/50 rounded-lg p-space-3 flex flex-col justify-center items-center gap-space-3 text-center">
          <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
            <UploadCloud className="h-6 w-6" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-bold text-foreground">sales_data.csv</span>
            <span className="text-[9px] text-muted-foreground">CSV Spreadsheet · 1.4 MB</span>
          </div>
        </div>
      ),
    },
    {
      number: "02",
      title: "AI Analysis",
      caption: "AI profiles data, detects types, and calculates metrics.",
      icon: <Cpu className="h-5 w-5" />,
      illustration: (
        <div className="w-full h-28 bg-card/40 border border-border/50 rounded-lg p-space-3 flex flex-col justify-between text-left">
          <div className="flex items-center justify-between border-b border-border/40 pb-space-1.5 mb-space-1.5">
            <span className="text-[9px] font-bold text-foreground flex items-center gap-space-3">
              <Cpu className="h-3 w-3 text-primary" /> Analysis Active
            </span>
            <span className="text-[7px] font-bold px-1.5 py-0.5 rounded-full bg-primary/15 text-primary animate-pulse">
              Running
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-space-2.5 gap-y-1.5">
            {[
              { label: "Profiling", status: "Done" },
              { label: "Data Quality", status: "Active" },
              { label: "Statistics", status: "Pending" },
              { label: "Pattern Detection", status: "Pending" },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between border rounded px-2 py-1.5 bg-background/50">
                <span className="text-[8px] font-medium text-muted-foreground truncate">{item.label}</span>
                <span className={cn(
                  "text-[7px] font-bold px-1 rounded",
                  item.status === "Done" && "bg-success/15 text-success",
                  item.status === "Active" && "bg-primary/15 text-primary animate-pulse",
                  item.status === "Pending" && "bg-muted text-muted-foreground"
                )}>{item.status}</span>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      number: "03",
      title: "Interactive Dashboard",
      caption: "Explore interactive charts and metrics instantly.",
      icon: <LayoutGrid className="h-5 w-5" />,
      illustration: (
        <div className="w-full h-28 bg-card/40 border border-border/50 rounded-lg p-space-3 flex flex-col justify-between text-left">
          <div className="flex items-center justify-between border-b border-border/40 pb-1 mb-1">
            <span className="text-[8px] font-bold text-foreground">Interactive Dashboard</span>
            <div className="h-7 w-7 relative flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="12" cy="12" r="9" className="stroke-muted" strokeWidth="1.5" fill="none" />
                <circle cx="12" cy="12" r="9" className="stroke-success" strokeWidth="2.5" fill="none" strokeDasharray="56" strokeDashoffset="5" />
              </svg>
              <span className="absolute text-[7px] font-bold text-foreground">94</span>
            </div>
          </div>
          {/* Main row: KPI column ~40%, chart ~60%, both centered vertically so
              the preview reads like a miniature dashboard. */}
          <div className="flex gap-space-3 flex-1 items-center">
            {/* KPI stack — full-width cards fill the 40% column. */}
            <div className="flex flex-col justify-center gap-1 flex-1 min-w-0">
              <div className="w-full border rounded px-2 py-1 bg-background/50 text-[8px] font-bold">$2.4M</div>
              <div className="w-full border rounded px-2 py-1 bg-background/50 text-[8px] font-bold">14,230</div>
            </div>
            {/* Chart — sized as part of the dashboard, with breathing room from
                the card's right edge. */}
            <div className="flex-[1.5] border rounded bg-background/50 p-1 mr-1 flex items-end h-14">
              <svg viewBox="0 0 30 15" className="w-full h-full text-primary">
                <rect x="2" y="5" width="4" height="10" className="fill-primary/60" />
                <rect x="9" y="2" width="4" height="13" className="fill-primary/80" />
                <rect x="16" y="8" width="4" height="7" className="fill-primary/40" />
                <rect x="23" y="0" width="4" height="15" className="fill-primary" />
              </svg>
            </div>
          </div>
        </div>
      ),
    },
    {
      number: "04",
      title: "Business Insights",
      caption: "Receive executive summaries and recommendations.",
      icon: <Sparkles className="h-5 w-5" />,
      illustration: (
        <div className="w-full h-28 bg-card/40 border border-border/50 rounded-lg p-space-3 flex flex-col justify-between text-left overflow-hidden relative">
          <div className="flex items-center gap-space-3 border-b border-border/40 pb-0.5 mb-1">
            <Sparkles className="h-2.5 w-2.5 text-primary" />
            <span className="text-[8px] font-bold text-foreground">AI Report Summary</span>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-[8px] text-muted-foreground border rounded px-2 py-1 bg-primary/5 border-primary/20">
              <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
              <span className="truncate">Revenue grew 18% YoY driven by Q2 Tech.</span>
            </div>
            <div className="flex items-center gap-1.5 text-[8px] text-muted-foreground border rounded px-2 py-1 bg-success/5 border-success/20">
              <span className="h-1.5 w-1.5 rounded-full bg-success shrink-0" />
              <span className="truncate">Reduce missing Customer_ID records.</span>
            </div>
            <div className="flex items-center gap-1.5 text-[8px] text-muted-foreground border rounded px-2 py-1 bg-amber-500/5 border-amber-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
              <span className="truncate">APAC margins improved 4.2% QoQ.</span>
            </div>
          </div>
        </div>
      ),
    },
  ];

  const headerVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
    },
  };

  const containerVariants = {
    hidden: {},
    visible: {
      transition: { staggerChildren: 0.1 },
    },
  };

  const stepVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
    },
  };

  return (
    <section id="how-it-works" className="relative py-space-16 lg:py-space-24 border-t border-border/40 overflow-hidden bg-backgroundAlternate">
      <div className="absolute left-1/2 top-0 -translate-x-1/2 h-[350px] w-[700px] rounded-full bg-primary/5 blur-[100px] opacity-10 pointer-events-none" />

      <div className="container relative px-space-4 sm:px-space-6 flex flex-col items-center">
        {/* Header */}
        <motion.div
          variants={headerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="mx-auto max-w-3xl text-center flex flex-col items-center mb-space-12 lg:mb-space-16"
        >
          <h2 className="text-h2 font-semibold tracking-tight text-foreground">
            From Spreadsheet to Business Intelligence
          </h2>
          <p className="mt-space-4 text-base text-muted-foreground max-w-2xl leading-relaxed">
            InsightIQ automatically transforms raw CSV and Excel files into interactive dashboards and AI-powered insights in just a few simple steps.
          </p>
        </motion.div>

        {/* Timeline Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-space-8 lg:gap-space-6 w-full relative"
        >
          {/* Desktop Timeline connector line — links the step-number badges.
              Badge center sits at 112px (illustration) + 20px (mb) + 18px
              (half of the 36px badge) = 150px from the grid's top. */}
          <div className="hidden lg:block absolute top-[150px] left-[12%] right-[12%] h-[1px] bg-border/60 z-0" />

          {steps.map((step, idx) => (
            <motion.div
              key={step.number}
              variants={stepVariants}
              className="flex flex-col items-center text-center relative z-10"
            >
              {/* Top Illustration Box */}
              <div className="w-full max-w-[240px] mb-space-5 transition-transform duration-normal ease-out hover:-translate-y-1">
                {step.illustration}
              </div>

              {/* Number Circle Badge */}
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-background text-xs font-bold font-mono text-primary shadow-xs mb-space-4 z-10 relative">
                {step.number}
              </div>

              {/* Step Title & Caption */}
              <h3 className="text-sm font-bold text-foreground mb-space-1 tracking-tight">
                {step.title}
              </h3>
              <p className="text-xs text-muted-foreground max-w-[200px] leading-relaxed">
                {step.caption}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
export default HowItWorks;
