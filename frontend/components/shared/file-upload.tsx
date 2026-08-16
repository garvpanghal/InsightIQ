"use client";
import * as React from "react";
import { UploadCloud, FileSpreadsheet, X, Loader2 } from "lucide-react";
import { cn, humanBytes } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface Props {
  onSelect: (file: File) => void;
  isUploading?: boolean;
  accept?: string;
  maxSizeMB?: number;
}

/** Drag-and-drop file selector for CSV / Excel. */
export function FileUpload({
  onSelect,
  isUploading = false,
  accept = ".csv,.xlsx,.xls",
  maxSizeMB = 100,
}: Props) {
  const [dragOver, setDragOver] = React.useState(false);
  const [file, setFile] = React.useState<File | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const validate = (f: File): string | null => {
    const name = f.name.toLowerCase();
    if (!name.endsWith(".csv") && !name.endsWith(".xlsx") && !name.endsWith(".xls")) {
      return "Only CSV and Excel files are supported.";
    }
    if (f.size > maxSizeMB * 1024 * 1024) {
      return `File is larger than ${maxSizeMB} MB.`;
    }
    return null;
  };

  const handleFile = (f: File) => {
    const err = validate(f);
    if (err) {
      setError(err);
      setFile(null);
      return;
    }
    setError(null);
    setFile(f);
  };

  return (
    <div className="w-full">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        className={cn(
          "group relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 cursor-pointer transition-all",
          "hover:border-primary/60 hover:bg-primary/[0.02]",
          dragOver ? "border-primary bg-primary/5" : "border-border",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
        <div className="grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary transition group-hover:scale-105">
          <UploadCloud className="h-6 w-6" />
        </div>
        <div className="text-center">
          <p className="text-base font-medium">
            Drop your file here, or <span className="text-primary">browse</span>
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            CSV, XLSX, or XLS · up to {maxSizeMB} MB
          </p>
        </div>
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-500 animate-fade-up">{error}</p>
      )}

      {file && !error && (
        <div className="mt-4 flex items-center gap-3 rounded-lg border bg-card p-4 animate-fade-up">
          <div className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{file.name}</p>
            <p className="text-xs text-muted-foreground">{humanBytes(file.size)}</p>
          </div>
          {!isUploading && (
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                setFile(null);
              }}
              aria-label="Remove file"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
          <Button
            loading={isUploading}
            loadingText="Analyzing..."
            disabled={isUploading || !file || Boolean(error)}
            onClick={(e) => {
              e.stopPropagation();
              if (file) onSelect(file);
            }}
            className="w-[120px] shadow-[var(--shadow-sm),var(--shadow-brand)] transition-all duration-normal ease-out hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-md hover:brightness-105 active:scale-[0.98] active:translate-y-0"
          >
            Analyze
          </Button>
        </div>
      )}
    </div>
  );
}
