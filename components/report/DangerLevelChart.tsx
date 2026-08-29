"use client";

import React, { useMemo } from "react";
import { motion } from "motion/react";

const ACCENT = "#1B5C85";
const HIGHLIGHT = "#F43F5E";

const LEVELS: Record<string, string> = {
  "1": "1 — Low",
  "2": "2 — Moderate",
  "3": "3 — Considerable",
  "4": "4 — High",
  "5": "5 — Very High",
};

interface DangerLevelChartProps {
  data?: any[];
}

export default function DangerLevelChart({
  data: raw = [],
}: DangerLevelChartProps) {
  const { bars, rated } = useMemo(() => {
    const counts = new Map<string, number>();
    let rated = 0;
    raw.forEach((row) => {
      const level = String(row["forecasted.dangerlevel.rating1"] ?? "").trim();
      if (!level || !LEVELS[level]) return;
      counts.set(level, (counts.get(level) ?? 0) + 1);
      rated += 1;
    });
    const bars = Object.keys(LEVELS)
      .filter((l) => counts.has(l))
      .map((l) => {
        const count = counts.get(l) ?? 0;
        return {
          level: l,
          label: LEVELS[l],
          count,
          pct: rated > 0 ? (count / rated) * 100 : 0,
          highlight: l === "3",
        };
      });
    return { bars, rated };
  }, [raw]);

  if (bars.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
        Loading forecast data…
      </div>
    );
  }

  const maxPct = Math.max(...bars.map((b) => b.pct));

  return (
    <div className="w-full space-y-3">
      {bars.map((bar, i) => (
        <div key={bar.level} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            <span>{bar.label}</span>
            <span className="text-foreground">
              {bar.count} · {bar.pct.toFixed(0)}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-foreground/10">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: bar.highlight ? HIGHLIGHT : ACCENT }}
              initial={{ width: "0%" }}
              whileInView={{ width: `${(bar.pct / maxPct) * 100}%` }}
              viewport={{ once: true, amount: 0.4, margin: "0px 0px -20% 0px" }}
              transition={{
                duration: 0.8,
                delay: i * 0.12,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          </div>
        </div>
      ))}
      <p className="pt-1 font-mono text-[10px] tracking-wide text-muted-foreground/70">
        Forecast rating at time of accident · real data, n = {rated} of{" "}
        {raw.length} recorded accidents.
      </p>
    </div>
  );
}
