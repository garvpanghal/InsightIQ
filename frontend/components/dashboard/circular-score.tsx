"use client";
import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { ScoreStatus } from "@/lib/types";

const statusToneClass: Record<ScoreStatus, string> = {
  Excellent: "text-emerald-500",
  Good: "text-primary",
  Fair: "text-amber-500",
  Poor: "text-red-500",
};

/** Circular ring progress indicator, sized for the main Business Health Score. */
export function CircularScore({
  score,
  status,
  size = 140,
  strokeWidth = 10,
  label,
}: {
  score: number;
  status: ScoreStatus;
  size?: number;
  strokeWidth?: number;
  label?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, score)) / 100;
  const offset = circumference * (1 - pct);

  return (
    <div className={cn("relative inline-flex items-center justify-center", statusToneClass[status])}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          className="stroke-muted"
          fill="none"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          stroke="currentColor"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn(
          "font-mono text-foreground font-bold tracking-tight",
          size < 80 ? "text-xs" : "text-2xl"
        )}>
          {Math.round(score)}
        </span>
        {label && size >= 80 && (
          <span className="text-[9px] uppercase tracking-wider text-muted-foreground">{label}</span>
        )}
      </div>
    </div>
  );
}

/** Small horizontal bar-style progress indicator for sub-scores. */
export function MiniScoreBar({ score, status }: { score: number; status: ScoreStatus }) {
  const barColor: Record<ScoreStatus, string> = {
    Excellent: "bg-emerald-500",
    Good: "bg-primary",
    Fair: "bg-amber-500",
    Poor: "bg-red-500",
  };
  return (
    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
      <motion.div
        className={cn("h-full rounded-full", barColor[status])}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(100, score))}%` }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      />
    </div>
  );
}
