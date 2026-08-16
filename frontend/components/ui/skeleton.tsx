"use client";
import { cn } from "@/lib/utils";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "circular" | "rectangular";
  lines?: number;
}

export function Skeleton({
  className,
  variant = "rectangular",
  lines = 1,
  ...props
}: SkeletonProps) {
  if (variant === "text" && lines > 1) {
    return (
      <div className={cn("space-y-2", className)} {...props}>
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "animate-pulse rounded-md bg-muted",
              i === lines - 1 && "w-3/4"
            )}
            style={{ height: "1rem" }}
          />
        ))}
      </div>
    );
  }

  if (variant === "circular") {
    return (
      <div
        className={cn(
          "animate-pulse rounded-full bg-muted",
          className
        )}
        {...props}
      />
    );
  }

  return (
    <div
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-xl border bg-card overflow-hidden", className)}>
      <Skeleton className="aspect-video w-full" />
      <div className="p-6 space-y-3">
        <Skeleton variant="text" className="h-4 w-3/4" />
        <Skeleton variant="text" className="h-4 w-1/2" />
        <Skeleton variant="text" lines={3} />
      </div>
    </div>
  );
}

export function SkeletonTable({
  rows = 5,
  cols = 4,
  className,
}: { rows?: number; cols?: number; className?: string }) {
  return (
    <div className={cn("rounded-lg border", className)}>
      <div className="p-4 border-b flex gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-24" />
        ))}
      </div>
      <div className="divide-y">
        {Array.from({ length: rows }).map((_, row) => (
          <div key={row} className="p-4 flex gap-4">
            {Array.from({ length: cols }).map((_, col) => (
              <Skeleton
                key={col}
                className={col === 0 ? "h-4 w-20" : "h-4 w-24"}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}