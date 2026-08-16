"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  ShieldAlert,
  Rocket,
  Lightbulb,
  ChevronDown,
  TrendingUp,
  Gauge,
  AlertTriangle,
  Info,
  Search,
  Eye,
  Briefcase,
  X,
  Plus,
  Minus,
  CheckCircle,
  HelpCircle,
  FileText
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  ExecutiveSummaryResponse,
  InsightCard as InsightCardType,
  Recommendation,
  ChartSpec,
  FilterMap,
  ChartExplainResponse,
  ExplainConfidence
} from "@/lib/types";

interface AiInsightsWorkspaceProps {
  execSummary: ExecutiveSummaryResponse | null;
  execSummaryLoading: boolean;
  /** True while the deterministic summary is shown and AI enhancement is in flight. */
  execAiUpgrading?: boolean;
  insights: InsightCardType[] | null;
  insightsLoading: boolean;
  recommendations: Recommendation[] | null;
  recommendationsLoading: boolean;
  /** True while deterministic recommendations are shown and AI polish is in flight. */
  recsAiUpgrading?: boolean;
  selectedChart: ChartSpec | null;
  onClearSelectedChart: () => void;
  datasetId: string;
  filters: FilterMap;
  onViewChart?: (chartId: string) => void;
}

const confidenceVariant: Record<ExplainConfidence, "success" | "warn" | "danger"> = {
  High: "success",
  Medium: "warn",
  Low: "danger",
};

// Priority/Severity Color map
const priorityColorMap = {
  Critical: "bg-red-500/10 text-red-500 border-red-500/20",
  High: "bg-orange-500/10 text-orange-500 border-orange-500/20",
  Medium: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  Low: "bg-blue-500/10 text-blue-500 border-blue-500/20",
};

const severityColorMap = {
  High: "bg-red-500/10 text-red-500 border-red-500/20",
  Medium: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  Low: "bg-blue-500/10 text-blue-500 border-blue-500/20",
};

export function AiInsightsWorkspace({
  execSummary,
  execSummaryLoading,
  execAiUpgrading,
  insights,
  insightsLoading,
  recommendations,
  recommendationsLoading,
  recsAiUpgrading,
  selectedChart,
  onClearSelectedChart,
  datasetId,
  filters,
  onViewChart,
}: AiInsightsWorkspaceProps) {
  // Remember expanded state in sessionStorage
  const [expandedSections, setExpandedSections] = React.useState<Record<string, boolean>>(() => {
    if (typeof window !== "undefined") {
      const saved = sessionStorage.getItem("insightiq-ai-workspace-expanded");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {}
      }
    }
    return {
      summary: true,
      oppsRisks: true,
      insights: true,
      recommendations: true,
      chartExplanation: true,
    };
  });

  // Local state for fetched chart explanation
  const [explainData, setExplainData] = React.useState<ChartExplainResponse | null>(null);
  const [explainLoading, setExplainLoading] = React.useState(false);
  const [explainError, setExplainError] = React.useState<string | null>(null);

  // Auto-expand panel when a chart is selected for explanation
  React.useEffect(() => {
    if (selectedChart) {
      setExpandedSections((prev) => {
        if (prev.chartExplanation) return prev;
        const next = { ...prev, chartExplanation: true };
        sessionStorage.setItem("insightiq-ai-workspace-expanded", JSON.stringify(next));
        return next;
      });
    }
  }, [selectedChart]);

  // Fetch explanation when selected chart or filters change
  React.useEffect(() => {
    if (!selectedChart) {
      setExplainData(null);
      return;
    }
    let cancelled = false;
    setExplainLoading(true);
    setExplainError(null);
    api
      .explainChart(datasetId, selectedChart.kind, selectedChart.columns ?? {}, filters)
      .then((res) => {
        if (!cancelled) setExplainData(res);
      })
      .catch((e) => {
        if (!cancelled) setExplainError(e instanceof Error ? e.message : "Failed to explain chart");
      })
      .finally(() => {
        if (!cancelled) setExplainLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedChart, filters, datasetId]);

  const toggleSection = (section: string) => {
    const next = { ...expandedSections, [section]: !expandedSections[section] };
    setExpandedSections(next);
    sessionStorage.setItem("insightiq-ai-workspace-expanded", JSON.stringify(next));
  };

  // Helper to highlight numbers/metrics/key statuses
  const renderHighlightedText = (text: string) => {
    const regex = /(\b\d+(?:\.\d+)?%?\b|Excellent|Good|Fair|Poor|Outliers|Duplicates|Missing values|Anomaly|Correlated)/gi;
    const parts = text.split(regex);
    return parts.map((part, i) => {
      if (part.match(regex)) {
        return (
          <span key={i} className="font-semibold text-primary bg-primary/5 px-1 py-0.5 rounded-sm">
            {part}
          </span>
        );
      }
      return part;
    });
  };

  const overview = execSummary?.sections.find((s) => s.key === "overview");
  const opportunities = execSummary?.sections.find((s) => s.key === "opportunities");
  const risks = execSummary?.sections.find((s) => s.key === "risks");

  return (
    <div className="rounded-2xl border border-primary/20 bg-gradient-to-b from-primary/[0.02] via-card to-card p-space-5 sm:p-space-6 shadow-md space-y-space-4">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-space-3 border-b border-border/50 pb-space-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-space-2">
            <Sparkles className="h-5 w-5 text-primary animate-pulse" />
            AI Insights Workspace
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            AI-generated analysis of your dataset, highlighting important findings, risks, opportunities, and recommendations.
          </p>
        </div>
        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 gap-1.5 self-start sm:self-auto py-1">
          <Sparkles className="h-3 w-3" />
          AI Generated
        </Badge>
      </div>

      {/* ──────────────────────────────────────────────────────────
          1. AI Executive Summary Panel (Full Width)
          ────────────────────────────────────────────────────────── */}
      <div className="border border-border/60 bg-card rounded-xl overflow-hidden shadow-sm">
        <button
          onClick={() => toggleSection("summary")}
          className="flex w-full items-center justify-between px-space-4 py-space-3 sm:px-space-5 sm:py-space-3.5 text-left border-b border-border/40 hover:bg-muted/30 transition-colors"
        >
          <div className="flex items-center gap-space-2 font-semibold text-foreground text-sm">
            <FileText className="h-4 w-4 text-primary" />
            AI Briefing & Overview
          </div>
          <div className="flex items-center gap-space-2">
            {execAiUpgrading && (
              <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] animate-pulse">
                AI enhancing…
              </Badge>
            )}
            {execSummary && (
              <Badge className="text-[10px] font-semibold py-0 px-2">
                {execSummary.highlights.quality_status} Quality
              </Badge>
            )}
            <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform duration-normal", expandedSections.summary && "rotate-180")} />
          </div>
        </button>

        <AnimatePresence initial={false}>
          {expandedSections.summary && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <div className="px-space-4 py-space-3 sm:px-space-5 sm:py-space-4 space-y-space-3">
                {execSummaryLoading && !execSummary ? (
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-56" />
                  </div>
                ) : !execSummary ? (
                  <p className="text-xs text-muted-foreground italic">Executive Summary unavailable.</p>
                ) : (
                  <>
                    {/* Highlight metrics */}
                    <div className="flex flex-wrap gap-2 mb-1">
                      <Badge variant="outline" className="text-[10px] bg-muted/40 py-0.5 px-2">
                        Quality Score: {execSummary.highlights.quality_score}/100
                      </Badge>
                      {execSummary.highlights.primary_measure && (
                        <Badge variant="outline" className="text-[10px] bg-muted/40 py-0.5 px-2">
                          Measure: {execSummary.highlights.primary_measure}
                        </Badge>
                      )}
                      {execSummary.highlights.primary_dimension && (
                        <Badge variant="outline" className="text-[10px] bg-muted/40 py-0.5 px-2">
                          Dimension: {execSummary.highlights.primary_dimension}
                        </Badge>
                      )}
                    </div>
                    {/* Summary text */}
                    {overview && overview.paragraphs.map((p, i) => (
                      <p key={i} className="max-w-5xl text-xs sm:text-sm leading-relaxed text-foreground/90">
                        {renderHighlightedText(p)}
                      </p>
                    ))}
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ──────────────────────────────────────────────────────────
          2. Opportunities & Risks side-by-side (2-column layout)
          ────────────────────────────────────────────────────────── */}
      {execSummary && (opportunities || risks) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-4">
          {/* Opportunities */}
          {opportunities && (
            <div className="border border-emerald-500/10 bg-emerald-500/[0.01] rounded-xl p-space-3.5 space-y-space-2.5">
              <h3 className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <Rocket className="h-4 w-4" />
                Opportunities
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-muted-foreground">
                {opportunities.items.map((item, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-emerald-500 shrink-0">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Risks */}
          {risks && (
            <div className="border border-red-500/10 bg-red-500/[0.01] rounded-xl p-space-3.5 space-y-space-2.5">
              <h3 className="text-xs sm:text-sm font-semibold text-red-600 dark:text-red-400 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4" />
                Key Risks
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-muted-foreground">
                {risks.items.map((item, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-red-500 shrink-0">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────
          3. Insights & Recommendations side-by-side on desktop
          ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-space-4">
        
        {/* Left Card: Detected Data Insights */}
        <div className="border border-border/60 bg-card rounded-xl overflow-hidden shadow-sm h-full flex flex-col">
          <button
            onClick={() => toggleSection("insights")}
            className="flex w-full items-center justify-between px-space-4 py-space-3 sm:px-space-5 sm:py-space-3 text-left border-b border-border/40 hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-space-2 font-semibold text-foreground text-sm">
              <Search className="h-4 w-4 text-primary" />
              Detected Data Insights
            </div>
            <div className="flex items-center gap-space-2">
              {insights && insights.length > 0 && (
                <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px]">
                  {insights.length} Findings
                </Badge>
              )}
              <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform duration-normal", expandedSections.insights && "rotate-180")} />
            </div>
          </button>

          <AnimatePresence initial={false}>
            {expandedSections.insights && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
                className="overflow-hidden flex-1"
              >
                <div className="px-space-4 py-space-3.5 sm:px-space-5 sm:py-space-4 space-y-space-3">
                  {insightsLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ) : !insights || insights.length === 0 ? (
                    <div className="text-center py-6 text-xs text-muted-foreground">
                      <Info className="h-5 w-5 mx-auto mb-2 text-muted-foreground/60" />
                      No insights available.
                    </div>
                  ) : (
                    <div className="divide-y divide-border/30 max-h-[320px] overflow-y-auto pr-1">
                      {insights.map((insight) => (
                        <div key={insight.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2.5">
                          <Sparkles className="h-3.5 w-3.5 text-primary/75 mt-0.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-xs text-foreground">{insight.title}</span>
                              <Badge variant="outline" className={cn("text-[9px] py-0 px-1", severityColorMap[insight.severity])}>
                                {insight.severity}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                              {insight.explanation}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Card: Recommended Next Actions */}
        <div className="border border-border/60 bg-card rounded-xl overflow-hidden shadow-sm h-full flex flex-col">
          <button
            onClick={() => toggleSection("recommendations")}
            className="flex w-full items-center justify-between px-space-4 py-space-3 sm:px-space-5 sm:py-space-3 text-left border-b border-border/40 hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-space-2 font-semibold text-foreground text-sm">
              <Lightbulb className="h-4 w-4 text-primary" />
              Recommended Next Actions
            </div>
            <div className="flex items-center gap-space-2">
              {recsAiUpgrading && (
                <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] animate-pulse">
                  AI enhancing…
                </Badge>
              )}
              {recommendations && recommendations.length > 0 && (
                <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px]">
                  {recommendations.length} Suggestions
                </Badge>
              )}
              <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform duration-normal", expandedSections.recommendations && "rotate-180")} />
            </div>
          </button>

          <AnimatePresence initial={false}>
            {expandedSections.recommendations && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
                className="overflow-hidden flex-1"
              >
                <div className="px-space-4 py-space-3.5 sm:px-space-5 sm:py-space-4 space-y-space-3">
                  {recommendationsLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ) : !recommendations || recommendations.length === 0 ? (
                    <div className="text-center py-6 text-xs text-muted-foreground">
                      <CheckCircle className="h-5 w-5 mx-auto mb-2 text-emerald-500" />
                      No recommendations generated.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-space-2.5 max-h-[320px] overflow-y-auto pr-1">
                      {recommendations.map((rec) => (
                        <div
                          key={rec.id}
                          className="p-2.5 rounded-lg border border-border/50 hover:bg-muted/10 transition-colors flex gap-2 items-start"
                        >
                          <Lightbulb className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-xs text-foreground truncate">{rec.title}</span>
                              <Badge variant="outline" className={cn("text-[9px] py-0 px-1", priorityColorMap[rec.priority])}>
                                {rec.priority}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">
                              {rec.summary}
                            </p>
                            {rec.evidence.related_chart_id && onViewChart && (
                              <button
                                onClick={() => onViewChart(rec.evidence.related_chart_id!)}
                                className="text-[9px] font-semibold text-primary mt-1 flex items-center hover:underline"
                              >
                                View Supporting Chart
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* ──────────────────────────────────────────────────────────
          5. Explain Chart Workspace Panel (Full Width)
          ────────────────────────────────────────────────────────── */}
      <div id="ai-chart-analyst-container" className="border border-border/60 bg-card rounded-xl overflow-hidden shadow-sm">
        <button
          onClick={() => toggleSection("chartExplanation")}
          className="flex w-full items-center justify-between px-space-4 py-space-3 sm:px-space-5 sm:py-space-3.5 text-left border-b border-border/40 hover:bg-muted/30 transition-colors"
        >
          <div className="flex items-center gap-space-2 font-semibold text-foreground text-sm">
            <TrendingUp className="h-4 w-4 text-primary" />
            Interactive Chart Analyst
          </div>
          <div className="flex items-center gap-space-2">
            {selectedChart && (
              <Badge className="bg-primary text-primary-foreground text-[10px] gap-1 py-0 px-2">
                Analyzing: {selectedChart.title}
                <X
                  className="h-3 w-3 shrink-0 cursor-pointer hover:bg-primary-foreground/20 rounded-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClearSelectedChart();
                  }}
                />
              </Badge>
            )}
            <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform duration-normal", expandedSections.chartExplanation && "rotate-180")} />
          </div>
        </button>

        <AnimatePresence initial={false}>
          {expandedSections.chartExplanation && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <div className="px-space-4 py-space-3.5 sm:px-space-5 sm:py-space-4">
                {selectedChart && (
                  <div className="text-[10px] font-semibold text-muted-foreground flex flex-wrap items-center gap-1.5 mb-3 border-b border-border/30 pb-2">
                    <span className="flex items-center gap-1">📊 Chart Analyst</span>
                    <span>/</span>
                    <span>Analyzing: <strong className="text-foreground font-semibold text-[10px]">{selectedChart.title}</strong></span>
                    <span>/</span>
                    <span className="text-primary font-semibold flex items-center gap-0.5"><Sparkles className="h-3 w-3" /> AI Explanation</span>
                  </div>
                )}

                {!selectedChart ? (
                  <div className="border-2 border-dashed border-border/60 rounded-lg p-space-6 text-center text-xs text-muted-foreground">
                    <TrendingUp className="h-8 w-8 mx-auto mb-2 text-muted-foreground/45" />
                    Select any chart in the <strong>Visualizations</strong> tab to receive an AI-generated explanation of trends, patterns, and anomalies.
                  </div>
                ) : explainLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                ) : explainError ? (
                  <div className="text-xs text-red-500 p-2.5 rounded-lg border border-red-500/20 bg-red-500/5">
                    {explainError}
                  </div>
                ) : explainData ? (
                  <div className="space-y-space-3">
                    {/* Overview */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" /> Overview
                      </div>
                      <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed max-w-5xl">{explainData.overview}</p>
                    </div>

                    {/* Key Findings */}
                    {explainData.key_findings.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-primary flex items-center gap-1">
                          <Sparkles className="h-3.5 w-3.5" /> Key Findings
                        </div>
                        <ul className="space-y-1">
                          {explainData.key_findings.map((finding, idx) => (
                            <li key={idx} className="text-xs text-muted-foreground flex gap-1.5">
                              <span className="text-primary shrink-0">•</span>
                              <span>{finding}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Business Interpretation */}
                    {explainData.business_interpretation && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                          <Briefcase className="h-3.5 w-3.5" /> Business Interpretation
                        </div>
                        <p className="text-xs text-foreground/90 leading-relaxed bg-muted/30 p-2.5 rounded-lg border border-border/40 max-w-5xl">
                          {explainData.business_interpretation}
                        </p>
                      </div>
                    )}

                    {/* Risks and Recommendations */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-3">
                      {explainData.potential_risks.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-red-500 flex items-center gap-1">
                            <ShieldAlert className="h-3.5 w-3.5" /> Risks
                          </div>
                          <ul className="space-y-1 text-[11px] text-muted-foreground">
                            {explainData.potential_risks.map((r, i) => (
                              <li key={i} className="flex gap-1.5">
                                <span className="text-red-500 shrink-0">•</span>
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {explainData.recommendations.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1">
                            <Lightbulb className="h-3.5 w-3.5" /> Suggestions
                          </div>
                          <ul className="space-y-1 text-[11px] text-muted-foreground">
                            {explainData.recommendations.map((r, i) => (
                              <li key={i} className="flex gap-1.5">
                                <span className="text-amber-500 shrink-0">•</span>
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Confidence */}
                    <div className="flex items-center gap-2 border-t border-border/40 pt-space-2 text-xs text-muted-foreground">
                      <Gauge className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Confidence:</span>
                      <Badge variant={confidenceVariant[explainData.confidence]} className="text-[9px] py-0 px-1.5">{explainData.confidence}</Badge>
                      <span className="text-[10px] italic">({explainData.confidence_reason})</span>
                    </div>
                  </div>
                ) : null}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  );
}
