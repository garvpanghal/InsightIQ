"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

export interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  variant?: "default" | "compact" | "hero";
  children?: React.ReactNode;
}

export function SectionHeader({
  title,
  description,
  action,
  className,
  icon,
  badge,
  variant = "default",
  children,
}: SectionHeaderProps) {
  const baseStyles = "flex flex-col gap-1";
  const variantStyles = {
    default: "mb-6",
    compact: "mb-4",
    hero: "mb-8 max-w-2xl mx-auto text-center",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(baseStyles, variantStyles[variant], className)}
    >
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {icon && <span className="text-primary">{icon}</span>}
            <h2 className={cn(
              variant === "hero" ? "text-h1" : "text-h2",
              "font-semibold tracking-tight"
            )}>
              {title}
            </h2>
            {badge && <span>{badge}</span>}
          </div>
          {description && (
            <p className={cn(
              variant === "hero" ? "mt-3 text-lg-fluid text-muted-foreground" : "mt-1 text-sm text-muted-foreground"
            )}>
              {description}
            </p>
          )}
        </div>
        {action && (
          <div className="flex-shrink-0 ml-4">
            {action}
          </div>
        )}
      </div>
      {children}
    </motion.div>
  );
}

// Pre-built section header variants
export function SectionHeaderWithTabs({
  title,
  description,
  tabs,
  activeTab,
  onTabChange,
  action,
  className,
}: {
  title: string;
  description?: string;
  tabs: { id: string; label: string }[];
  activeTab: string;
  onTabChange: (id: string) => void;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <SectionHeader title={title} description={description} action={action} className={className}>
      <div className="mt-4" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
              activeTab === tab.id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </SectionHeader>
  );
}