import * as React from "react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

interface Props {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  tone?: "default" | "primary" | "success" | "warn" | "danger";
}

const toneMap: Record<NonNullable<Props["tone"]>, string> = {
  default: "text-foreground",
  primary: "text-primary",
  success: "text-emerald-500",
  warn: "text-amber-500",
  danger: "text-red-500",
};

export function StatCard({ label, value, hint, icon, tone = "default" }: Props) {
  return (
    <Card className="transition hover:shadow-md">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </span>
          {icon && <span className={cn("opacity-70", toneMap[tone])}>{icon}</span>}
        </div>
        <div className={cn("mt-2 text-2xl md:text-3xl font-semibold tracking-tight font-mono", toneMap[tone])}>
          {value}
        </div>
        {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
}
