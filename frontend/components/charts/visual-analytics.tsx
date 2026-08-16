"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3,
  Search,
  ArrowUpDown,
  Maximize2,
  Sparkles,
  Download,
  Info,
  SlidersHorizontal,
  ChevronDown,
  X,
  Table
} from "lucide-react";
import { cn, formatInt } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PlotlyChart } from "./plotly-chart";
import { FiltersPanel } from "@/components/dashboard/filters-panel";
import { DataPreview } from "@/components/dashboard/data-preview";
import { ColumnTypesTable } from "@/components/dashboard/column-types";
import { Modal } from "@/components/ui/modal";
import { toast } from "sonner";
import type { ChartSpec, FilterMap, DatasetPreview } from "@/lib/types";

interface VisualAnalyticsProps {
  charts: ChartSpec[] | null;
  chartsLoading: boolean;
  datasetId: string;
  filters: FilterMap;
  highlightChartId: string | null;
  onExplainChart: (chart: ChartSpec) => void;
  options: any; // FilterOptions
  onFiltersChange: (filters: FilterMap) => void;
  // New props for Metrics and Raw Data
  stats: any; // DatasetStats
  preview: DatasetPreview | null;
  columns: any[]; // ColumnProfile[]
}

const kindDescriptions: Record<string, string> = {
  bar: "Comparison of categorical measures",
  line: "Trend analysis over continuous values",
  scatter: "Relationship between two numeric variables",
  heatmap: "Correlation matrix showing linear relationships",
  histogram: "Frequency distribution analysis",
  pie: "Proportional distribution of categories",
};

export function VisualAnalytics({
  charts,
  chartsLoading,
  datasetId,
  filters,
  highlightChartId,
  onExplainChart,
  options,
  onFiltersChange,
  stats,
  preview,
  columns,
}: VisualAnalyticsProps) {
  // Toolbar states
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedType, setSelectedType] = React.useState<string>("all");
  const [sortOrder, setSortOrder] = React.useState<"original" | "alpha">("original");

  // Raw data expanded state
  const [isRawDataExpanded, setIsRawDataExpanded] = React.useState(false);

  // Fullscreen modal state
  const [fullscreenChart, setFullscreenChart] = React.useState<ChartSpec | null>(null);

  // Extract all unique chart types (kinds) present in the charts list
  const chartTypes = React.useMemo(() => {
    if (!charts) return [];
    const kinds = new Set(charts.map((c) => c.kind));
    return Array.from(kinds);
  }, [charts]);

  // Filter & sort logic
  const processedCharts = React.useMemo(() => {
    if (!charts) return [];

    let items = [...charts];

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter((c) => c.title.toLowerCase().includes(q));
    }

    // Chart type filter
    if (selectedType !== "all") {
      items = items.filter((c) => c.kind === selectedType);
    }

    // Sorting
    if (sortOrder === "alpha") {
      items.sort((a, b) => a.title.localeCompare(b.title));
    }

    return items;
  }, [charts, searchQuery, selectedType, sortOrder]);

  const handleExportPng = (chartId: string, title: string) => {
    const container = document.getElementById(`chart-${chartId}`);
    if (container) {
      const btn = container.querySelector('[data-title="Download plot as a png"]') as HTMLElement;
      if (btn) {
        btn.click();
        toast.success(`Exporting "${title}" as PNG...`);
        return;
      }
    }
    toast.info("Hover over the chart and use the camera icon in the top right to download.");
  };

  return (
    <div className="space-y-space-6 border border-border/50 bg-card/45 dark:bg-card/25 rounded-2xl p-space-6 sm:p-space-8">
      
      {/* Header */}
      <div className="border-b border-border/40 pb-space-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-space-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          📊 Visual Analytics
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Explore interactive visualizations generated from your dataset. Analyze trends, distributions, relationships, and key business patterns.
        </p>
      </div>

      {/* Main Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-space-4 sm:gap-space-5">
        
        {/* Left column: Sidebar Filters */}
        <aside className="lg:col-span-1 lg:sticky lg:top-[80px] lg:self-start">
          {options && (
            <FiltersPanel options={options} value={filters} onChange={onFiltersChange} />
          )}
        </aside>

        {/* Right column: Toolbar + Grid + Metrics + Raw Data */}
        <div className="lg:col-span-4 space-y-space-5">
          
          {/* Toolbar */}
          <div className="flex items-center justify-between gap-space-3 border-b border-border/40 pb-space-3">
            <div className="flex items-center gap-space-2.5 flex-1">
              {/* Search */}
              <div className="relative w-full max-w-[240px]">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground/60" />
                <Input
                  placeholder="Search visualizations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 pl-8 text-xs bg-background/50 border-border/60 focus:bg-background"
                />
              </div>

              {/* Chart Type Filter */}
              {chartTypes.length > 0 && (
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="h-8 rounded-md border border-border/60 bg-background/50 px-2.5 py-1 text-xs font-medium text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 hover:bg-background/85 transition-colors"
                >
                  <option value="all">All Types</option>
                  {chartTypes.map((type) => (
                    <option key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground/70 font-medium">
              <span>{processedCharts.length} {processedCharts.length === 1 ? "chart" : "charts"}</span>
            </div>
          </div>

          {/* Grid view */}
          {chartsLoading && !charts ? (
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-[340px] rounded-xl" />
              ))}
            </div>
          ) : processedCharts.length === 0 ? (
            <div className="border border-dashed border-border/80 rounded-xl p-space-12 text-center text-sm text-muted-foreground">
              <Info className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
              No matching visualizations found. Adjust your search or filters.
            </div>
          ) : (
            <div className={cn("grid gap-space-4 grid-cols-1 md:grid-cols-2 items-stretch", chartsLoading && "opacity-60 transition")}>
              {processedCharts.map((c) => {
                const fullWidth = c.kind === "heatmap";
                const highlighted = highlightChartId === c.id;
                
                return (
                  <div
                    key={c.id}
                    id={`chart-${c.id}`}
                    className={cn("flex flex-col", fullWidth ? "md:col-span-2" : "")}
                  >
                    <Card className={cn(
                      "flex flex-col h-full border border-border/60 hover:shadow-md hover:scale-[1.005] hover:border-primary/20 dark:hover:border-primary/10 transition-all duration-normal ease-out",
                      highlighted && "ring-2 ring-primary bg-primary/[0.01]"
                    )}>
                      <CardHeader className="pb-space-2 space-y-1">
                        <CardTitle className="text-sm font-semibold tracking-tight text-foreground truncate">
                          {c.title}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground">
                          {kindDescriptions[c.kind] || kindDescriptions.default}
                        </p>
                      </CardHeader>

                      <CardContent className="flex-1 flex flex-col p-space-4 pt-0">
                        {/* Plot */}
                        <div className="flex-1 flex items-center justify-center min-h-[300px]">
                          <PlotlyChart
                            spec={c}
                            height={fullWidth ? 360 : 300}
                            datasetId={datasetId}
                            filters={filters}
                            onExplain={onExplainChart}
                          />
                        </div>

                        {/* Actions Row */}
                        <div className="flex items-center justify-end gap-1.5 mt-space-3 border-t border-border/40 pt-space-2.5">
                          <button
                            onClick={() => onExplainChart(c)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold text-primary bg-primary/5 border border-primary/20 hover:bg-primary/10 transition-colors"
                            title="AI Explain trends"
                          >
                            <Sparkles className="h-3 w-3" />
                            Explain
                          </button>

                          <button
                            onClick={() => setFullscreenChart(c)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold text-muted-foreground hover:bg-accent hover:text-accent-foreground border border-border/60 transition-colors"
                            title="Expand to Fullscreen"
                          >
                            <Maximize2 className="h-3 w-3" />
                            Expand
                          </button>

                          <button
                            onClick={() => handleExportPng(c.id, c.title)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold text-muted-foreground hover:bg-accent hover:text-accent-foreground border border-border/60 transition-colors"
                            title="Download PNG image"
                          >
                            <Download className="h-3 w-3" />
                            Export
                          </button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                );
              })}
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════
              Raw Data Preview (Verify Layer - Collapsible)
              ═══════════════════════════════════════════════════════════ */}
          {preview && (
            <div className="border-t border-border/40 pt-space-5">
              <div className="border border-border/50 bg-card rounded-xl overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setIsRawDataExpanded(!isRawDataExpanded)}
                  className="flex w-full items-center justify-between p-space-4 text-left hover:bg-muted/30 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-space-2">
                    <span className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                      <Table className="h-4 w-4 text-primary" />
                      Verify Raw Data
                    </span>
                    <span className="text-xs text-muted-foreground font-mono">
                      (showing {preview.returned_rows} of {formatInt(preview.total_rows)} rows)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-primary font-medium">
                      {isRawDataExpanded ? "Hide Data Table" : "Explore Raw Data"}
                    </span>
                    <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform duration-normal", isRawDataExpanded && "rotate-180")} />
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isRawDataExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: "easeInOut" }}
                      className="overflow-hidden border-t border-border/30"
                    >
                      <div className="p-space-4 space-y-space-6 bg-background/25">
                        
                        {/* Grouped Dataset Summary Panel */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-space-4 text-[11px] text-muted-foreground bg-muted/20 p-space-3.5 rounded-lg border border-border/30 mb-space-5">
                          {/* Group 1: Dataset Overview */}
                          <div className="space-y-1.5">
                            <h4 className="text-xs font-semibold text-foreground">Dataset Overview</h4>
                            <div className="space-y-1 font-mono">
                              <div className="flex justify-between border-b border-border/20 pb-0.5">
                                <span>Rows:</span>
                                <strong className="text-foreground">{formatInt(stats.rows)}</strong>
                              </div>
                              <div className="flex justify-between border-b border-border/20 pb-0.5">
                                <span>Columns:</span>
                                <strong className="text-foreground">{formatInt(stats.columns)}</strong>
                              </div>
                              <div className="flex justify-between">
                                <span>File Size:</span>
                                <strong className="text-foreground">{stats.memory_human}</strong>
                              </div>
                            </div>
                          </div>

                          {/* Group 2: Structure */}
                          <div className="space-y-1.5 md:border-l md:border-border/30 md:pl-space-4">
                            <h4 className="text-xs font-semibold text-foreground">Structure</h4>
                            <div className="space-y-1 font-mono">
                              <div className="flex justify-between border-b border-border/20 pb-0.5">
                                <span>Numeric Columns:</span>
                                <strong className="text-foreground">{stats.numeric_columns}</strong>
                              </div>
                              <div className="flex justify-between border-b border-border/20 pb-0.5">
                                <span>Categorical Columns:</span>
                                <strong className="text-foreground">{stats.categorical_columns}</strong>
                              </div>
                              <div className="flex justify-between">
                                <span>Datetime Columns:</span>
                                <strong className="text-foreground">{stats.datetime_columns}</strong>
                              </div>
                            </div>
                          </div>

                          {/* Group 3: Data Quality */}
                          <div className="space-y-1.5 md:border-l md:border-border/30 md:pl-space-4">
                            <h4 className="text-xs font-semibold text-foreground">Data Quality</h4>
                            <div className="space-y-1 font-mono">
                              <div className="flex justify-between border-b border-border/20 pb-0.5">
                                <span>Missing Values:</span>
                                <div className="flex items-baseline gap-1">
                                  <strong className={cn("text-foreground", stats.missing_cells_pct > 5 && "text-amber-500")}>
                                    {formatInt(stats.missing_values)}
                                  </strong>
                                  <span className="text-[9px] text-muted-foreground">({stats.missing_cells_pct.toFixed(2)}%)</span>
                                </div>
                              </div>
                              <div className="flex justify-between">
                                <span>Duplicate Rows:</span>
                                <strong className={cn("text-foreground", stats.duplicate_rows > 0 && "text-amber-500")}>
                                  {formatInt(stats.duplicate_rows)}
                                </strong>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-space-2">
                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Table Preview
                          </h4>
                          <DataPreview preview={preview} />
                        </div>

                        <div className="border-t border-border/40 pt-space-4">
                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-space-3">
                            Column Profiles
                          </h4>
                          <ColumnTypesTable columns={columns} />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Fullscreen View Modal */}
      <Modal
        open={fullscreenChart !== null}
        onOpenChange={(open) => {
          if (!open) setFullscreenChart(null);
        }}
        title={fullscreenChart?.title ?? ""}
        description={fullscreenChart ? (kindDescriptions[fullscreenChart.kind] || kindDescriptions.default) : ""}
        size="xl"
      >
        {fullscreenChart && (
          <div className="p-space-2 space-y-space-4">
            <div className="min-h-[480px] w-full flex items-center justify-center">
              <PlotlyChart
                spec={fullscreenChart}
                height={480}
                datasetId={datasetId}
                filters={filters}
              />
            </div>
            
            <div className="flex justify-end gap-space-2 pt-space-2 border-t border-border/50">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => handleExportPng(fullscreenChart.id, fullscreenChart.title)}
              >
                <Download className="h-4 w-4" />
                Export PNG
              </Button>
              <Button
                variant="default"
                size="sm"
                className="gap-1.5"
                onClick={() => {
                  setFullscreenChart(null);
                  onExplainChart(fullscreenChart);
                }}
              >
                <Sparkles className="h-4 w-4" />
                AI Explain
              </Button>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
}
