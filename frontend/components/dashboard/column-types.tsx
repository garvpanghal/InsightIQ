import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ColumnProfile } from "@/lib/types";

/** Map semantic dtype -> badge tone. */
const dtypeBadge: Record<string, { label: string; variant: "default" | "secondary" | "success" | "warn" | "danger" }> = {
  numeric: { label: "numeric", variant: "default" },
  categorical: { label: "categorical", variant: "success" },
  datetime: { label: "datetime", variant: "warn" },
  boolean: { label: "boolean", variant: "secondary" },
  text: { label: "text", variant: "secondary" },
};

export function ColumnTypesTable({ columns }: { columns: ColumnProfile[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Column profile</CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted-foreground">
              <tr className="border-b">
                <th className="text-left px-6 py-2 font-medium">Column</th>
                <th className="text-left px-4 py-2 font-medium">Type</th>
                <th className="text-right px-4 py-2 font-medium">Unique</th>
                <th className="text-right px-4 py-2 font-medium">Missing</th>
                <th className="text-right px-6 py-2 font-medium">Missing %</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((c) => {
                const b = dtypeBadge[c.dtype] ?? dtypeBadge.text;
                return (
                  <tr key={c.name} className="border-b last:border-0 hover:bg-muted/40">
                    <td className="px-6 py-2.5 font-medium">{c.name}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={b.variant}>{b.label}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">{c.unique.toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{c.missing.toLocaleString()}</td>
                    <td className="px-6 py-2.5 text-right font-mono text-muted-foreground">
                      {c.missing_pct.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
