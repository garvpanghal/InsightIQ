"use client";

import { motion } from "framer-motion";
import { FileSpreadsheet, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface UploadStageProps {
  progress: number;
  isCompleted: boolean;
}

export function UploadStage({ progress, isCompleted }: UploadStageProps) {
  return (
    <div className="w-full max-w-md mx-auto p-space-5 rounded-xl border border-border/60 bg-card/60 shadow-sm flex flex-col gap-space-4 select-none text-left">
      <div className="flex items-center justify-between border-b border-border/40 pb-space-3">
        <span className="text-xs font-bold text-foreground uppercase tracking-wider">
          Ingesting Data Stream
        </span>
        {isCompleted ? (
          <span className="inline-flex items-center gap-space-2 text-[10px] font-bold text-success">
            <CheckCircle2 className="h-3 w-3" />
            Uploaded
          </span>
        ) : (
          <span className="inline-flex items-center gap-space-2 text-[10px] font-semibold text-primary">
            <Loader2 className="h-3 w-3 animate-spin" />
            Transferring
          </span>
        )}
      </div>

      <div className="flex items-center gap-space-3">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary flex-shrink-0">
          <FileSpreadsheet className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-bold text-foreground truncate">
            Sales_Analytics_2025.xlsx
          </h4>
          <p className="text-[10px] text-muted-foreground mt-space-0.5">
            24,520 rows · 12 columns
          </p>
        </div>
      </div>

      {/* Dynamic Progress Bar */}
      <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden relative">
        <motion.div
          className="h-full bg-primary rounded-full"
          initial={{ width: "0%" }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.1, ease: "linear" }}
        />
      </div>

      <div className="flex justify-between items-center text-[9px] text-muted-foreground font-mono font-medium">
        <span>{Math.round(progress)}% Completed</span>
        <span>Local sandbox buffer</span>
      </div>
    </div>
  );
}
export default UploadStage;
