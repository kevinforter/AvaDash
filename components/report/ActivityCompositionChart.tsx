"use client";

import React, { useMemo } from "react";

const HIGHLIGHT = "#4a8fb5";
const CONTEXT_COLORS = ["#94a3b8", "#cbd5e1", "#e2e8f0", "#f1f5f9"];

const LABELS: Record<string, string> = {
  tour: "Ski touring",
  offpiste: "Off-piste",
  "transportation.corridor": "Transport corridor",
  building: "Building",
  other: "Other / mixed",
};

const KNOWN = ["tour", "offpiste", "transportation.corridor", "building"];

interface ActivityCompositionChartProps {
  data?: any[];
}

export default function ActivityCompositionChart({
  data: raw = [],
}: ActivityCompositionChartProps) {
  const segments = useMemo(() => {
    const counts = new Map<string, number>();
    let total = 0;
    raw.forEach((row) => {
      total += 1;
      const activity = String(row["activity"] ?? "").trim();
      const key = KNOWN.includes(activity) ? activity : "other";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    if (total === 0) return [];

    let contextIndex = 0;
    return [...KNOWN, "other"]
      .filter((key) => counts.has(key))
      .map((key) => {
        const count = counts.get(key) ?? 0;
        const color = key === "tour" ? HIGHLIGHT : CONTEXT_COLORS[contextIndex++ % CONTEXT_COLORS.length];
        return {
          key,
          label: LABELS[key] ?? key,
          count,
          pct: (count / total) * 100,
          color,
        };
      });
  }, [raw]);

  if (segments.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
        Loading activity data…
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col justify-center gap-4">
      <div className="flex h-10 w-full overflow-hidden rounded-full">
        {segments.map((s) => (
          <div
            key={s.key}
            style={{ width: `${s.pct}%`, backgroundColor: s.color }}
            className="flex items-center justify-center"
            title={`${s.label}: ${s.pct.toFixed(1)}%`}
          >
            {s.pct > 8 && (
              <span
                className="font-mono text-[11px] font-semibold"
                style={{ color: s.key === "tour" ? "#ffffff" : "#334155" }}
              >
                {Math.round(s.pct)}%
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {segments.map((s) => (
          <div
            key={s.key}
            className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            {s.label} &middot; {s.count}
          </div>
        ))}
      </div>
    </div>
  );
}
