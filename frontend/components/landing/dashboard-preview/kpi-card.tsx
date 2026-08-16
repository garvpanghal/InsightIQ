"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

interface KpiCardProps {
  label: string;
  value: string;
  change: string;
  isPositive?: boolean;
  icon?: React.ReactNode;
}

export function KpiCard({ label, value, change, isPositive = true, icon }: KpiCardProps) {
  return (
    <Card className="transition-all duration-normal ease-out hover:shadow-md hover:-translate-y-0.5 border border-border/60 bg-card/60 group hover:border-primary/20">
      <CardContent className="p-space-3 pt-space-4 flex flex-col justify-between h-full">
        <div className="flex items-center justify-between gap-space-2">
          <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground truncate">
            {label}
          </span>
          {icon && (
            <span className="opacity-60 text-muted-foreground group-hover:text-primary transition-colors duration-normal flex-shrink-0">
              {icon}
            </span>
          )}
        </div>
        <div className="mt-space-2 flex items-baseline justify-between gap-space-1.5 flex-wrap">
          <span className="text-lg md:text-xl font-bold tracking-tight font-mono text-foreground leading-none">
            {value}
          </span>
          <span
            className={cn(
              "text-[9px] font-bold px-space-1.5 py-space-0.5 rounded-md leading-none",
              isPositive 
                ? "text-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/20" 
                : "text-red-500 bg-red-500/10 dark:bg-red-500/20"
            )}
          >
            {change}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
export default KpiCard;
