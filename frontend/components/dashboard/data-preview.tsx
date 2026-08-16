import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { DatasetPreview } from "@/lib/types";

function formatCell(v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (typeof v === "number") return Number.isInteger(v) ? v.toString() : v.toFixed(4).replace(/\.?0+$/, "");
  return String(v);
}

export function DataPreview({ preview }: { preview: DatasetPreview }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Data preview
          <span className="ml-2 text-xs font-normal text-muted-foreground">
            first {preview.returned_rows} of {preview.total_rows.toLocaleString()} rows
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        <ScrollArea className="w-full">
          <div className="min-w-full">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wider text-muted-foreground bg-muted/40">
                <tr>
                  {preview.columns.map((c) => (
                    <th key={c} className="text-left px-4 py-2 font-medium whitespace-nowrap">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row, i) => (
                  <tr key={i} className="border-b last:border-0 hover:bg-muted/40">
                    {preview.columns.map((c) => (
                      <td key={c} className="px-4 py-2 whitespace-nowrap font-mono text-xs">
                        {formatCell(row[c])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
