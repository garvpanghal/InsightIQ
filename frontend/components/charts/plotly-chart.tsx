"use client";
import * as React from "react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { Sparkles } from "lucide-react";
import { ExplainChartButton } from "@/components/charts/explain-chart-button";
import type { ChartSpec, FilterMap } from "@/lib/types";

// Plotly is browser-only — load with SSR disabled.
const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

/** Wrap a Plotly figure with theme-aware layout tweaks + responsive sizing.
 * `datasetId`/`filters` are optional — when provided, an "Explain" action is
 * shown that opens a data-grounded explanation panel for this exact chart. */
export function PlotlyChart({
  spec,
  height = 320,
  datasetId,
  filters,
  onExplain,
}: {
  spec: ChartSpec;
  height?: number;
  datasetId?: string;
  filters?: FilterMap;
  onExplain?: (chart: ChartSpec) => void;
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const layout = React.useMemo(() => {
    const bg = isDark ? "rgba(0,0,0,0)" : "rgba(255,255,255,0)";
    const font = isDark ? "#e4e4e7" : "#18181b";
    const grid = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    return {
      ...spec.figure.layout,
      autosize: true,
      paper_bgcolor: bg,
      plot_bgcolor: bg,
      font: { family: "Inter, system-ui, sans-serif", size: 12, color: font },
      xaxis: { ...(spec.figure.layout as any).xaxis, gridcolor: grid, zerolinecolor: grid },
      yaxis: { ...(spec.figure.layout as any).yaxis, gridcolor: grid, zerolinecolor: grid },
      margin: { l: 48, r: 20, t: 44, b: 40 },
    };
  }, [spec, isDark]);

  return (
    <div className="w-full">
      {datasetId && (
        <div className="mb-2 flex justify-end">
          {onExplain ? (
            <button
              type="button"
              onClick={() => onExplain(spec)}
              className="inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary transition-all hover:bg-primary/10"
              title="Explain this chart"
            >
              <Sparkles className="h-3 w-3" />
              Explain
            </button>
          ) : (
            <ExplainChartButton datasetId={datasetId} chart={spec} filters={filters} />
          )}
        </div>
      )}
      <div className="w-full" style={{ height }}>
        <Plot
          data={spec.figure.data as any}
          layout={layout as any}
          useResizeHandler
          style={{ width: "100%", height: "100%" }}
          config={{ displaylogo: false, responsive: true, modeBarButtonsToRemove: ["lasso2d", "select2d"] }}
        />
      </div>
    </div>
  );
}
