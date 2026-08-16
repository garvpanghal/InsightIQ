"use client";
import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Search,
  ChevronDown,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  TrendingUp,
  ShieldAlert,
  Database,
  Users,
  ShoppingCart,
  Settings,
  LineChart,
  BarChart3,
  ArrowUpRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useRecommendationState } from "@/hooks/use-recommendation-state";
import type { Recommendation, RecommendationPriority } from "@/lib/types";

const SECTION_ORDER = ["business_growth", "sales", "customer", "operations", "forecasting", "risk", "data_quality"];

const SECTION_META: Record<string, { label: string; icon: React.ReactNode }> = {
  business_growth: { label: "Business Growth", icon: <TrendingUp className="h-4 w-4" /> },
  risk: { label: "Risk", icon: <ShieldAlert className="h-4 w-4" /> },
  data_quality: { label: "Data Quality", icon: <Database className="h-4 w-4" /> },
  customer: { label: "Customer", icon: <Users className="h-4 w-4" /> },
  sales: { label: "Sales", icon: <ShoppingCart className="h-4 w-4" /> },
  operations: { label: "Operations", icon: <Settings className="h-4 w-4" /> },
  forecasting: { label: "Forecasting", icon: <LineChart className="h-4 w-4" /> },
};

const CATEGORY_LABELS: Record<string, string> = {
  revenue_optimization: "Revenue Optimization",
  profit_improvement: "Profit Improvement",
  inventory: "Inventory",
  customer_segmentation: "Customer Segmentation",
  regional_performance: "Regional Performance",
  product_performance: "Product Performance",
  data_quality: "Data Quality",
  risk_alert: "Risk Alert",
  trend_opportunity: "Trend Opportunity",
  forecast_prep: "Forecast Preparation",
};

const PRIORITY_ORDER: Record<RecommendationPriority, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
const PRIORITY_VARIANT: Record<RecommendationPriority, "danger" | "warn" | "default" | "secondary"> = {
  Critical: "danger",
  High: "warn",
  Medium: "default",
  Low: "secondary",
};

type SortMode = "priority" | "confidence";

export function RecommendationsPanel({
  recommendations,
  loading = false,
  datasetId,
  onViewChart,
}: {
  recommendations: Recommendation[];
  loading?: boolean;
  datasetId: string;
  onViewChart?: (chartId: string) => void;
}) {
  const [search, setSearch] = React.useState("");
  const [sortMode, setSortMode] = React.useState<SortMode>("priority");
  const [activeCategories, setActiveCategories] = React.useState<Set<string>>(new Set());
  const [showCompleted, setShowCompleted] = React.useState(true);
  const { isBookmarked, isCompleted, toggleBookmark, toggleCompleted } = useRecommendationState(datasetId);

  const categories = React.useMemo(
    () => Array.from(new Set(recommendations.map((r) => r.category))),
    [recommendations],
  );

  const filtered = React.useMemo(() => {
    let list = recommendations;
    if (activeCategories.size > 0) {
      list = list.filter((r) => activeCategories.has(r.category));
    }
    if (!showCompleted) {
      list = list.filter((r) => !isCompleted(r.id));
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.summary.toLowerCase().includes(q) ||
          r.explanation.toLowerCase().includes(q) ||
          r.evidence.columns.some((c) => c.toLowerCase().includes(q)),
      );
    }
    const sorted = [...list].sort((a, b) =>
      sortMode === "priority"
        ? PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || b.confidence - a.confidence
        : b.confidence - a.confidence,
    );
    return sorted;
    // isCompleted intentionally omitted from deps — it reads live localStorage state via `state`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recommendations, activeCategories, showCompleted, search, sortMode, isCompleted]);

  const grouped = React.useMemo(() => {
    const map = new Map<string, Recommendation[]>();
    for (const r of filtered) {
      if (!map.has(r.section)) map.set(r.section, []);
      map.get(r.section)!.push(r);
    }
    return SECTION_ORDER.filter((s) => map.has(s)).map((s) => ({ section: s, items: map.get(s)! }));
  }, [filtered]);

  function toggleCategory(cat: string) {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 space-y-3">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (recommendations.length === 0) {
    return (
      <Card>
        <CardContent className="p-10 text-center">
          <Sparkles className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium">No recommendations yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Nothing in this dataset currently matches a recognizable business pattern.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search recommendations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant={sortMode === "priority" ? "secondary" : "outline"}
            size="sm"
            onClick={() => setSortMode("priority")}
          >
            Priority
          </Button>
          <Button
            type="button"
            variant={sortMode === "confidence" ? "secondary" : "outline"}
            size="sm"
            onClick={() => setSortMode("confidence")}
          >
            Confidence
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => setShowCompleted((v) => !v)}>
            {showCompleted ? "Hide completed" : "Show completed"}
          </Button>
        </div>
      </div>

      {categories.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button key={cat} type="button" onClick={() => toggleCategory(cat)}>
              <Badge variant={activeCategories.has(cat) ? "default" : "outline"} className="cursor-pointer">
                {CATEGORY_LABELS[cat] ?? cat}
              </Badge>
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">No recommendations match your search or filters.</p>
      )}

      <div className="space-y-6">
        {grouped.map(({ section, items }) => (
          <div key={section} className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              {SECTION_META[section]?.icon}
              {SECTION_META[section]?.label ?? section}
              <Badge variant="outline">{items.length}</Badge>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              {items.map((rec, i) => (
                <motion.div
                  key={rec.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.03 }}
                >
                  <RecommendationCard
                    rec={rec}
                    bookmarked={isBookmarked(rec.id)}
                    completed={isCompleted(rec.id)}
                    onToggleBookmark={() => toggleBookmark(rec.id)}
                    onToggleCompleted={() => toggleCompleted(rec.id)}
                    onViewChart={onViewChart}
                  />
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecommendationCard({
  rec,
  bookmarked,
  completed,
  onToggleBookmark,
  onToggleCompleted,
  onViewChart,
}: {
  rec: Recommendation;
  bookmarked: boolean;
  completed: boolean;
  onToggleBookmark: () => void;
  onToggleCompleted: () => void;
  onViewChart?: (chartId: string) => void;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Card className={cn("transition-opacity", completed && "opacity-60")}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              <Badge variant={PRIORITY_VARIANT[rec.priority]}>{rec.priority}</Badge>
              <Badge variant="outline">{CATEGORY_LABELS[rec.category] ?? rec.category}</Badge>
              <span className="text-xs text-muted-foreground">{rec.confidence}% confidence</span>
            </div>
            <button type="button" onClick={() => setOpen((o) => !o)} className="text-left">
              <h3 className={cn("text-sm font-semibold leading-snug", completed && "line-through")}>{rec.title}</h3>
            </button>
            <p className="mt-1 text-sm text-muted-foreground">{rec.summary}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onToggleCompleted}
              className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
              title={completed ? "Mark as not completed" : "Mark as completed"}
            >
              {completed ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Circle className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleBookmark}
              className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
              title={bookmarked ? "Remove bookmark" : "Bookmark"}
            >
              {bookmarked ? <BookmarkCheck className="h-4 w-4 text-primary" /> : <Bookmark className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="mt-2 flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          aria-expanded={open}
        >
          {open ? "Hide details" : "View details"}
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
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
              <div className="mt-3 space-y-3 border-t pt-3 text-sm">
                <p>{rec.explanation}</p>

                <div className="rounded-lg border bg-muted/40 p-3">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Why this was generated
                  </p>
                  <p>{rec.why_generated}</p>
                </div>

                <div className="rounded-lg border bg-muted/40 p-3">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Expected business impact
                  </p>
                  <p>{rec.expected_impact}</p>
                </div>

                {rec.evidence.metrics.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {rec.evidence.metrics.map((m, i) => (
                      <Badge key={i} variant="outline" className="gap-1">
                        <BarChart3 className="h-3 w-3" />
                        {m.label}: {m.value}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">Suggested next action</p>
                  <p>{rec.next_action}</p>
                </div>

                {rec.evidence.related_chart_id && onViewChart && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => onViewChart(rec.evidence.related_chart_id!)}
                  >
                    View supporting chart
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
