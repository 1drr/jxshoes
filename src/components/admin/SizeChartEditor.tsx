"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Ruler, X } from "lucide-react";
import { CHART_HEADER, type SizeChartRow } from "@/lib/catalog";

type SizeChartEditorProps = {
  /** Current chart rows (null = none published). */
  value: SizeChartRow[] | null;
  onChange: (rows: SizeChartRow[] | null) => void;
  /** e.g. "Per-Product Size Chart (inches)" */
  title: string;
  /** One-line explainer under the title. */
  hint: string;
  /** Shown when no rows exist. */
  emptyHint: string;
  /** Label for the clear button. */
  clearLabel?: string;
};

/**
 * Shared inches-based size chart editor used by both the product admin and
 * the category admin. Keeps the exact same editing UX so merchants only
 * learn it once.
 */
export function SizeChartEditor({
  value,
  onChange,
  title,
  hint,
  emptyHint,
  clearLabel = "Clear",
}: SizeChartEditorProps) {
  const rows = value ?? [];

  const updateRow = (idx: number, key: keyof SizeChartRow, v: string) => {
    onChange(rows.map((r, i) => (i === idx ? { ...r, [key]: v } : r)));
  };

  const addRow = () =>
    onChange([...rows, { size: "", chest: "", length: "", shoulder: "", sleeve: "" }]);

  const removeRow = (idx: number) => {
    const next = rows.filter((_, i) => i !== idx);
    onChange(next.length ? next : null);
  };

  return (
    <div className="rounded-xl border border-border p-4 bg-muted/20 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Label className="text-xs font-bold flex items-center gap-1.5">
            <Ruler className="size-3.5 text-primary" /> {title}
          </Label>
          <p className="text-[11px] text-muted-foreground mt-0.5">{hint}</p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 text-xs font-semibold"
            onClick={addRow}
          >
            <Plus className="mr-1 size-3" /> Add Row
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 text-xs"
            onClick={() => onChange(null)}
          >
            {clearLabel}
          </Button>
        </div>
      </div>

      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-muted-foreground">
                {CHART_HEADER.map((h) => (
                  <th key={h.key} className="py-1.5 pr-2 font-semibold whitespace-nowrap">
                    {h.label}
                  </th>
                ))}
                <th className="w-8" aria-label="Remove" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={idx}>
                  {CHART_HEADER.map((h) => (
                    <td key={h.key} className="py-1 pr-2">
                      <Input
                        value={row[h.key]}
                        onChange={(e) => updateRow(idx, h.key, e.target.value)}
                        className="h-8 w-20 bg-card text-xs"
                        inputMode={h.key === "size" ? "text" : "decimal"}
                        aria-label={`${h.label} row ${idx + 1}`}
                      />
                    </td>
                  ))}
                  <td>
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      className="rounded p-1 text-muted-foreground hover:text-destructive"
                      aria-label={`Remove row ${idx + 1}`}
                    >
                      <X className="size-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length === 0 && (
        <p className="text-[11px] italic text-muted-foreground">{emptyHint}</p>
      )}
    </div>
  );
}
