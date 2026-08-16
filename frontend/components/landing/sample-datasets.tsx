"use client";

import { FileSpreadsheet } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DatasetItem {
  id: string;
  name: string;
  fileName: string;
  stats: {
    rows: string;
    cols: string;
    quality: string;
    customMetricName: string;
    customMetricValue: string;
  };
  healthScore: number;
  healthLevel: "Excellent" | "Good" | "Fair" | "Poor";
  insights: string[];
  chartData: {
    labels: string[];
    values: number[];
    title: string;
  };
  secondaryChartData: {
    labels: string[];
    values: number[];
    title: string;
  };
}

export const SAMPLE_DATASETS: DatasetItem[] = [
  {
    id: "sales",
    name: "Sales Analytics",
    fileName: "global_sales_2025.csv",
    stats: {
      rows: "24,520",
      cols: "12",
      quality: "94%",
      customMetricName: "Total Revenue",
      customMetricValue: "$1.24M",
    },
    healthScore: 94,
    healthLevel: "Excellent",
    insights: [
      "Revenue concentrated in Electronics (38% of total).",
      "APAC margins are declining (-4.2% QoQ).",
      "Customer_ID has missing values (0.15% missing).",
      "Strong sales growth in Q2 (+15% YoY).",
    ],
    chartData: {
      title: "Monthly Revenue (2025)",
      labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      values: [62000, 78000, 94000, 89000, 105000, 120000, 115000, 98000, 110000, 125000, 138000, 150000],
    },
    secondaryChartData: {
      title: "Sales by Region",
      labels: ["North America", "Europe", "APAC", "LATAM"],
      values: [45, 25, 20, 10],
    },
  },
  {
    id: "churn",
    name: "Customer Churn",
    fileName: "telecom_customer_churn.xlsx",
    stats: {
      rows: "8,450",
      cols: "15",
      quality: "89%",
      customMetricName: "Avg Tenure",
      customMetricValue: "32.4 mos",
    },
    healthScore: 89,
    healthLevel: "Good",
    insights: [
      "High churn rate among Fiber Optic customers (22.5%).",
      "Support ticket count strongly correlates with churn risk.",
      "Contract_Type has missing values (0.4% missing).",
      "Auto-pay discount reduces churn probability by 65%.",
    ],
    chartData: {
      title: "Churn by Contract Type (%)",
      labels: ["Month-to-Month", "One Year", "Two Year"],
      values: [42.7, 11.2, 2.8],
    },
    secondaryChartData: {
      title: "Risk Level Distribution",
      labels: ["Low Risk", "Medium Risk", "High Risk"],
      values: [65, 22, 13],
    },
  },
  {
    id: "marketing",
    name: "Marketing Campaign",
    fileName: "q2_ad_spend_conversions.csv",
    stats: {
      rows: "15,310",
      cols: "9",
      quality: "97%",
      customMetricName: "Avg ROAS",
      customMetricValue: "3.8x",
    },
    healthScore: 97,
    healthLevel: "Excellent",
    insights: [
      "Paid Search yields highest ROAS (4.6x).",
      "Social Media click-through rate peaked in May.",
      "Cost_Per_Click has missing values (0.02% missing).",
      "Email marketing conversion remains stable at 2.4%.",
    ],
    chartData: {
      title: "Conversions by Channel",
      labels: ["Paid Search", "Social Ads", "Email", "Affiliates", "Organic"],
      values: [4800, 3200, 2400, 1200, 1900],
    },
    secondaryChartData: {
      title: "CTR Trend by Month (%)",
      labels: ["Apr", "May", "Jun"],
      values: [1.8, 2.6, 2.1],
    },
  },
  {
    id: "retail",
    name: "Retail Inventory",
    fileName: "store_inventory_levels.csv",
    stats: {
      rows: "32,100",
      cols: "14",
      quality: "91%",
      customMetricName: "Stockout Rate",
      customMetricValue: "5.6%",
    },
    healthScore: 91,
    healthLevel: "Excellent",
    insights: [
      "Overstock condition in Winter Apparel categories.",
      "Reorder alerts triggered for 42 high-demand items.",
      "Supplier_Lead_Time has missing values (1.2% missing).",
      "Electronics inventory turnover rate increased by 20%.",
    ],
    chartData: {
      title: "Stock Levels by Category",
      labels: ["Apparel", "Electronics", "Home & Kitchen", "Beauty", "Sports"],
      values: [18400, 9200, 12100, 5400, 7800],
    },
    secondaryChartData: {
      title: "Inventory Turn Rate (x)",
      labels: ["Apparel", "Electronics", "Home", "Beauty", "Sports"],
      values: [2.1, 4.8, 3.2, 3.6, 2.9],
    },
  },
];

interface SampleDatasetsProps {
  selectedId?: string;
  onSelect: (dataset: DatasetItem) => void;
  disabled?: boolean;
}

export function SampleDatasets({ selectedId, onSelect, disabled }: SampleDatasetsProps) {
  return (
    <div className="flex flex-col gap-space-2 text-left">
      <span className="text-xs font-semibold text-muted-foreground/80 tracking-wide uppercase">
        Or test with a sample dataset:
      </span>
      <div className="flex flex-wrap gap-space-2">
        {SAMPLE_DATASETS.map((dataset) => {
          const isSelected = selectedId === dataset.id;
          return (
            <button
              key={dataset.id}
              disabled={disabled}
              onClick={() => onSelect(dataset)}
              className={cn(
                "inline-flex items-center gap-space-1.5 rounded-lg border px-space-3 py-space-1.5 text-xs font-medium transition-all duration-normal ease-out focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                isSelected
                  ? "border-primary bg-primary/10 text-primary font-semibold shadow-sm"
                  : "border-border bg-background hover:bg-accent text-muted-foreground hover:text-foreground",
                disabled && "opacity-50 pointer-events-none"
              )}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>{dataset.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
