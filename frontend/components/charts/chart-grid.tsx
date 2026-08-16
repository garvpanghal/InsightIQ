"use client";
import * as React from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlotlyChart } from "./plotly-chart";
import { cn } from "@/lib/utils";
import type { ChartSpec, FilterMap } from "@/lib/types";

/** Responsive grid of Plotly charts with staggered fade-in animation.
 * `datasetId`/`filters` are optional — when provided, each chart gets an
 * "Explain" action (see PlotlyChart / ExplainChartButton).
 * `highlightChartId` briefly rings/scrolls to a specific chart — used when a
 * recommendation's evidence links back to the chart that supports it. */
export function ChartGrid({
  charts,
  datasetId,
  filters,
  highlightChartId,
  onExplainChart,
}: {
  charts: ChartSpec[];
  datasetId?: string;
  filters?: FilterMap;
  highlightChartId?: string | null;
  onExplainChart?: (chart: ChartSpec) => void;
}) {
  if (charts.length === 0) {
    return (
      <Card>
        <CardContent className="p-10 text-center text-sm text-muted-foreground">
          No charts to display. Try clearing your filters.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
      {charts.map((c, i) => {
        // heatmap looks better full-width
        const fullWidth = c.kind === "heatmap";
        const highlighted = highlightChartId === c.id;
        return (
          <motion.div
            key={c.id}
            id={`chart-${c.id}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.04 }}
            className={fullWidth ? "md:col-span-2" : ""}
          >
            <Card className={cn("transition-shadow", highlighted && "ring-2 ring-primary")}>
              <CardHeader className="pb-0">
                <CardTitle className="text-sm font-medium">{c.title}</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <PlotlyChart
                  spec={c}
                  height={fullWidth ? 380 : 300}
                  datasetId={datasetId}
                  filters={filters}
                  onExplain={onExplainChart}
                />
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}
