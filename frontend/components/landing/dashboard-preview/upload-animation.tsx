"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Loader2, CheckCircle2, ShieldAlert, Sparkles, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";

interface UploadAnimationProps {
  status: "idle" | "uploading" | "analyzing" | "generating" | "ready";
}

export function UploadAnimation({ status }: UploadAnimationProps) {
  if (status === "idle" || status === "ready") return null;

  const steps = [
    { key: "uploading", label: "Uploading Dataset" },
    { key: "analyzing", label: "AI Profiling & Validation" },
    { key: "generating", label: "Generating Insights" },
  ];

  const getStepStatus = (stepKey: string) => {
    const order = ["uploading", "analyzing", "generating", "ready"];
    const currentIdx = order.indexOf(status);
    const stepIdx = order.indexOf(stepKey);

    if (currentIdx > stepIdx) return "completed";
    if (currentIdx === stepIdx) return "active";
    return "pending";
  };

  return (
    <div className="absolute inset-0 bg-background/50 backdrop-blur-md z-25 flex items-center justify-center p-space-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="w-full max-w-sm rounded-xl border border-border bg-card p-space-6 shadow-xl text-left flex flex-col gap-space-4"
      >
        <div className="flex items-center gap-space-3 border-b border-border/60 pb-space-3">
          <LayoutGrid className="h-5 w-5 text-primary animate-pulse" />
          <span className="text-xs font-bold text-foreground uppercase tracking-wider">
            Data Stream Diagnostic
          </span>
        </div>

        <div className="space-y-space-3.5">
          {steps.map((step) => {
            const stepStatus = getStepStatus(step.key);

            return (
              <div key={step.key} className="flex items-center justify-between gap-space-3">
                <div className="flex items-center gap-space-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full border">
                    {stepStatus === "completed" && (
                      <CheckCircle2 className="h-4 w-4 text-success fill-success/10" />
                    )}
                    {stepStatus === "active" && (
                      <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />
                    )}
                    {stepStatus === "pending" && (
                      <span className="text-[10px] text-muted-foreground font-semibold font-mono">
                        {steps.indexOf(step) + 1}
                      </span>
                    )}
                  </div>
                  <span
                    className={cn(
                      "text-xs font-semibold",
                      stepStatus === "active" && "text-foreground",
                      stepStatus === "completed" && "text-muted-foreground",
                      stepStatus === "pending" && "text-muted-foreground/60"
                    )}
                  >
                    {step.label}
                  </span>
                </div>
                {stepStatus === "active" && (
                  <span className="text-[9px] font-bold text-primary animate-pulse uppercase">
                    Processing
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1 bg-secondary rounded-full overflow-hidden mt-space-2">
          <div
            className="h-full bg-primary transition-all duration-normal ease-out"
            style={{
              width: 
                status === "uploading" ? "33%" : 
                status === "analyzing" ? "66%" : 
                status === "generating" ? "90%" : "0%"
            }}
          />
        </div>
      </motion.div>
    </div>
  );
}
export default UploadAnimation;
