"use client";
import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type {
  DatasetDetail,
  DatasetPreview,
  FilterOptions,
  FilterMap,
  ChartSpec,
  InsightCard as InsightCardType,
  HealthScoreResponse,
  ExecutiveSummaryResponse,
  Recommendation,
} from "@/lib/types";
import { DatasetHero } from "@/components/dashboard/dataset-hero";
import { AiInsightsWorkspace } from "@/components/dashboard/ai-insights-workspace";
import { HealthScoreCard } from "@/components/dashboard/health-score-card";
import { VisualAnalytics } from "@/components/charts/visual-analytics";
import { Skeleton } from "@/components/ui/skeleton";

// Memoized presentational children. The page owns all data fetching, so each
// child should only re-render when ITS props change — e.g. the health score
// arriving should not re-render the (expensive) chart grid. Handlers below are
// memoized with useCallback so these comparisons are effective; props that
// legitimately change (filters, data) still trigger re-renders as before.
const MemoizedDatasetHero = React.memo(DatasetHero);
const MemoizedHealthScoreCard = React.memo(HealthScoreCard);
const MemoizedAiInsightsWorkspace = React.memo(AiInsightsWorkspace);
const MemoizedVisualAnalytics = React.memo(VisualAnalytics);

export default function DatasetPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [detail, setDetail] = React.useState<DatasetDetail | null>(null);
  const [preview, setPreview] = React.useState<DatasetPreview | null>(null);
  const [options, setOptions] = React.useState<FilterOptions | null>(null);
  const [filters, setFilters] = React.useState<FilterMap>({});
  const [charts, setCharts] = React.useState<ChartSpec[] | null>(null);
  const [chartsLoading, setChartsLoading] = React.useState(false);
  const [insights, setInsights] = React.useState<InsightCardType[] | null>(null);
  const [insightsLoading, setInsightsLoading] = React.useState(true);
  const [healthScore, setHealthScore] = React.useState<HealthScoreResponse | null>(null);
  const [healthScoreLoading, setHealthScoreLoading] = React.useState(true);
  const [execSummary, setExecSummary] = React.useState<ExecutiveSummaryResponse | null>(null);
  const [execSummaryLoading, setExecSummaryLoading] = React.useState(true);
  // True while the deterministic summary is showing and the AI-enhanced
  // version is still being generated in the background.
  const [execAiUpgrading, setExecAiUpgrading] = React.useState(false);
  const [recommendations, setRecommendations] = React.useState<Recommendation[] | null>(null);
  const [recommendationsLoading, setRecommendationsLoading] = React.useState(true);
  const [recsAiUpgrading, setRecsAiUpgrading] = React.useState(false);
  const [highlightChartId, setHighlightChartId] = React.useState<string | null>(null);
  const [selectedExplainChart, setSelectedExplainChart] = React.useState<ChartSpec | null>(null);

  // Stable callbacks — memoized so React.memo'd children (which receive these
  // as props) skip re-renders when unrelated state changes.
  const handleViewChart = React.useCallback((chartId: string) => {
    setHighlightChartId(chartId);
    setTimeout(() => {
      document.getElementById(`chart-${chartId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
    setTimeout(() => setHighlightChartId(null), 2500);
  }, []);

  const handleExplainChart = React.useCallback((chart: ChartSpec) => {
    setSelectedExplainChart(chart);
    setTimeout(() => {
      const el = document.getElementById("ai-chart-analyst-container");
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top, behavior: "smooth" });
      }
    }, 100);
  }, []);

  const handleClearSelectedChart = React.useCallback(() => setSelectedExplainChart(null), []);

  // Initial load: metadata + preview + filter options + Data Detective analysis
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [d, p, o] = await Promise.all([
          api.getDataset(id),
          api.previewDataset(id, 50),
          api.filterOptions(id),
        ]);
        if (cancelled) return;
        setDetail(d);
        setPreview(p);
        setOptions(o);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Failed to load dataset");
      }
    })();
    // Data Detective runs automatically and independently — a slow/failed
    // analysis should never block the rest of the dashboard from loading.
    setInsightsLoading(true);
    api
      .getDetective(id)
      .then((res) => {
        if (!cancelled) setInsights(res.insights);
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to run Data Detective"))
      .finally(() => !cancelled && setInsightsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Re-fetch charts + health score + executive summary + recommendations whenever filters change (or on first load)
  React.useEffect(() => {
    if (!detail) return;
    let cancelled = false;
    setChartsLoading(true);
    setHealthScoreLoading(true);
    setExecSummaryLoading(true);
    setRecommendationsLoading(true);
    const activeFilters = Object.keys(filters).length ? filters : undefined;
    api
      .autoCharts(id, activeFilters)
      .then((res) => {
        if (!cancelled) setCharts(res.charts);
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load charts"))
      .finally(() => !cancelled && setChartsLoading(false));
    api
      .getHealthScore(id, activeFilters)
      .then((res) => {
        if (!cancelled) setHealthScore(res);
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to compute health score"))
      .finally(() => !cancelled && setHealthScoreLoading(false));
    // Executive summary is two-phase: the deterministic version renders
    // immediately (never blocking the dashboard), then the AI-enhanced version
    // upgrades it in place when it arrives. If AI fails, the deterministic
    // content simply stays — the existing fallback behaviour.
    setExecSummaryLoading(true);
    setExecAiUpgrading(false);
    let execAiArrived = false;
    api
      .getExecutiveSummary(id, activeFilters, { use_ai: false })
      .then((res) => {
        if (cancelled || execAiArrived) return;
        setExecSummary(res);
        setExecAiUpgrading(true);
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to generate executive summary"))
      .finally(() => !cancelled && setExecSummaryLoading(false));
    api
      .getExecutiveSummary(id, activeFilters)
      .then((res) => {
        if (cancelled) return;
        execAiArrived = true;
        setExecSummary(res);
        setExecAiUpgrading(false);
      })
      .catch(() => {
        /* AI enhancement failed — the deterministic summary remains */
        if (!cancelled) setExecAiUpgrading(false);
      });

    // Recommendations follow the same two-phase pattern.
    setRecommendationsLoading(true);
    setRecsAiUpgrading(false);
    let recsAiArrived = false;
    api
      .getRecommendations(id, activeFilters, { use_ai: false })
      .then((res) => {
        if (cancelled || recsAiArrived) return;
        setRecommendations(res.recommendations);
        setRecsAiUpgrading(true);
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to generate recommendations"))
      .finally(() => !cancelled && setRecommendationsLoading(false));
    api
      .getRecommendations(id, activeFilters)
      .then((res) => {
        if (cancelled) return;
        recsAiArrived = true;
        setRecommendations(res.recommendations);
        setRecsAiUpgrading(false);
      })
      .catch(() => {
        if (!cancelled) setRecsAiUpgrading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, filters, detail]);

  /* ───────────────────── Loading skeleton ───────────────────── */
  if (!detail) {
    return (
      <div className="space-y-8">
        {/* Unified Header Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-space-4">
          <div className="lg:col-span-3">
            <Skeleton className="h-44 rounded-2xl" />
          </div>
          <div className="lg:col-span-7">
            <Skeleton className="h-44 rounded-2xl" />
          </div>
        </div>
        {/* AI Workspace skeleton */}
        <Skeleton className="h-96 rounded-2xl" />
        {/* Visualizations skeleton */}
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  const s = detail.stats;

  return (
    <div className="space-y-space-6">
      {/* ═══════════════════════════════════════════════════════════
          Unified Dashboard Header (Dataset Hero + Health Score)
          ═══════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-space-4 items-stretch">
        <div className="lg:col-span-3">
          <MemoizedDatasetHero
            detail={detail}
            aiTitle={execSummary?.dataset_title}
            aiTitleLoading={execSummaryLoading && !execSummary}
            aiDescription={execSummary?.dataset_description}
            aiDescriptionLoading={execSummaryLoading && !execSummary}
            aiUpgrading={execAiUpgrading}
          />
        </div>
        <div className="lg:col-span-7">
          <MemoizedHealthScoreCard data={healthScore} loading={healthScoreLoading && !healthScore} />
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
          1. AI INSIGHTS WORKSPACE 🤖 — Centerpiece (Highest Emphasis)
          ═══════════════════════════════════════════════════════════ */}
      <div id="ai-workspace-container">
        <MemoizedAiInsightsWorkspace
          execSummary={execSummary}
          execSummaryLoading={execSummaryLoading}
          execAiUpgrading={execAiUpgrading}
          insights={insights}
          insightsLoading={insightsLoading}
          recommendations={recommendations}
          recommendationsLoading={recommendationsLoading}
          recsAiUpgrading={recsAiUpgrading}
          selectedChart={selectedExplainChart}
          onClearSelectedChart={handleClearSelectedChart}
          datasetId={id}
          filters={filters}
          onViewChart={handleViewChart}
        />
      </div>

      {/* ═══════════════════════════════════════════════════════════
          2. VISUAL ANALYTICS & RAW DATA WORKSPACE (Large Spacing)
          ═══════════════════════════════════════════════════════════ */}
      <div>
        <MemoizedVisualAnalytics
          charts={charts}
          chartsLoading={chartsLoading}
          datasetId={id}
          filters={filters}
          highlightChartId={highlightChartId}
          onExplainChart={handleExplainChart}
          options={options}
          onFiltersChange={setFilters}
          stats={s}
          preview={preview}
          columns={detail.columns_profile}
        />
      </div>
    </div>
  );
}
