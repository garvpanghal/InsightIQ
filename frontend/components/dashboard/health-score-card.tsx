"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Sparkles, ShieldAlert, Lightbulb } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CircularScore, MiniScoreBar } from "@/components/dashboard/circular-score";
import { cn } from "@/lib/utils";
import type { HealthScoreResponse, ScoreStatus } from "@/lib/types";

const badgeVariant: Record<ScoreStatus, "success" | "default" | "warn" | "danger"> = {
  Excellent: "success",
  Good: "default",
  Fair: "warn",
  Poor: "danger",
};

export function HealthScoreCard({
  data,
  loading = false,
}: {
  data: HealthScoreResponse | null;
  loading?: boolean;
}) {
  const [open, setOpen] = React.useState(false);

  if (loading || !data) {
    return (
      <Card className="h-full border border-border/60 bg-card p-space-4 shadow-xs flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 py-space-3">
          <Skeleton className="h-[100px] w-[100px] rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-1.5 w-full" />
            <Skeleton className="h-1.5 w-full" />
            <Skeleton className="h-1.5 w-2/3" />
          </div>
        </div>
      </Card>
    );
  }

  const verdictMap: Record<ScoreStatus, string> = {
    Excellent: "Excellent dataset quality. No major structural or quality issues detected.",
    Good: "Good dataset quality. Some minor warnings or missing fields found.",
    Fair: "Fair dataset quality. Multiple data issues and warnings detected.",
    Poor: "Poor dataset quality. Significant errors, duplicates, or anomalies detected.",
  };

  return (
    <Card className="overflow-hidden border border-border/60 shadow-xs bg-card h-full flex flex-col justify-between">
      <CardHeader className="flex flex-row items-center justify-between py-2.5 px-space-4 border-b border-border/40 shrink-0">
        <CardTitle className="text-xs font-semibold text-foreground uppercase tracking-wider">Business Health Score</CardTitle>
        <Badge variant={badgeVariant[data.status]} className="text-[10px] px-2 py-0">{data.status}</Badge>
      </CardHeader>
      <CardContent className="px-space-4 py-space-3 flex-1 flex flex-col justify-between">
        <div className="space-y-space-3">
          
          {/* Main Content: Horizontal split */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-space-4">
            {/* Left: Circle Score (100px) */}
            <div className="shrink-0 flex justify-center">
              <CircularScore score={data.overall_score} status={data.status} size={100} label="/ 100" />
            </div>

            {/* Right: Sub-scores grid (5 columns) */}
            <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-3 gap-y-2">
              {data.sub_scores.map((s) => (
                <div key={s.key} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-[11px] font-semibold text-muted-foreground truncate">{s.label}</span>
                    <span className="text-xs font-bold tabular-nums text-foreground">{s.score}</span>
                  </div>
                  <MiniScoreBar score={s.score} status={s.status} />
                </div>
              ))}
            </div>
          </div>

          {/* AI Verdict (below circle and sub-scores) */}
          <div className="pt-space-2 border-t border-border/30">
            <p className="text-[11px] font-medium text-muted-foreground leading-normal">
              <Sparkles className="h-3 w-3 inline text-primary mr-1 animate-pulse" />
              <strong>AI Verdict:</strong> {verdictMap[data.status]}
            </p>
          </div>
        </div>

        {/* Accordion list */}
        <div>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="mt-3.5 flex w-full items-center justify-center gap-1 rounded border py-1 text-[10px] font-medium text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
            aria-expanded={open}
          >
            {open ? "Hide details" : "How was this calculated?"}
            <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} />
          </button>

          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="mt-2.5 grid grid-cols-1 md:grid-cols-3 gap-space-4 pt-2 border-t border-border/30 text-[10px]">
                  <div>
                    <div className="mb-0.5 flex items-center gap-1 font-semibold uppercase tracking-wide text-muted-foreground text-[9px]">
                      <Sparkles className="h-2.5 w-2.5 text-primary/80" />
                      Calculation
                    </div>
                    <p className="text-muted-foreground leading-normal">
                      Weighted average of Completeness (25%), Consistency (20%), Data Quality (20%), Reliability (20%), and Risk (15%).
                    </p>
                  </div>

                  {data.top_factors.length > 0 && (
                    <div className="md:border-l md:border-border/30 md:pl-space-3">
                      <div className="mb-1 flex items-center gap-1 font-semibold uppercase tracking-wide text-muted-foreground text-[9px]">
                        <ShieldAlert className="h-2.5 w-2.5 text-red-500/80" />
                        Deductions
                      </div>
                      <ul className="space-y-0.5">
                        {data.top_factors.map((f, i) => (
                          <li key={i} className="flex items-start justify-between gap-2 rounded border bg-muted/40 p-1 text-[9px]">
                            <span className="font-semibold text-foreground truncate max-w-[100px]">{f.label}</span>
                            <span className="shrink-0 font-mono text-[9px] font-bold text-red-500">
                              {f.impact}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {data.suggestions.length > 0 && (
                    <div className="md:border-l md:border-border/30 md:pl-space-3">
                      <div className="mb-0.5 flex items-center gap-1 font-semibold uppercase tracking-wide text-muted-foreground text-[9px]">
                        <Lightbulb className="h-2.5 w-2.5 text-amber-500/80" />
                        Suggestions
                      </div>
                      <ul className="space-y-0.5 text-muted-foreground leading-none">
                        {data.suggestions.map((s, i) => (
                          <li key={i} className="flex gap-1">
                            <span className="text-primary font-bold">•</span>
                            <span className="truncate max-w-[120px]">{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </CardContent>
    </Card>
  );
}
