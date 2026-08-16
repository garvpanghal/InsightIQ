"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface ChartData {
  labels: string[];
  values: number[];
  title: string;
}

interface PreviewChartProps {
  type: "area" | "bar" | "donut";
  data: ChartData;
  className?: string;
}

export function PreviewChart({ type, data, className }: PreviewChartProps) {
  const maxVal = Math.max(...data.values, 1);
  const height = 110;
  const width = 340;
  const padding = 15;
  const chartHeight = height - padding * 2;
  const chartWidth = width - padding * 2;

  // 1. Area Chart Renderer
  const renderAreaChart = () => {
    const points: string[] = [];
    const areaPoints: string[] = [];
    
    data.values.forEach((val, idx) => {
      const x = padding + (idx * (chartWidth / (data.values.length - 1)));
      const y = height - padding - (val / maxVal) * chartHeight;
      points.push(`${x},${y}`);
      areaPoints.push(`${x},${y}`);
    });

    // Close the area path for fill gradient
    if (data.values.length > 0) {
      const firstX = padding;
      const lastX = padding + chartWidth;
      const baseY = height - padding;
      areaPoints.unshift(`${firstX},${baseY}`);
      areaPoints.push(`${lastX},${baseY}`);
    }

    const pathData = `M ${points.join(" L ")}`;
    const areaPathData = `M ${areaPoints.join(" L ")} Z`;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto text-primary">
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Gridlines */}
        <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="currentColor" className="opacity-5" strokeWidth={1} />
        <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="currentColor" className="opacity-5" strokeWidth={1} />
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="currentColor" className="opacity-10" strokeWidth={1} />

        {/* Filled Area */}
        <motion.path
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1, ease: "easeOut" }}
          d={areaPathData}
          fill="url(#areaGrad)"
        />

        {/* Stroke Line */}
        <motion.path
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          d={pathData}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Data points */}
        {data.values.map((val, idx) => {
          const x = padding + (idx * (chartWidth / (data.values.length - 1)));
          const y = height - padding - (val / maxVal) * chartHeight;

          return (
            <circle
              key={idx}
              cx={x}
              cy={y}
              r="3"
              className="fill-background stroke-primary stroke-[1.5] cursor-pointer hover:r-[4.5] hover:stroke-[2.5] transition-all duration-fast"
            />
          );
        })}
      </svg>
    );
  };

  // 2. Bar Chart Renderer
  const renderBarChart = () => {
    const barWidth = chartWidth / data.values.length - 4.5;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto text-primary">
        {/* Gridlines */}
        <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="currentColor" className="opacity-5" strokeWidth={1} />
        <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="currentColor" className="opacity-5" strokeWidth={1} />
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="currentColor" className="opacity-10" strokeWidth={1} />

        {/* Bars */}
        {data.values.map((val, idx) => {
          const barHeight = (val / maxVal) * chartHeight;
          const x = padding + idx * (chartWidth / data.values.length) + 2.5;
          const y = height - padding - barHeight;

          return (
            <motion.rect
              key={idx}
              initial={{ height: 0, y: height - padding }}
              animate={{ height: barHeight, y: y }}
              transition={{ duration: 0.7, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              rx="1.5"
              className="fill-primary/85 hover:fill-primary transition-all duration-fast cursor-pointer"
            />
          );
        })}
      </svg>
    );
  };

  // 3. Donut Chart Renderer
  const renderDonutChart = () => {
    let accumulatedPercent = 0;
    const radius = 28;
    const cx = 35;
    const cy = 40;
    const colorsList = [
      "stroke-primary",
      "stroke-primary/75",
      "stroke-primary/45",
      "stroke-muted-foreground/30",
    ];

    return (
      <svg viewBox="0 0 200 80" className="w-full h-auto">
        {/* Donut Segment Ring */}
        <g transform="translate(10, 0)">
          {data.values.map((val, idx) => {
            const percent = val;
            const strokeDasharray = `${percent} ${100 - percent}`;
            const strokeDashoffset = 100 - accumulatedPercent + 25; // starts from 12 o'clock
            accumulatedPercent += percent;

            return (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={radius}
                fill="transparent"
                className={cn(colorsList[idx % colorsList.length], "transition-all duration-normal hover:stroke-[12] cursor-pointer")}
                strokeWidth="8"
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                pathLength="100"
              />
            );
          })}
          {/* Inner hole */}
          <circle cx={cx} cy={cy} r={radius - 4} className="fill-card" />
        </g>

        {/* Legend */}
        <g transform="translate(100, 10)">
          {data.labels.slice(0, 4).map((label, idx) => (
            <g key={idx} transform={`translate(0, ${idx * 16})`}>
              <rect
                width="7"
                height="7"
                rx="1.5"
                className={cn(
                  "fill-current",
                  idx === 0 && "text-primary",
                  idx === 1 && "text-primary/70",
                  idx === 2 && "text-primary/40",
                  idx === 3 && "text-muted-foreground/30"
                )}
              />
              <text x="15" y="7.5" className="fill-foreground text-[9px] font-semibold">
                {label} ({data.values[idx]}%)
              </text>
            </g>
          ))}
        </g>
      </svg>
    );
  };

  return (
    <div className={cn("flex flex-col gap-space-1.5", className)}>
      <span className="text-[11px] font-bold text-foreground border-b border-border/60 pb-space-1 tracking-tight">
        {data.title}
      </span>
      <div className="flex-1 flex items-center justify-center p-space-1">
        {type === "area" && renderAreaChart()}
        {type === "bar" && renderBarChart()}
        {type === "donut" && renderDonutChart()}
      </div>
    </div>
  );
}
export default PreviewChart;
