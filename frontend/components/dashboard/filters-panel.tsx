"use client";
import * as React from "react";
import { X, SlidersHorizontal } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { FilterOptions, FilterMap } from "@/lib/types";

interface Props {
  options: FilterOptions;
  value: FilterMap;
  onChange: (next: FilterMap) => void;
}

/** Sidebar filters — categorical (multi-select chips) + numeric (min/max range). */
export function FiltersPanel({ options, value, onChange }: Props) {
  const hasAny = Object.keys(value).length > 0;

  const toggleCategorical = (column: string, val: string) => {
    const current = Array.isArray(value[column]) ? (value[column] as string[]) : [];
    const next = current.includes(val) ? current.filter((v) => v !== val) : [...current, val];
    const copy = { ...value };
    if (next.length === 0) delete copy[column];
    else copy[column] = next;
    onChange(copy);
  };

  const setNumeric = (column: string, min: number, max: number, boundMin: number, boundMax: number) => {
    const copy = { ...value };
    if (min === boundMin && max === boundMax) {
      delete copy[column];
    } else {
      copy[column] = { min, max };
    }
    onChange(copy);
  };

  const noOptions = options.categorical.length === 0 && options.numeric.length === 0;

  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-center justify-between p-space-3 border-b border-border/40 pb-2">
        <CardTitle className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5 text-primary" /> Filters
        </CardTitle>
        {hasAny && (
          <Button variant="ghost" size="sm" onClick={() => onChange({})} className="h-7 text-[10px] px-2">
            Clear all
          </Button>
        )}
      </CardHeader>
      <CardContent className="p-space-3.5 space-y-4">
        {noOptions && (
          <p className="text-xs text-muted-foreground">
            No filterable columns detected in this dataset.
          </p>
        )}

        {options.categorical.map((opt) => {
          const selected = (value[opt.column] as string[]) || [];
          return (
            <div key={opt.column} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-foreground">{opt.column}</label>
                {selected.length > 0 && (
                  <button
                    onClick={() => {
                      const c = { ...value };
                      delete c[opt.column];
                      onChange(c);
                    }}
                    className="text-[10px] text-muted-foreground hover:text-foreground"
                  >
                    reset
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {opt.values.map((v) => {
                  const active = selected.includes(v);
                  return (
                    <button
                      key={v}
                      onClick={() => toggleCategorical(opt.column, v)}
                      className={`text-[10px] px-1.5 py-0.5 rounded-sm border transition ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background hover:bg-accent text-muted-foreground"
                      }`}
                    >
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {options.numeric.map((opt) => (
          <NumericRange
            key={opt.column}
            column={opt.column}
            boundMin={opt.min}
            boundMax={opt.max}
            value={value[opt.column] as { min?: number; max?: number } | undefined}
            onChange={(min, max) => setNumeric(opt.column, min, max, opt.min, opt.max)}
          />
        ))}

        {hasAny && (
          <div className="pt-2 border-t border-border/30">
            <p className="text-[10px] font-semibold text-muted-foreground mb-1.5">Active filters</p>
            <div className="flex flex-wrap gap-1">
              {Object.entries(value).map(([col, spec]) => (
                <Badge key={col} variant="default" className="gap-0.5 text-[9px] py-0 px-1.5 rounded-sm">
                  {col}
                  <button
                    onClick={() => {
                      const c = { ...value };
                      delete c[col];
                      onChange(c);
                    }}
                    className="ml-1 opacity-70 hover:opacity-100"
                    aria-label={`Remove filter ${col}`}
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface NumericProps {
  column: string;
  boundMin: number;
  boundMax: number;
  value?: { min?: number; max?: number };
  onChange: (min: number, max: number) => void;
}

function NumericRange({ column, boundMin, boundMax, value, onChange }: NumericProps) {
  const min = value?.min ?? boundMin;
  const max = value?.max ?? boundMax;

  const [localMin, setLocalMin] = React.useState(min);
  const [localMax, setLocalMax] = React.useState(max);

  React.useEffect(() => {
    setLocalMin(min);
    setLocalMax(max);
  }, [min, max]);

  const commit = (lo: number, hi: number) => {
    const clampedLo = Math.max(boundMin, Math.min(lo, boundMax));
    const clampedHi = Math.max(boundMin, Math.min(hi, boundMax));
    onChange(Math.min(clampedLo, clampedHi), Math.max(clampedLo, clampedHi));
  };

  return (
    <div className="space-y-1">
      <label className="block text-xs font-bold text-foreground">{column}</label>
      <div className="flex items-center gap-1.5">
        <input
          type="number"
          value={localMin}
          onChange={(e) => setLocalMin(Number(e.target.value))}
          onBlur={() => commit(localMin, localMax)}
          className="w-full h-7 rounded-sm border bg-background px-1.5 text-xs font-mono"
        />
        <span className="text-[10px] text-muted-foreground">to</span>
        <input
          type="number"
          value={localMax}
          onChange={(e) => setLocalMax(Number(e.target.value))}
          onBlur={() => commit(localMin, localMax)}
          className="w-full h-7 rounded-sm border bg-background px-1.5 text-xs font-mono"
        />
      </div>
      <div className="text-[9px] text-muted-foreground font-mono">
        range: {boundMin.toFixed(2)} – {boundMax.toFixed(2)}
      </div>
    </div>
  );
}
