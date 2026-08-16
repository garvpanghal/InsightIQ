"use client";

import * as React from "react";
import { motion } from "framer-motion";

/** Demo-only health ring for the landing page mockup.
 *
 * Classic progress-ring structure: a single full background track and a single
 * progress arc, sharing the same center, radius, and stroke width. The gray
 * track is only visible in the unfilled gap (~6% at a score of 94), so the
 * ring reads as ~94% filled without a second, outer circle.
 */
export function DemoHealthScore({
  score = 94,
  size = 64,
  strokeWidth = 7,
}: {
  score?: number;
  size?: number;
  strokeWidth?: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, score)) / 100;
  const offset = circumference * (1 - pct);

  return (
    <div className="relative inline-flex items-center justify-center text-emerald-500">
      <svg width={size} height={size} className="-rotate-90">
        {/* Background track — one full circle, same center/radius/stroke. */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-muted"
          strokeWidth={strokeWidth}
        />
        {/* Progress arc — same center/radius/stroke, drawn over the track. */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-[12px] font-bold text-foreground">
        {Math.round(score)}
      </span>
    </div>
  );
}
