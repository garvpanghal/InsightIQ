"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { FileUpload } from "@/components/shared/file-upload";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Database, Zap, LineChart } from "lucide-react";

export default function UploadPage() {
  const router = useRouter();
  const [isUploading, setIsUploading] = React.useState(false);

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    try {
      const res = await api.uploadDataset(file);
      toast.success(`"${res.name}" uploaded · ${res.rows.toLocaleString()} rows`);
      router.push(`/dashboard/${res.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
      setIsUploading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-3xl"
    >
      <div className="mb-8 text-center">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Upload a dataset</h1>
        <p className="mt-3 text-muted-foreground">
          We&apos;ll analyze your file locally and generate a dashboard automatically.
        </p>
      </div>

      <FileUpload onSelect={handleUpload} isUploading={isUploading} />

      <div className="mt-8 grid gap-3 md:grid-cols-3">
        {[
          { icon: Database, title: "Any structured data", body: "CSV or Excel — up to 100 MB." },
          { icon: Zap, title: "Profiled in seconds", body: "Types, missing values, memory usage." },
          { icon: LineChart, title: "Auto-visualized", body: "Histograms, correlations, scatter plots." },
        ].map((it) => (
          <Card key={it.title}>
            <CardContent className="p-4">
              <div className="grid h-8 w-8 place-items-center rounded-md bg-primary/10 text-primary">
                <it.icon className="h-4 w-4" />
              </div>
              <p className="mt-3 text-sm font-medium">{it.title}</p>
              <p className="text-xs text-muted-foreground mt-1">{it.body}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </motion.div>
  );
}
