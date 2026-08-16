"use client";
import { motion } from "framer-motion";
import { Search, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { InsightCard } from "./insight-card";
import type { InsightCard as InsightCardType } from "@/lib/types";

function SeverityCount({ label, count, variant }: { label: string; count: number; variant: "danger" | "warn" | "secondary" }) {
  if (count === 0) return null;
  return (
    <Badge variant={variant} className="gap-1">
      {count} {label}
    </Badge>
  );
}

export function DetectivePanel({
  insights,
  loading = false,
  datasetId,
}: {
  insights: InsightCardType[];
  loading?: boolean;
  datasetId?: string;
}) {
  if (loading) {
    return (
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6 space-y-3">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-3 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (insights.length === 0) {
    return (
      <Card>
        <CardContent className="p-10 text-center">
          <ShieldCheck className="mx-auto mb-3 h-8 w-8 text-emerald-500" />
          <p className="text-sm font-medium">No significant issues detected</p>
          <p className="mt-1 text-sm text-muted-foreground">
            This dataset looks clean — no outliers, skew, or suspicious patterns stood out.
          </p>
        </CardContent>
      </Card>
    );
  }

  const high = insights.filter((i) => i.severity === "High").length;
  const medium = insights.filter((i) => i.severity === "Medium").length;
  const low = insights.filter((i) => i.severity === "Low").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Search className="h-4 w-4" />
        <span>
          {insights.length} finding{insights.length === 1 ? "" : "s"} across this dataset
        </span>
        <div className="ml-auto flex gap-1.5">
          <SeverityCount label="High" count={high} variant="danger" />
          <SeverityCount label="Medium" count={medium} variant="warn" />
          <SeverityCount label="Low" count={low} variant="secondary" />
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        {insights.map((insight, i) => (
          <motion.div
            key={insight.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.04 }}
          >
            <InsightCard insight={insight} defaultOpen={insight.severity === "High" && i === 0} datasetId={datasetId} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
