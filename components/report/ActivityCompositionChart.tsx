"use client";

import React, { useMemo } from "react";
import { motion, useTransform, MotionValue } from "motion/react";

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
  progress: MotionValue<number>;
}

// Segments reveal left to right as the pinned section scrolls, each taking
// an equal slice of the first 80% of scroll progress — the trailing 20% is
// a hold so the finished bar is visible before the section releases.
const REVEAL_END = 0.8;

function ActivityBarSegment({
  segment,
  index,
  total,
  progress,
}: {
  segment: { key: string; label: string; count: number; pct: number; color: string };
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = (index / total) * REVEAL_END;
  const end = ((index + 1) / total) * REVEAL_END;
  const width = useTransform(progress, [start, end], ["0%", `${segment.pct}%`]);

  return (
    <motion.div
      style={{ backgroundColor: segment.color, width }}
      className="flex items-center justify-center"
      title={`${segment.label}: ${segment.pct.toFixed(1)}%`}
    >
      {segment.pct > 8 && (
        <span
          className="font-mono text-[11px] font-semibold"
          style={{ color: segment.key === "tour" ? "#ffffff" : "#334155" }}
        >
          {Math.round(segment.pct)}%
        </span>
      )}
    </motion.div>
  );
}

export default function ActivityCompositionChart({
  data: raw = [],
  progress,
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
        const color =
          key === "tour"
            ? HIGHLIGHT
            : CONTEXT_COLORS[contextIndex++ % CONTEXT_COLORS.length];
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
        {segments.map((s, i) => (
          <ActivityBarSegment
            key={s.key}
            segment={s}
            index={i}
            total={segments.length}
            progress={progress}
          />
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
