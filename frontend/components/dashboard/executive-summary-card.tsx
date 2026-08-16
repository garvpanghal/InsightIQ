"use client";
import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Sparkles,
  ShieldAlert,
  Rocket,
  ListChecks,
  Flag,
  ChevronDown,
  Users,
  Database,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatInt } from "@/lib/utils";
import type { ExecutiveSummaryResponse, ScoreStatus, SummarySection } from "@/lib/types";

const badgeVariant: Record<ScoreStatus, "success" | "default" | "warn" | "danger"> = {
  Excellent: "success",
  Good: "default",
  Fair: "warn",
  Poor: "danger",
};

const sectionIcon: Record<string, React.ReactNode> = {
  key_findings: <Sparkles className="h-4 w-4" />,
  risks: <ShieldAlert className="h-4 w-4" />,
  opportunities: <Rocket className="h-4 w-4" />,
  next_steps: <ListChecks className="h-4 w-4" />,
  conclusion: <Flag className="h-4 w-4" />,
};

const sectionTone: Record<string, string> = {
  key_findings: "text-primary",
  risks: "text-red-500",
  opportunities: "text-emerald-500",
  next_steps: "text-amber-500",
  conclusion: "text-muted-foreground",
};

function ExpandableSection({ section, defaultOpen = false }: { section: SummarySection; defaultOpen?: boolean }) {
  const [open, setOpen] = React.useState(defaultOpen);
  const hasContent = section.paragraphs.length > 0 || section.items.length > 0;
  if (!hasContent) return null;

  return (
    <div className="rounded-lg border">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
        aria-expanded={open}
      >
        <span className={cn("flex items-center gap-2 text-sm font-medium", sectionTone[section.key])}>
          {sectionIcon[section.key]}
          {section.title}
        </span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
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
            <div className="space-y-2 px-4 pb-4 text-sm text-muted-foreground">
              {section.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              {section.items.length > 0 && (
                <ul className="space-y-2">
                  {section.items.map((it, i) => (
                    <li key={i} className="flex gap-2">
                      <span className={cn("mt-0.5 shrink-0", sectionTone[section.key])}>•</span>
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ExecutiveSummaryCard({
  data,
  loading = false,
}: {
  data: ExecutiveSummaryResponse | null;
  loading?: boolean;
}) {
  if (loading || !data) {
    return (
      <Card>
        <CardContent className="p-6 space-y-4">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <Skeleton className="h-3 w-2/3" />
        </CardContent>
      </Card>
    );
  }

  const overview = data.sections.find((s) => s.key === "overview");
  const otherSections = data.sections.filter((s) => s.key !== "overview");
  const { highlights } = data;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <FileText className="h-4 w-4 text-primary" />
          Executive Summary
        </CardTitle>
        <Badge variant={badgeVariant[highlights.quality_status]}>{highlights.quality_status}</Badge>
      </CardHeader>

      <CardContent className="pt-2 space-y-5">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="gap-1.5 py-1">
            <Database className="h-3 w-3" />
            {formatInt(highlights.records)} records
          </Badge>
          <Badge variant="outline" className="gap-1.5 py-1">
            <ListChecks className="h-3 w-3" />
            {highlights.variables} variables
          </Badge>
          <Badge variant="outline" className="gap-1.5 py-1">
            Quality {highlights.quality_score}/100
          </Badge>
          {highlights.primary_measure && (
            <Badge variant="secondary" className="gap-1.5 py-1">
              <Sparkles className="h-3 w-3" />
              Primary measure: {highlights.primary_measure}
            </Badge>
          )}
          {highlights.primary_dimension && (
            <Badge variant="secondary" className="gap-1.5 py-1">
              <Users className="h-3 w-3" />
              Primary dimension: {highlights.primary_dimension}
            </Badge>
          )}
        </div>

        {overview && (overview.paragraphs.length > 0 || overview.items.length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-2 text-sm leading-relaxed"
          >
            {overview.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </motion.div>
        )}

        <div className="space-y-2.5">
          {otherSections.map((section, i) => (
            <motion.div
              key={section.key}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
            >
              <ExpandableSection section={section} defaultOpen={section.key === "key_findings"} />
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
