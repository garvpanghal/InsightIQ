"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  X,
  Eye,
  ListChecks,
  Briefcase,
  ShieldAlert,
  Lightbulb,
  Gauge,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import type { ChartExplainResponse, ChartSpec, ExplainConfidence, FilterMap } from "@/lib/types";

const confidenceVariant: Record<ExplainConfidence, "success" | "warn" | "danger"> = {
  High: "success",
  Medium: "warn",
  Low: "danger",
};

function usePortalTarget() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return mounted ? document.body : null;
}

/** A small "Explain" trigger + slide-over panel that interprets the actual data
 * behind a chart (see backend `chart_explain_service.py`). Rendered via portal
 * so the fixed-position panel isn't clipped by any animated ancestor card. */
export function ExplainChartButton({
  datasetId,
  chart,
  filters,
}: {
  datasetId?: string;
  chart: ChartSpec;
  filters?: FilterMap;
}) {
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [data, setData] = React.useState<ChartExplainResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const portalTarget = usePortalTarget();

  async function handleOpen() {
    setOpen(true);
    if (!datasetId || data) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.explainChart(datasetId, chart.kind, chart.columns ?? {}, filters);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to explain this chart");
    } finally {
      setLoading(false);
    }
  }

  // Filters changing means the explanation is stale — refetch next time it's opened.
  React.useEffect(() => {
    setData(null);
  }, [filters]);

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
        title="Explain this chart"
      >
        <Sparkles className="h-3 w-3" />
        Explain
      </button>

      {portalTarget &&
        createPortal(
          <AnimatePresence>
            {open && (
              <>
                <motion.div
                  key="backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="fixed inset-0 z-50 bg-black/40"
                  onClick={() => setOpen(false)}
                />
                <motion.div
                  key="panel"
                  initial={{ x: "100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "100%" }}
                  transition={{ type: "tween", duration: 0.3, ease: "easeOut" }}
                  className="fixed right-0 top-0 z-50 h-full w-full max-w-md overflow-y-auto border-l bg-background shadow-2xl"
                >
                  <div className="flex items-start justify-between gap-3 border-b p-5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
                        <Sparkles className="h-3.5 w-3.5" />
                        Explain Chart
                      </div>
                      <h2 className="mt-1 truncate text-base font-semibold">{chart.title}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="shrink-0 rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
                      aria-label="Close"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="p-5">
                    {loading && (
                      <div className="space-y-4">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                      </div>
                    )}

                    {!loading && error && (
                      <p className="text-sm text-red-500">{error}</p>
                    )}

                    {!loading && !error && data && <ExplainSections data={data} />}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>,
          portalTarget,
        )}
    </>
  );
}

function Section({
  icon,
  title,
  tone,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  tone: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className={cn("flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide", tone)}>
        {icon}
        {title}
      </div>
      {children}
    </div>
  );
}

function ExplainSections({ data }: { data: ChartExplainResponse }) {
  return (
    <div className="space-y-5">
      <Section icon={<Eye className="h-3.5 w-3.5" />} title="Overview" tone="text-muted-foreground">
        <p className="text-sm">{data.overview}</p>
      </Section>

      {data.key_findings.length > 0 && (
        <Section icon={<ListChecks className="h-3.5 w-3.5" />} title="Key Findings" tone="text-primary">
          <ul className="space-y-1.5">
            {data.key_findings.map((f, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <span className="mt-0.5 shrink-0 text-primary">•</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {data.business_interpretation && (
        <Section icon={<Briefcase className="h-3.5 w-3.5" />} title="Business Interpretation" tone="text-muted-foreground">
          <p className="rounded-lg border bg-muted/40 p-3 text-sm">{data.business_interpretation}</p>
        </Section>
      )}

      {data.potential_risks.length > 0 && (
        <Section icon={<ShieldAlert className="h-3.5 w-3.5" />} title="Potential Risks" tone="text-red-500">
          <ul className="space-y-1.5">
            {data.potential_risks.map((r, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <span className="mt-0.5 shrink-0 text-red-500">•</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {data.recommendations.length > 0 && (
        <Section icon={<Lightbulb className="h-3.5 w-3.5" />} title="Recommendations" tone="text-amber-500">
          <ul className="space-y-1.5">
            {data.recommendations.map((r, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <span className="mt-0.5 shrink-0 text-amber-500">•</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section icon={<Gauge className="h-3.5 w-3.5" />} title="Confidence Level" tone="text-muted-foreground">
        <div className="flex items-center gap-2">
          <Badge variant={confidenceVariant[data.confidence]}>{data.confidence}</Badge>
          <p className="text-xs text-muted-foreground">{data.confidence_reason}</p>
        </div>
      </Section>
    </div>
  );
}
