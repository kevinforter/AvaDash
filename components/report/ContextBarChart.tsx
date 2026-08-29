"use client";

import React, { useMemo } from "react";
import * as d3 from "d3";
import { motion } from "motion/react";

const ACCENT = "#1B5C85";
const HIGHLIGHT = "#F43F5E";

interface ContextBarChartProps {
  avalancheData?: any[];
  skiData?: any[];
}

function findValue(rows: any[], recordId: string): number {
  const row = rows.find((r) => r.record_id === recordId);
  return row ? +row.value || 0 : 0;
}

export default function ContextBarChart({
  avalancheData: raw = [],
  skiData = [],
}: ContextBarChartProps) {
  const bars = useMemo(() => {
    const years = new Set<number>();
    let totalDead = 0;
    raw.forEach((row) => {
      if (row["date"]) years.add(+row["date"].slice(0, 4));
      totalDead += +(row["number.dead"] ?? 0) || 0;
    });
    const yearSpan =
      years.size > 0 ? Math.max(...years) - Math.min(...years) + 1 : 1;
    const avalancheDeathsPerYear = totalDead / yearSpan;

    const skiInjured = findValue(skiData, "CH_SKI_INJURED_ANNUAL");
    const snowboardInjured = findValue(skiData, "CH_SNOWBOARD_INJURED_ANNUAL");
    const nonOccDeaths = findValue(skiData, "CH_NONOCC_DEATHS_ANNUAL");

    const items = [
      {
        label: "Ski injuries",
        value: skiInjured,
        note: "on-piste, annual estimate",
      },
      {
        label: "Snowboard injuries",
        value: snowboardInjured,
        note: "on-piste, annual estimate",
      },
      {
        label: "Non-occupational deaths",
        value: nonOccDeaths,
        note: "all causes, annual estimate",
      },
      {
        label: "Avalanche deaths",
        value: avalancheDeathsPerYear,
        note: `dataset average, ${yearSpan} yrs`,
        highlight: true,
      },
    ].filter((d) => d.value > 0);

    return items.sort((a, b) => b.value - a.value);
  }, [raw, skiData]);

  if (bars.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
        Loading context data…
      </div>
    );
  }

  const scale = d3
    .scaleLog()
    .domain([1, d3.max(bars, (d) => d.value) as number])
    .range([2, 100]);

  return (
    <div className="w-full space-y-4">
      {bars.map((bar, i) => (
        <div key={bar.label} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            <span>{bar.label}</span>
            <span className="text-foreground">
              {bar.value >= 100
                ? Math.round(bar.value).toLocaleString("de-CH")
                : bar.value.toFixed(1)}{" "}
              / yr
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-foreground/10">
            <motion.div
              className="h-full rounded-full"
              style={{
                backgroundColor: bar.highlight ? HIGHLIGHT : ACCENT,
              }}
              initial={{ width: "0%" }}
              whileInView={{ width: `${scale(Math.max(1, bar.value))}%` }}
              viewport={{ once: true, amount: 0.4, margin: "0px 0px -20% 0px" }}
              transition={{
                duration: 0.9,
                delay: i * 0.12,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          </div>
          <p className="font-mono text-[10px] tracking-wide text-muted-foreground/70">
            {bar.note}
          </p>
        </div>
      ))}
    </div>
  );
}
