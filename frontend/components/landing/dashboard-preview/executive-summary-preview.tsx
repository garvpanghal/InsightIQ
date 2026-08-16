"use client";

import * as React from "react";
import { FileText, Sparkles, ShieldAlert, Rocket, ChevronDown, Database, ListChecks } from "lucide-react";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { motion, AnimatePresence } from "framer-motion";

interface SummarySection {
  key: string;
  title: string;
  items: string[];
  icon: React.ReactNode;
  tone: string;
}

interface ExecutiveSummaryPreviewProps {
  qualityStatus: "Excellent" | "Good" | "Fair" | "Poor";
  records: string;
  variables: string;
  qualityScore: number;
  overviewText: string;
  sections: SummarySection[];
}

export function ExecutiveSummaryPreview({
  qualityStatus,
  records,
  variables,
  qualityScore,
  overviewText,
  sections,
}: ExecutiveSummaryPreviewProps) {
  const [openSection, setOpenSection] = React.useState<string | null>("key_findings");

  const badgeVariant: Record<string, "success" | "default" | "warn" | "danger"> = {
    Excellent: "success",
    Good: "default",
    Fair: "warn",
    Poor: "danger",
  };

  return (
    <Card className="border border-border/60 bg-card overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between pb-space-2 p-space-4">
        <CardTitle className="flex items-center gap-space-3 text-xs font-bold text-foreground">
          <FileText className="h-4 w-4 text-primary" />
          Executive Summary
        </CardTitle>
        <Badge variant={badgeVariant[qualityStatus]}>{qualityStatus}</Badge>
      </CardHeader>

      <CardContent className="px-space-4 pb-space-4 pt-0 space-y-space-4">
        {/* Dataset Badges */}
        <div className="flex flex-wrap gap-space-2">
          <Badge variant="outline" className="gap-space-2 py-0.5 text-[9px] font-semibold">
            <Database className="h-3 w-3" />
            {records} records
          </Badge>
          <Badge variant="outline" className="gap-space-2 py-0.5 text-[9px] font-semibold">
            <ListChecks className="h-3 w-3" />
            {variables} columns
          </Badge>
          <Badge variant="outline" className="py-0.5 text-[9px] font-semibold">
            Quality: {qualityScore}/100
          </Badge>
        </div>

        {/* Overview text */}
        <p className="text-[11px] leading-loose text-muted-foreground">
          {overviewText}
        </p>

        {/* Expandable Sections */}
        <div className="space-y-space-2">
          {sections.map((sect) => {
            const isOpen = openSection === sect.key;
            return (
              <div key={sect.key} className="rounded-lg border border-border/60 overflow-hidden bg-background/30">
                <button
                  type="button"
                  onClick={() => setOpenSection(isOpen ? null : sect.key)}
                  className="flex w-full items-center justify-between gap-space-2 px-space-3 py-space-2 text-left"
                >
                  <span className={cn("flex items-center gap-space-3 text-[11px] font-bold", sect.tone)}>
                    {sect.icon}
                    {sect.title}
                  </span>
                  <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-normal", isOpen && "rotate-180")} />
                </button>
                
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      <div className="px-space-3 pb-space-3 pt-0 text-[10px] text-muted-foreground space-y-space-1">
                        {sect.items.map((item, idx) => (
                          <div key={idx} className="flex gap-space-1.5 items-start">
                            <span className={cn("mt-0.5 shrink-0", sect.tone)}>•</span>
                            <span className="leading-relaxed">{item}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
