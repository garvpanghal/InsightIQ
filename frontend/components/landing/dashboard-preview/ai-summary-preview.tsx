"use client";

import { motion } from "framer-motion";
import { Sparkles, Terminal, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface AiSummaryPreviewProps {
  insights?: string[];
  visible: boolean;
}

export function AiSummaryPreview({ insights, visible }: AiSummaryPreviewProps) {
  if (!visible || !insights) return null;

  const container = {
    hidden: { opacity: 0, y: 10 },
    show: {
      opacity: 1,
      y: 0,
      transition: {
        staggerChildren: 0.08,
        duration: 0.4,
        ease: "easeOut",
      },
    },
  };

  const item = {
    hidden: { opacity: 0, x: -6 },
    show: { opacity: 1, x: 0, transition: { duration: 0.25 } },
  };

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="rounded-xl border border-primary/30 bg-primary/[0.04] p-space-4 text-left shadow-md relative overflow-hidden hover:border-primary/50 transition-colors"
    >
      {/* Subtle radial gradient */}
      <div className="absolute right-0 top-0 w-20 h-20 bg-primary/5 rounded-full blur-lg pointer-events-none" />

      <div className="flex items-center gap-space-3 font-bold text-xs text-primary mb-space-3 uppercase tracking-wider">
        <Sparkles className="h-4 w-4 text-primary animate-pulse" />
        <span>🤖 AI Summary</span>
      </div>

      <div className="flex flex-col gap-space-2">
        {insights.map((insight, idx) => {
          // Highlight key entities realistically
          const parts = insight.split(/(\bElectronics\b|\bAPAC\b|\bCustomer_ID\b|\bQ2\b|\bFiber Optic\b|\bContract_Type\b|\bPaid Search\b|\bCost_Per_Click\b|\bWinter Apparel\b|\bSupplier_Lead_Time\b)/);
          
          return (
            <motion.div
              key={idx}
              variants={item}
              className="flex items-start gap-space-2 text-xs leading-relaxed text-foreground"
            >
              <Terminal className="h-3.5 w-3.5 mt-0.5 text-muted-foreground flex-shrink-0" />
              <p className="flex-1 font-medium">
                {parts.map((part, pIdx) => {
                  const isKeyword = [
                    "Electronics",
                    "APAC",
                    "Customer_ID",
                    "Q2",
                    "Fiber Optic",
                    "Contract_Type",
                    "Paid Search",
                    "Cost_Per_Click",
                    "Winter Apparel",
                    "Supplier_Lead_Time",
                  ].includes(part);
                  return isKeyword ? (
                    <span key={pIdx} className="text-primary font-bold bg-primary/15 px-space-1 rounded">
                      {part}
                    </span>
                  ) : (
                    part
                  );
                })}
              </p>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-space-3 flex justify-end">
        <div className="inline-flex items-center gap-space-2 text-[10px] font-bold text-primary hover:underline cursor-pointer">
          <span>Ask Copilot for recommendations</span>
          <ArrowRight className="h-3 w-3" />
        </div>
      </div>
    </motion.div>
  );
}
export default AiSummaryPreview;
