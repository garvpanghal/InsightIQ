"use client";
import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  AlertCircle,
  Info,
  ChevronDown,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PlotlyChart } from "@/components/charts/plotly-chart";
import { cn } from "@/lib/utils";
import type { InsightCard as InsightCardType, InsightSeverity } from "@/lib/types";

const severityConfig: Record<
  InsightSeverity,
  { variant: "danger" | "warn" | "secondary"; icon: React.ReactNode; ring: string }
> = {
  High: { variant: "danger", icon: <AlertTriangle className="h-4 w-4" />, ring: "hover:ring-1 hover:ring-red-500/20" },
  Medium: { variant: "warn", icon: <AlertCircle className="h-4 w-4" />, ring: "hover:ring-1 hover:ring-amber-500/20" },
  Low: { variant: "secondary", icon: <Info className="h-4 w-4" />, ring: "hover:ring-1 hover:ring-border" },
};

const categoryLabels: Record<string, string> = {
  outliers: "Outliers",
  correlation: "Correlation",
  skew: "Distribution",
  missing: "Missing Data",
  duplicates: "Duplicates",
  rare_categories: "Rare Categories",
  time_series: "Time Series",
  constant_columns: "Constant Columns",
  suspicious_records: "Suspicious Records",
};

export function InsightCard({
  insight,
  defaultOpen = false,
  datasetId,
}: {
  insight: InsightCardType;
  defaultOpen?: boolean;
  datasetId?: string;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  const cfg = severityConfig[insight.severity];

  return (
    <Card className={cn("transition-all", cfg.ring)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full text-left"
        aria-expanded={open}
      >
        <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className={cn("mt-0.5 shrink-0", cfg.variant === "danger" ? "text-red-500" : cfg.variant === "warn" ? "text-amber-500" : "text-muted-foreground")}>
              {cfg.icon}
            </span>
            <div className="min-w-0">
              <CardTitle className="text-sm font-medium leading-snug">{insight.title}</CardTitle>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <Badge variant={cfg.variant}>{insight.severity}</Badge>
                <Badge variant="outline">{categoryLabels[insight.category] ?? insight.category}</Badge>
              </div>
            </div>
          </div>
          <ChevronDown
            className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
          />
        </CardHeader>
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
            <CardContent className="pt-0 space-y-4">
              <p className="text-sm text-muted-foreground">{insight.explanation}</p>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border bg-muted/40 p-3">
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <Sparkles className="h-3.5 w-3.5" />
                    Why it matters
                  </div>
                  <p className="text-sm">{insight.why_it_matters}</p>
                </div>
                <div className="rounded-lg border bg-muted/40 p-3">
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <Lightbulb className="h-3.5 w-3.5" />
                    Suggested action
                  </div>
                  <p className="text-sm">{insight.suggested_action}</p>
                </div>
              </div>

              {insight.chart && (
                <div className="rounded-lg border p-3 pt-4">
                  <PlotlyChart spec={insight.chart} height={280} datasetId={datasetId} />
                </div>
              )}
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
