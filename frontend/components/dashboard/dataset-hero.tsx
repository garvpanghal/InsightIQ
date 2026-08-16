"use client";

import * as React from "react";
import Link from "next/link";
import { FileSpreadsheet, RefreshCw, Upload, Rows3, Columns3, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DatasetDetail } from "@/lib/types";
import { formatInt } from "@/lib/utils";

interface DatasetHeroProps {
  detail: DatasetDetail;
  aiTitle?: string;
  aiTitleLoading?: boolean;
  aiDescription?: string;
  aiDescriptionLoading?: boolean;
  /** True while deterministic content is shown and AI enhancement is in flight. */
  aiUpgrading?: boolean;
  onReanalyze?: () => void;
}

export function DatasetHero({
  detail,
  aiTitle,
  aiTitleLoading,
  aiDescription,
  aiDescriptionLoading,
  aiUpgrading,
  onReanalyze,
}: DatasetHeroProps) {
  const s = detail.stats;

  // Use AI title if available and non-empty, otherwise fall back to the dataset name
  const displayTitle = aiTitle && aiTitle.trim() ? aiTitle.trim() : detail.name;
  const hasAiTitle = !!(aiTitle && aiTitle.trim());
  const displayDescription = aiDescription && aiDescription.trim() ? aiDescription.trim() : null;
  const hasAiDescription = !!displayDescription;

  return (
    <Card className="h-full border border-border/60 bg-card p-space-4 shadow-xs flex flex-col justify-between gap-space-4">
      <div className="space-y-space-4">
        {/* ── Title & Description ── */}
        <div className="space-y-2">
          {/* Primary heading */}
          <div className="flex items-start gap-2">
            {hasAiTitle && (
              <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5 animate-pulse" />
            )}
            <div className="min-w-0 flex-1">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
                {aiTitleLoading ? (
                  <span className="inline-block w-32 h-5 bg-muted/60 rounded animate-pulse" />
                ) : (
                  displayTitle
                )}
              </h1>

              {/* AI-generated one-line description */}
              {aiDescriptionLoading ? (
                <div className="mt-1.5 space-y-1">
                  <span className="inline-block w-full h-3 bg-muted/40 rounded animate-pulse" />
                </div>
              ) : hasAiDescription ? (
                <p className="mt-1 text-xs sm:text-sm text-muted-foreground leading-snug line-clamp-2">
                  {displayDescription}
                </p>
              ) : null}

              {/* Subtle indicator while the AI-enhanced version is generating */}
              {aiUpgrading && (
                <p className="mt-1 flex items-center gap-1 text-[10px] font-medium text-primary/80">
                  <Sparkles className="h-3 w-3 animate-pulse" />
                  AI enhancing&hellip;
                </p>
              )}
            </div>
          </div>

          {/* Original filename — secondary metadata */}
          <div className="inline-flex items-center gap-1.5 rounded bg-secondary/70 border border-border/50 px-2 py-0.5 text-[10px] text-muted-foreground font-mono max-w-full truncate">
            <FileSpreadsheet className="h-3 w-3 text-primary/70 flex-shrink-0" />
            <span className="truncate">{detail.original_filename}</span>
          </div>
        </div>

        {/* ── Simplified Metadata: Rows + Cols ── */}
        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border/30">
          <div className="flex items-center gap-2 rounded-lg bg-muted/30 px-3 py-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Rows3 className="h-3.5 w-3.5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground leading-none">Rows</p>
              <p className="text-sm font-bold text-foreground tabular-nums mt-0.5">
                {formatInt(s.rows)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-muted/30 px-3 py-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Columns3 className="h-3.5 w-3.5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground leading-none">Columns</p>
              <p className="text-sm font-bold text-foreground tabular-nums mt-0.5">
                {formatInt(s.columns)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Actions ── */}
      <div className="flex flex-wrap items-center gap-2 pt-space-3 border-t border-border/40">
        {onReanalyze && (
          <Button variant="outline" size="sm" onClick={onReanalyze} className="gap-1.5 text-[10px] h-7 px-2.5">
            <RefreshCw className="h-3 w-3" />
            Re-analyze
          </Button>
        )}
        <Link href="/upload" className="flex-1 min-w-[80px]">
          <Button variant="outline" size="sm" className="w-full gap-1.5 text-[10px] h-7 px-2.5">
            <Upload className="h-3 w-3" />
            Upload New
          </Button>
        </Link>
      </div>
    </Card>
  );
}
