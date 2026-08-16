"use client";
import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FileSpreadsheet, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { DatasetSummary } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { humanBytes } from "@/lib/utils";

export default function DashboardListPage() {
  const [items, setItems] = React.useState<DatasetSummary[] | null>(null);

  const load = React.useCallback(async () => {
    try {
      const list = await api.listDatasets();
      setItems(list);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load datasets");
      setItems([]);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const remove = async (id: string) => {
    try {
      await api.deleteDataset(id);
      toast.success("Dataset deleted");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Your datasets</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every file you&apos;ve uploaded, ready to explore.
          </p>
        </div>
        <Link href="/upload">
          <Button>
            <Plus className="mr-2 h-4 w-4" /> New dataset
          </Button>
        </Link>
      </div>

      {items === null ? (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="p-14 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-muted">
              <FileSpreadsheet className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="mt-4 text-base font-medium">No datasets yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Upload a CSV or Excel file to get started.</p>
            <Link href="/upload" className="mt-6 inline-block">
              <Button>Upload your first dataset</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {items.map((ds, i) => (
            <motion.div
              key={ds.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Card className="group hover:shadow-md transition">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/dashboard/${ds.id}`} className="min-w-0 flex-1">
                      <div className="flex items-center gap-3">
                        <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
                          <FileSpreadsheet className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{ds.name}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {ds.original_filename}
                          </p>
                        </div>
                      </div>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 transition"
                      onClick={() => remove(ds.id)}
                      aria-label="Delete dataset"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground font-mono">
                    <span>
                      {ds.rows.toLocaleString()} × {ds.columns}
                    </span>
                    <span>{humanBytes(ds.file_size)}</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
