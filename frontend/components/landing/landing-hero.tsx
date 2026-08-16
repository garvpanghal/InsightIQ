"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Sparkles, Shield, Database } from "lucide-react";
import { UploadCard } from "./upload-card";
import { SampleDatasets, DatasetItem, SAMPLE_DATASETS } from "./sample-datasets";
import { DashboardPreview } from "./dashboard-preview/dashboard-preview";

export function LandingHero() {
  const [status, setStatus] = React.useState<"idle" | "uploading" | "analyzing" | "generating" | "ready" | "error">("idle");
  const [selectedDataset, setSelectedDataset] = React.useState<DatasetItem | undefined>(undefined);
  const [fileName, setFileName] = React.useState<string>("");
  const timerRefs = React.useRef<NodeJS.Timeout[]>([]);

  const clearAllTimers = () => {
    timerRefs.current.forEach((t) => clearTimeout(t));
    timerRefs.current = [];
  };

  const triggerWorkflow = (dataset: DatasetItem, isAutoLoad = false) => {
    clearAllTimers();
    setStatus("uploading");
    setSelectedDataset(dataset);
    setFileName(dataset.fileName);

    // Timeline durations (total ~ 1.8s)
    const t1 = setTimeout(() => {
      setStatus("analyzing");
    }, 600);

    const t2 = setTimeout(() => {
      setStatus("generating");
    }, 1200);

    const t3 = setTimeout(() => {
      setStatus("ready");
    }, 1850);

    timerRefs.current.push(t1, t2, t3);
  };

  // Trigger auto-load animation once on page mount
  React.useEffect(() => {
    const defaultDataset = SAMPLE_DATASETS[0]; // Sales Analytics
    triggerWorkflow(defaultDataset, true);

    return () => clearAllTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFileDrop = (file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "csv" && ext !== "xlsx" && ext !== "xls") {
      clearAllTimers();
      setStatus("error");
      setFileName(file.name);
      setSelectedDataset(undefined);
      return;
    }

    const templateDataset = SAMPLE_DATASETS[0];
    const customizedDataset: DatasetItem = {
      ...templateDataset,
      fileName: file.name,
      name: file.name.split(".")[0],
    };

    triggerWorkflow(customizedDataset);
  };

  const handleSelectSample = (dataset: DatasetItem) => {
    triggerWorkflow(dataset);
  };

  const handleReset = () => {
    clearAllTimers();
    setStatus("idle");
    setSelectedDataset(undefined);
    setFileName("");
  };

  const leftColumnVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.6,
        ease: [0.16, 1, 0.3, 1],
        staggerChildren: 0.08,
      },
    },
  };

  const rightColumnVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.6,
        ease: [0.16, 1, 0.3, 1],
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.16, 1, 0.3, 1],
      },
    },
  };

  return (
    <section id="hero" className="relative overflow-hidden bg-background text-foreground min-h-[calc(100vh-4rem)] flex items-center py-space-12 lg:py-space-16">
      {/* Background decoration */}
      <div className="absolute inset-0 grid-bg fade-mask-b opacity-[0.18] pointer-events-none" />
      <div className="absolute left-1/2 top-0 -translate-x-1/2 h-[500px] w-[900px] rounded-full bg-primary/10 blur-[120px] opacity-30 pointer-events-none" />

      <div className="container relative px-space-4 sm:px-space-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-12 lg:gap-space-16 items-center">
          
          {/* Left Column: Heading, description, and upload flow */}
          <motion.div
            variants={leftColumnVariants}
            initial="hidden"
            animate="visible"
            className="lg:col-span-5 flex flex-col text-left max-w-xl"
          >
            {/* Sparkle Badge */}
            <motion.div
              variants={itemVariants}
              className="inline-flex self-start items-center gap-space-3 rounded-full border border-primary/20 bg-primary/5 px-space-3 py-space-1 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Data Analyst Sandbox</span>
            </motion.div>

            {/* Headline - communicators capabilities clearly */}
            <motion.h1
              variants={itemVariants}
              className="mt-space-4 text-display font-bold tracking-tight leading-[1.1] text-foreground"
            >
              Upload a Dataset.
              <br />
              Get <span className="gradient-text font-extrabold">AI Insights in Seconds.</span>
            </motion.h1>

            {/* Description - explains executive summaries, quality score, recommendations */}
            <motion.p
              variants={itemVariants}
              className="mt-space-3 text-base text-muted-foreground leading-relaxed max-w-lg"
            >
              Instantly profile your CSV or Excel spreadsheets. InsightIQ automatically cleans anomalies and generates interactive dashboards, executive summaries, business health scores, and AI-powered recommendations.
            </motion.p>

            {/* Upload Card Panel */}
            <motion.div variants={itemVariants} className="w-full mt-space-6">
              <UploadCard
                status={status === "ready" ? "success" : status === "error" ? "error" : status === "idle" ? "idle" : status}
                fileName={fileName}
                onFileDrop={handleFileDrop}
                onReset={handleReset}
              />
            </motion.div>

            {/* Sample Datasets Selector */}
            <motion.div variants={itemVariants} className="w-full mt-space-4">
              <SampleDatasets
                selectedId={selectedDataset?.id}
                onSelect={handleSelectSample}
                disabled={status === "uploading" || status === "analyzing" || status === "generating"}
              />
            </motion.div>

            {/* Micro Trust Badges */}
            <motion.div
              variants={itemVariants}
              className="flex flex-wrap items-center gap-space-4 border-t border-border/40 pt-space-4 mt-space-6 text-xs text-muted-foreground/80"
            >
              <span className="flex items-center gap-space-2 font-medium">
                <Shield className="h-3.5 w-3.5 text-primary/70" />
                No data leaves your device
              </span>
              <span className="flex items-center gap-space-2 font-medium">
                <Database className="h-3.5 w-3.5 text-primary/70" />
                Supports CSV, Excel
              </span>
            </motion.div>
          </motion.div>

          {/* Right Column: Premium Dashboard centerpiece */}
          <motion.div
            variants={rightColumnVariants}
            initial="hidden"
            animate="visible"
            className="lg:col-span-7 w-full"
          >
            {/* Dashboard Mockup Centerpiece */}
            <DashboardPreview
              dataset={selectedDataset}
              status={status === "error" ? "idle" : status}
            />
          </motion.div>

        </div>
      </div>
    </section>
  );
}
export default LandingHero;
