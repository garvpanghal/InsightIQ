"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  className?: string;
  variant?: "default" | "inline";
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className,
  variant = "default",
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "flex flex-col items-center justify-center text-center gap-3 py-8 px-4",
        variant === "inline" && "py-4",
        className
      )}
    >
      {icon && (
        <div className={cn("flex h-12 w-12 items-center justify-center rounded-full bg-muted", icon ? "text-muted-foreground" : "")}>
          {icon}
        </div>
      )}
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground max-w-sm">{description}</p>
        )}
      </div>
      {(action || secondaryAction) && (
        <div className="mt-4 flex flex-col sm:flex-row items-center gap-2">
          {action}
          {secondaryAction}
        </div>
      )}
    </motion.div>
  );
}

// Pre-built empty states for common scenarios
export function EmptyStateNoData({
  action,
}: {
  action?: React.ReactNode;
}) {
  return (
    <EmptyState
      icon={<svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>}
      title="No data yet"
      description="Get started by uploading your first dataset."
      action={action}
    />
  );
}

export function EmptyStateNoResults({
  action,
}: {
  action?: React.ReactNode;
}) {
  return (
    <EmptyState
      icon={<svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>}
      title="No results found"
      description="Try adjusting your search or filters."
      action={action}
    />
  );
}

export function EmptyStateError({
  message = "Something went wrong",
  action,
}: {
  message?: string;
  action?: React.ReactNode;
}) {
  return (
    <EmptyState
      icon={<svg className="h-6 w-6 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
      title="Unable to load"
      description={message}
      action={action}
    />
  );
}

export function EmptyStateLoading() {
  return (
    <EmptyState
      variant="inline"
      className="animate-pulse"
      title="Loading…"
    />
  );
}