"use client";

import { Eye } from "lucide-react";
import { useLiveVisitors, visitorsLabel } from "@/lib/live-visitors";

/**
 * Real live-visitor badge (Durable Object presence). Renders nothing when
 * the presence socket is down or the count is zero — never a fabricated
 * number (AGENTS.md rule 8).
 */
export function LiveVisitorsBadge() {
  const count = useLiveVisitors();
  if (count == null || count < 1) return null;
  return (
    <span
      aria-live="polite"
      className="inline-flex items-center gap-1.5 rounded-full bg-background/85 px-3 py-1 text-xs font-medium text-foreground/90 backdrop-blur"
      title="Distinct shoppers connected right now"
    >
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-2 animate-ping rounded-full bg-chart-2 opacity-75" />
        <span className="relative inline-flex size-2 rounded-full bg-chart-2" />
      </span>
      {visitorsLabel(count)}
    </span>
  );
}
