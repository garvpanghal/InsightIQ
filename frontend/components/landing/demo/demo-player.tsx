"use client";

import * as React from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import { UploadStage } from "./upload-stage";
import { AnalysisStage } from "./analysis-stage";
import { DashboardStage } from "./dashboard-stage";
import { AiStage } from "./ai-stage";
import { ReplayButton } from "./replay-button";

export function DemoPlayer() {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-100px" });

  const [stage, setStage] = React.useState<"idle" | "upload" | "analysis" | "dashboard" | "ai" | "complete">("idle");
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [analysisIndex, setAnalysisIndex] = React.useState(0);
  const [dashboardRevealIndex, setDashboardRevealIndex] = React.useState(1);
  const [aiRevealLevel, setAiRevealLevel] = React.useState(1);

  const timerRefs = React.useRef<NodeJS.Timeout[]>([]);
  const intervalRefs = React.useRef<NodeJS.Timeout[]>([]);

  const clearTimersAndIntervals = () => {
    timerRefs.current.forEach((t) => clearTimeout(t));
    intervalRefs.current.forEach((i) => clearInterval(i));
    timerRefs.current = [];
    intervalRefs.current = [];
  };

  const startWorkflow = () => {
    clearTimersAndIntervals();
    
    // 1. Initial State: Uploading
    setStage("upload");
    setUploadProgress(0);
    setAnalysisIndex(0);
    setDashboardRevealIndex(1);
    setAiRevealLevel(1);

    // Upload progress interval (~700ms)
    const uploadInterval = setInterval(() => {
      setUploadProgress((p) => {
        if (p >= 100) {
          clearInterval(uploadInterval);
          return 100;
        }
        return p + 10;
      });
    }, 70);
    intervalRefs.current.push(uploadInterval);

    // 2. Transition to Analysis (at 850ms)
    const tAnalysis = setTimeout(() => {
      setStage("analysis");
      const analysisInterval = setInterval(() => {
        setAnalysisIndex((idx) => {
          if (idx >= 6) {
            clearInterval(analysisInterval);
            return 6;
          }
          return idx + 1;
        });
      }, 240);
      intervalRefs.current.push(analysisInterval);
    }, 850);

    // 3. Transition to Dashboard (at 2400ms)
    const tDashboard = setTimeout(() => {
      setStage("dashboard");
      
      const tDash2 = setTimeout(() => {
        setDashboardRevealIndex(2);
      }, 400);
      
      const tDash3 = setTimeout(() => {
        setDashboardRevealIndex(3);
      }, 950);

      timerRefs.current.push(tDash2, tDash3);
    }, 2400);

    // 4. Transition to AI Insights (at 3700ms)
    const tAi = setTimeout(() => {
      setStage("ai");
      
      const tAi2 = setTimeout(() => {
        setAiRevealLevel(2);
      }, 550);
      
      const tAi3 = setTimeout(() => {
        setAiRevealLevel(3);
      }, 1100);

      const tAi4 = setTimeout(() => {
        setAiRevealLevel(4);
      }, 1650);

      timerRefs.current.push(tAi2, tAi3, tAi4);
    }, 3750);

    // 5. Complete stage (at 5900ms)
    const tComplete = setTimeout(() => {
      setStage("complete");
    }, 5900);

    timerRefs.current.push(tAnalysis, tDashboard, tAi, tComplete);
  };

  // Run automatically when the section enters viewport
  React.useEffect(() => {
    if (isInView && stage === "idle") {
      startWorkflow();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInView, stage]);

  // Cleanup on unmount
  React.useEffect(() => {
    return () => clearTimersAndIntervals();
  }, []);

  return (
    <div ref={containerRef} className="w-full flex flex-col gap-space-3 items-center">
      {/* Player Header controls */}
      <div className="w-full flex justify-between items-center border-b border-border/60 pb-space-3">
        <div className="flex gap-space-1.5 items-center">
          <span className="h-2 w-2 rounded-full bg-red-400/80" />
          <span className="h-2 w-2 rounded-full bg-yellow-400/80" />
          <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
          <span className="text-[10px] text-muted-foreground font-mono ml-space-1.5 truncate max-w-[140px] sm:max-w-none">
            insightiq.app/demo
          </span>
        </div>
        <ReplayButton 
          onClick={startWorkflow} 
          disabled={stage === "upload" || stage === "analysis"} 
        />
      </div>

      {/* Mockup Frame Container */}
      <div className="w-full rounded-2xl border border-border/70 bg-zinc-50/90 dark:bg-zinc-900/60 p-space-4 shadow-2xl relative min-h-[420px] flex items-center justify-center overflow-hidden transition-colors">
        
        {/* Stage 1: Upload */}
        {stage === "upload" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="w-full flex justify-center"
          >
            <UploadStage progress={uploadProgress} isCompleted={uploadProgress === 100} />
          </motion.div>
        )}

        {/* Stage 2: AI Analysis */}
        {stage === "analysis" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="w-full flex justify-center"
          >
            <AnalysisStage completedStepsIndex={analysisIndex} />
          </motion.div>
        )}

        {/* Stage 3: Dashboard Generation */}
        {stage === "dashboard" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="w-full"
          >
            <DashboardStage revealIndex={dashboardRevealIndex} />
          </motion.div>
        )}

        {/* Stage 4 & Complete: Progressive AI Insights */}
        {(stage === "ai" || stage === "complete") && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="w-full"
          >
            <AiStage revealLevel={stage === "complete" ? 4 : aiRevealLevel} />
          </motion.div>
        )}

      </div>
    </div>
  );
}
export default DemoPlayer;
