"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Loader2, Play } from "lucide-react";
import { cn } from "@/lib/utils";

interface AnalysisStageProps {
  completedStepsIndex: number;
}

export function AnalysisStage({ completedStepsIndex }: AnalysisStageProps) {
  const steps = [
    { label: "Profiling dataset" },
    { label: "Detecting column types" },
    { label: "Calculating KPIs" },
    { label: "Finding anomalies" },
    { label: "Building charts" },
    { label: "Generating Executive Summary" },
  ];

  return (
    <div className="w-full max-w-sm mx-auto p-space-5 rounded-xl border border-border/60 bg-card/60 shadow-sm flex flex-col gap-space-4 select-none text-left">
      <div className="flex items-center gap-space-3 border-b border-border/40 pb-space-3">
        <Play className="h-4 w-4 text-primary animate-pulse" />
        <span className="text-xs font-bold text-foreground uppercase tracking-wider">
          AI Profiling Engine
        </span>
      </div>

      <div className="space-y-space-3">
        {steps.map((step, idx) => {
          const isCompleted = completedStepsIndex > idx;
          const isActive = completedStepsIndex === idx;
          const isPending = completedStepsIndex < idx;

          return (
            <div key={idx} className="flex items-center justify-between gap-space-2">
              <div className="flex items-center gap-space-3">
                <div className="flex h-6 w-6 items-center justify-center rounded-full border border-border">
                  {isCompleted && (
                    <CheckCircle2 className="h-4 w-4 text-success fill-success/10 animate-scale-in" />
                  )}
                  {isActive && (
                    <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />
                  )}
                  {isPending && (
                    <span className="text-[10px] text-muted-foreground/60 font-semibold font-mono">
                      {idx + 1}
                    </span>
                  )}
                </div>
                <span
                  className={cn(
                    "text-xs font-semibold transition-colors duration-fast",
                    isCompleted && "text-muted-foreground",
                    isActive && "text-foreground",
                    isPending && "text-muted-foreground/50"
                  )}
                >
                  {step.label}
                </span>
              </div>
              {isActive && (
                <span className="text-[9px] font-bold text-primary animate-pulse uppercase tracking-wider">
                  Analyzing
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
export default AnalysisStage;
