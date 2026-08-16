"use client";

import * as React from "react";
import { UploadCloud, FileText, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface UploadCardProps {
  status: "idle" | "uploading" | "analyzing" | "generating" | "success" | "error";
  fileName?: string;
  onFileDrop: (file: File) => void;
  onReset: () => void;
}

export function UploadCard({ status, fileName, onFileDrop, onReset }: UploadCardProps) {
  const [isDragActive, setIsDragActive] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileDrop(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onFileDrop(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      className={cn(
        "relative rounded-xl border p-space-6 text-center transition-all duration-normal ease-in-out bg-gradient-to-br from-card/85 via-card/70 to-card/90 backdrop-blur-md shadow-md hover:shadow-lg",
        isDragActive 
          ? "border-primary bg-primary/5 scale-[1.01]" 
          : "border-border/60 hover:border-primary/50",
        status === "success" && "border-success/30 bg-success/5 shadow-none hover:border-success/45",
        status === "error" && "border-destructive/30 bg-destructive/5 shadow-none hover:border-destructive/45"
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".csv,.xlsx,.xls"
        onChange={handleChange}
        disabled={status !== "idle"}
      />

      {status === "idle" && (
        <div className="flex flex-col items-center justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-secondary text-primary mb-space-3 group-hover:scale-105 transition-transform duration-normal ease-out">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-foreground">
            Drag & drop your dataset here, or{" "}
            <button
              onClick={onButtonClick}
              className="text-primary hover:underline font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm"
            >
              browse files
            </button>
          </p>
          <p className="text-xs text-muted-foreground mt-space-1.5">
            Supports CSV, XLS, XLSX (up to 100 MB)
          </p>
        </div>
      )}

      {(status === "uploading" || status === "analyzing" || status === "generating") && (
        <div className="flex flex-col items-center justify-center py-space-3">
          <Loader2 className="h-8 w-8 text-primary animate-spin mb-space-3" />
          <p className="text-sm font-semibold text-foreground tracking-tight">
            {status === "uploading" && "Uploading dataset..."}
            {status === "analyzing" && "AI Profiling & Cleaning..."}
            {status === "generating" && "Generating AI Insights..."}
          </p>
          <p className="text-xs text-muted-foreground mt-space-1.5 max-w-[250px] mx-auto text-center leading-relaxed">
            {status === "uploading" && `Reading ${fileName || "file"}...`}
            {status === "analyzing" && "Detecting semantic dtypes, outliers, and validating quality..."}
            {status === "generating" && "Synthesizing executive summaries and diagnostic flags..."}
          </p>
        </div>
      )}

      {status === "success" && (
        <div className="flex flex-col items-center justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-success/10 text-success mb-space-3 border border-success/20 transition-all duration-normal scale-105 hover:scale-110">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            Analysis Complete
          </p>
          <div className="mt-space-2.5 inline-flex items-center gap-space-2 rounded-lg bg-secondary/80 px-space-2.5 py-space-1 border border-border/50 text-xs text-muted-foreground">
            <FileText className="h-3.5 w-3.5" />
            <span className="truncate max-w-[180px] font-medium">{fileName}</span>
          </div>
          <button
            onClick={onReset}
            className="text-xs text-primary hover:underline font-semibold mt-space-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm"
          >
            Clear and upload another
          </button>
        </div>
      )}

      {status === "error" && (
        <div className="flex flex-col items-center justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-destructive/10 text-destructive mb-space-3 border border-destructive/20">
            <AlertCircle className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            Upload Failed
          </p>
          <p className="text-xs text-muted-foreground mt-space-1 max-w-[250px] mx-auto text-center leading-relaxed">
            Invalid format. Please upload a valid CSV, XLS, or XLSX spreadsheet.
          </p>
          <button
            onClick={onReset}
            className="text-xs text-primary hover:underline font-semibold mt-space-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
export default UploadCard;
