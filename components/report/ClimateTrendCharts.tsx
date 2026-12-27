"use client";

import React, { useMemo, useRef } from "react";
import { useInView } from "motion/react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
} from "@/components/ui/chart";

export interface ClimateWinter {
  winter: number;
  tempAnom: number | null;
  msNewSnowPct: number | null;
  msDepthPct: number | null;
  slfDepthHighPct: number | null;
  slfDepthLowPct: number | null;
  slfSnowDaysHigh: number | null;
  slfSnowDaysLow: number | null;
}

export interface ClimateTrendResponse {
  reference: string;
  stations: {
    temperature: number;
    meteoswissSnow: number;
    slfHigh: number;
    slfLow: number;
  };
  errors: string[];
  winters: ClimateWinter[];
}

const WARM = "#C2452D";
const COLD = "#4a8fb5";
const INK = "#1B5C85";
const DEATHS = "#2b2b2b";
const MUTED = "#9aa5ad";

/** Centered moving average over ±half winters, needing at least half+1 values. */
export function smooth<T>(rows: T[], get: (r: T) => number | null, half = 5): (number | null)[] {
  return rows.map((_, i) => {
    const vals: number[] = [];
    for (let j = Math.max(0, i - half); j <= Math.min(rows.length - 1, i + half); j++) {
      const v = get(rows[j]);
      if (v !== null && Number.isFinite(v)) vals.push(v);
    }
    if (vals.length < half + 1) return null;
    return +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2);
  });
}

/** "2023/24" -> 2024; falls back to the accident date (Oct–Dec count to the next winter). */
export function winterOf(row: Record<string, string>): number | null {
  const hy = row["hydrological.year"];
  if (hy && /^\d{4}\/\d{2}$/.test(hy)) return +hy.slice(0, 4) + 1;
  const d = row["date"];
  if (!d || d.length < 7) return null;
  const y = +d.slice(0, 4);
  const m = +d.slice(5, 7);
  return m >= 10 ? y + 1 : y;
}

const isRecreational = (activity: string | undefined) =>
  !!activity && /tour|offpiste/.test(activity);

export function median(values: number[]) {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

interface TooltipRow {
  key: string;
  label: string;
  unit: string;
  color: string;
  digits?: number;
}

export function ClimateTooltip({
  active,
  payload,
  label,
  rows,
  labelSuffix = "",
}: {
  active?: boolean;
  payload?: { payload: Record<string, unknown> }[];
  label?: string | number;
  rows: TooltipRow[];
  labelSuffix?: string;
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="grid min-w-[11rem] gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
      <div className="font-medium">
        {label}
        {labelSuffix}
      </div>
      {rows.map((r) => {
        const v = p[r.key];
        if (v === null || v === undefined) return null;
        const n = Number(v);
        return (
          <div key={r.key} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: r.color }} />
              {r.label}
            </span>
            <span className="font-mono font-medium tabular-nums text-foreground">
              {r.unit === "°C" && n > 0 ? "+" : ""}
              {n.toFixed(r.digits ?? 0)}
              {r.unit}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export const axisProps = {
  tickLine: false,
  axisLine: false,
  tick: { fontSize: 10 },
} as const;

export function useMountWhenVisible() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  return { ref, inView };
}

export function Placeholder({ text }: { text: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center rounded-xl bg-muted/10">
      <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        {text}
      </span>
    </div>
  );
}

// ── Chart A: warming winters vs. avalanche deaths ──────────────────────────

const warmingConfig = {
  tempAnom: { label: "Winter temperature vs 1961–90", color: WARM },
  tempSmooth: { label: "Temperature, 11-winter mean", color: WARM },
  deathsSmooth: { label: "Avalanche deaths, 11-winter mean", color: DEATHS },
} satisfies ChartConfig;

export function WarmingDeathsChart({
  rows,
}: {
  rows: (ClimateWinter & { deaths: number; fatalAccidents: number })[];
}) {
  const { ref, inView } = useMountWhenVisible();
  const data = useMemo(() => {
    const t = smooth(rows, (r) => r.tempAnom);
    const d = smooth(rows, (r) => r.deaths);
    return rows.map((r, i) => ({ ...r, tempSmooth: t[i], deathsSmooth: d[i] }));
  }, [rows]);

  return (
    <div ref={ref} className="h-full w-full">
      {data.length === 0 ? (
        <Placeholder text="Loading MeteoSchweiz series…" />
      ) : (
        inView && (
          <ChartContainer config={warmingConfig} className="aspect-auto h-full w-full">
            <ComposedChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} strokeDasharray="2 4" />
              <XAxis dataKey="winter" {...axisProps} minTickGap={28} tickMargin={8} />
              <YAxis
                yAxisId="temp"
                {...axisProps}
                domain={[-2.5, 3.5]}
                ticks={[-2, -1, 0, 1, 2, 3]}
                tickFormatter={(v) => `${v > 0 ? "+" : ""}${v}°`}
              />
              <YAxis
                yAxisId="deaths"
                orientation="right"
                {...axisProps}
                domain={[0, (max: number) => Math.max(10, Math.ceil(max / 10) * 10)]}
                width={32}
              />
              <ReferenceLine yAxisId="temp" y={0} stroke="currentColor" strokeOpacity={0.35} />
              <ChartTooltip
                cursor={{ fillOpacity: 0.15 }}
                content={
                  <ClimateTooltip
                    labelSuffix=" winter"
                    rows={[
                      { key: "tempAnom", label: "Temp. vs 1961–90", unit: "°C", color: WARM, digits: 1 },
                      { key: "tempSmooth", label: "Temp., 11-winter mean", unit: "°C", color: WARM, digits: 1 },
                      { key: "deaths", label: "Avalanche deaths", unit: "", color: MUTED },
                      { key: "deathsSmooth", label: "Deaths, 11-winter mean", unit: "", color: DEATHS, digits: 1 },
                    ]}
                  />
                }
              />
              <Bar yAxisId="temp" dataKey="tempAnom" maxBarSize={8} radius={[1, 1, 0, 0]}>
                {data.map((r) => (
                  <Cell
                    key={r.winter}
                    fill={(r.tempAnom ?? 0) > 0 ? WARM : COLD}
                    fillOpacity={0.45}
                  />
                ))}
              </Bar>
              <Line
                yAxisId="temp"
                dataKey="tempSmooth"
                stroke={WARM}
                strokeWidth={2.5}
                dot={false}
                connectNulls
                animationDuration={1400}
              />
              <Line
                yAxisId="deaths"
                dataKey="deathsSmooth"
                stroke={DEATHS}
                strokeWidth={2}
                strokeDasharray="6 3"
                dot={false}
                connectNulls
                animationDuration={1400}
              />
              <ChartLegend content={<ChartLegendContent />} verticalAlign="top" />
            </ComposedChart>
          </ChartContainer>
        )
      )}
    </div>
  );
}

// ── Chart B: shrinking snowpack vs. fatal accidents ────────────────────────

const snowConfig = {
  fatalAccidents: { label: "Fatal accidents / winter", color: MUTED },
  slfHighSmooth: { label: "Snow depth ≥ 1500 m (SLF)", color: INK },
  slfLowSmooth: { label: "Snow depth 800–1500 m (SLF)", color: COLD },
  msNewSnowSmooth: { label: "New snow (MeteoSchweiz)", color: "#6b4c9a" },
} satisfies ChartConfig;

export function SnowpackAccidentsChart({
  rows,
}: {
  rows: (ClimateWinter & { deaths: number; fatalAccidents: number })[];
}) {
  const { ref, inView } = useMountWhenVisible();
  const data = useMemo(() => {
    const hi = smooth(rows, (r) => r.slfDepthHighPct);
    const lo = smooth(rows, (r) => r.slfDepthLowPct);
    const ns = smooth(rows, (r) => r.msNewSnowPct);
    return rows.map((r, i) => ({
      ...r,
      slfHighSmooth: hi[i],
      slfLowSmooth: lo[i],
      msNewSnowSmooth: ns[i],
    }));
  }, [rows]);

  return (
    <div ref={ref} className="h-full w-full">
      {data.length === 0 ? (
        <Placeholder text="Loading SLF snow series…" />
      ) : (
        inView && (
          <ChartContainer config={snowConfig} className="aspect-auto h-full w-full">
            <ComposedChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} strokeDasharray="2 4" />
              <XAxis dataKey="winter" {...axisProps} minTickGap={28} tickMargin={8} />
              <YAxis
                yAxisId="pct"
                {...axisProps}
                domain={[0, 160]}
                ticks={[0, 40, 80, 100, 120, 160]}
                tickFormatter={(v) => `${v}%`}
              />
              <YAxis
                yAxisId="acc"
                orientation="right"
                {...axisProps}
                domain={[0, (max: number) => Math.max(10, Math.ceil(max / 10) * 10)]}
                width={32}
              />
              <ReferenceLine
                yAxisId="pct"
                y={100}
                stroke="currentColor"
                strokeOpacity={0.35}
                strokeDasharray="3 3"
              />
              <ChartTooltip
                cursor={{ fillOpacity: 0.15 }}
                content={
                  <ClimateTooltip
                    labelSuffix=" winter"
                    rows={[
                      { key: "fatalAccidents", label: "Fatal accidents", unit: "", color: MUTED },
                      { key: "slfDepthHighPct", label: "Snow depth ≥ 1500 m", unit: "%", color: INK },
                      { key: "slfDepthLowPct", label: "Snow depth 800–1500 m", unit: "%", color: COLD },
                      { key: "msNewSnowPct", label: "New snow (MeteoSchweiz)", unit: "%", color: "#6b4c9a" },
                      { key: "msDepthPct", label: "Snow depth (MeteoSchweiz)", unit: "%", color: "#6b4c9a" },
                    ]}
                  />
                }
              />
              <Bar
                yAxisId="acc"
                dataKey="fatalAccidents"
                fill={MUTED}
                fillOpacity={0.45}
                maxBarSize={8}
                radius={[1, 1, 0, 0]}
              />
              <Line yAxisId="pct" dataKey="slfHighSmooth" stroke={INK} strokeWidth={2.5} dot={false} connectNulls animationDuration={1400} />
              <Line yAxisId="pct" dataKey="slfLowSmooth" stroke={COLD} strokeWidth={2.5} dot={false} connectNulls animationDuration={1400} />
              <Line
                yAxisId="pct"
                dataKey="msNewSnowSmooth"
                stroke="#6b4c9a"
                strokeWidth={2}
                strokeDasharray="6 3"
                dot={false}
                connectNulls
                animationDuration={1400}
              />
              <ChartLegend content={<ChartLegendContent />} verticalAlign="top" />
            </ComposedChart>
          </ChartContainer>
        )
      )}
    </div>
  );
}

// ── Chart C: per decade, snow cover retreats and accidents move up ─────────

const decadeConfig = {
  snowDaysLow: { label: "Snow days 800–1500 m", color: COLD },
  snowDaysHigh: { label: "Snow days ≥ 1500 m", color: INK },
  medianElevation: { label: "Median accident elevation", color: WARM },
} satisfies ChartConfig;

export interface DecadeRow {
  decade: string;
  snowDaysLow: number | null;
  snowDaysHigh: number | null;
  medianElevation: number | null;
  deathsPerWinter: number | null;
  accidents: number;
}

export function DecadeShiftChart({ rows }: { rows: DecadeRow[] }) {
  const { ref, inView } = useMountWhenVisible();
  return (
    <div ref={ref} className="h-full w-full">
      {rows.length === 0 ? (
        <Placeholder text="Loading…" />
      ) : (
        inView && (
          <ChartContainer config={decadeConfig} className="aspect-auto h-full w-full">
            <ComposedChart data={rows} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
              <CartesianGrid vertical={false} strokeDasharray="2 4" />
              <XAxis dataKey="decade" {...axisProps} tickMargin={8} />
              <YAxis
                yAxisId="days"
                {...axisProps}
                domain={[-35, 10]}
                allowDataOverflow
                ticks={[-30, -20, -10, 0, 10]}
                tickFormatter={(v) => `${v > 0 ? "+" : ""}${v}d`}
              />
              <YAxis
                yAxisId="elev"
                orientation="right"
                {...axisProps}
                domain={[2000, 2700]}
                ticks={[2000, 2200, 2400, 2600]}
                tickFormatter={(v) => `${v}`}
                width={40}
              />
              <ReferenceLine yAxisId="days" y={0} stroke="currentColor" strokeOpacity={0.35} />
              <ChartTooltip
                cursor={{ fillOpacity: 0.15 }}
                content={
                  <ClimateTooltip
                    rows={[
                      { key: "snowDaysLow", label: "Snow days 800–1500 m", unit: " d", color: COLD, digits: 1 },
                      { key: "snowDaysHigh", label: "Snow days ≥ 1500 m", unit: " d", color: INK, digits: 1 },
                      { key: "medianElevation", label: "Median accident elev.", unit: " m", color: WARM },
                      { key: "deathsPerWinter", label: "Deaths / winter", unit: "", color: DEATHS, digits: 1 },
                    ]}
                  />
                }
              />
              <Bar yAxisId="days" dataKey="snowDaysLow" fill={COLD} fillOpacity={0.75} maxBarSize={22} radius={[2, 2, 0, 0]} />
              <Bar yAxisId="days" dataKey="snowDaysHigh" fill={INK} fillOpacity={0.75} maxBarSize={22} radius={[2, 2, 0, 0]} />
              <Line
                yAxisId="elev"
                dataKey="medianElevation"
                stroke={WARM}
                strokeWidth={2.5}
                dot={{ r: 3, fill: WARM, strokeWidth: 0 }}
                connectNulls
                animationDuration={1400}
              />
              <ChartLegend content={<ChartLegendContent />} verticalAlign="top" />
            </ComposedChart>
          </ChartContainer>
        )
      )}
    </div>
  );
}

// ── Data helpers used by the report page ──────────────────────────────────

export function mergeClimateWithAccidents(
  climate: ClimateWinter[],
  accidents: Record<string, string>[],
) {
  const deaths = new Map<number, number>();
  const count = new Map<number, number>();
  for (const row of accidents) {
    const w = winterOf(row);
    if (w === null) continue;
    deaths.set(w, (deaths.get(w) ?? 0) + (parseInt(row["number.dead"] || "0", 10) || 0));
    count.set(w, (count.get(w) ?? 0) + 1);
  }
  return climate.map((c) => ({
    ...c,
    deaths: deaths.get(c.winter) ?? 0,
    fatalAccidents: count.get(c.winter) ?? 0,
  }));
}

export function decadeRows(
  climate: ClimateWinter[],
  accidents: Record<string, string>[],
): DecadeRow[] {
  const byDecade = new Map<
    number,
    { low: number[]; high: number[]; elev: number[]; deaths: number; accidents: number; winters: Set<number> }
  >();
  const get = (d: number) => {
    if (!byDecade.has(d)) {
      byDecade.set(d, { low: [], high: [], elev: [], deaths: 0, accidents: 0, winters: new Set() });
    }
    return byDecade.get(d)!;
  };
  const lastWinter = climate.at(-1)?.winter ?? Infinity;
  for (const c of climate) {
    const b = get(Math.floor(c.winter / 10) * 10);
    if (c.slfSnowDaysLow !== null) b.low.push(c.slfSnowDaysLow);
    if (c.slfSnowDaysHigh !== null) b.high.push(c.slfSnowDaysHigh);
    b.winters.add(c.winter);
  }
  for (const row of accidents) {
    const w = winterOf(row);
    if (w === null || w > lastWinter || w < (climate[0]?.winter ?? 0)) continue;
    const b = get(Math.floor(w / 10) * 10);
    b.deaths += parseInt(row["number.dead"] || "0", 10) || 0;
    b.accidents += 1;
    const e = parseInt(row["start.zone.elevation"] || "", 10);
    // Recreational accidents only: fewer buildings and roads hit over time
    // would otherwise push the median up on their own.
    if (Number.isFinite(e) && isRecreational(row["activity"])) b.elev.push(e);
  }
  const avg = (v: number[]) =>
    v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : null;
  return [...byDecade]
    .sort(([a], [b]) => a - b)
    .map(([d, b]) => ({
      decade: `${d}s`,
      snowDaysLow: avg(b.low),
      snowDaysHigh: avg(b.high),
      medianElevation: median(b.elev),
      deathsPerWinter: b.winters.size ? +(b.deaths / b.winters.size).toFixed(1) : null,
      accidents: b.accidents,
    }));
}

/** Decade means used in the prose. */
export function climateSummary(rows: (ClimateWinter & { deaths: number })[]) {
  const mean = (sel: (r: (typeof rows)[number]) => number | null, from: number, to: number) => {
    const v = rows
      .filter((r) => r.winter >= from && r.winter <= to)
      .map(sel)
      .filter((x): x is number => x !== null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const last = rows.at(-1)?.winter ?? 2026;
  const recentFrom = last - 9;
  return {
    recentFrom,
    last,
    tempRecent: mean((r) => r.tempAnom, recentFrom, last),
    depthHighRecent: mean((r) => r.slfDepthHighPct, recentFrom, last),
    depthLowRecent: mean((r) => r.slfDepthLowPct, recentFrom, last),
    snowDaysLowRecent: mean((r) => r.slfSnowDaysLow, recentFrom, last),
    deathsRef: mean((r) => r.deaths, 1961, 1990),
    deathsRecent: mean((r) => r.deaths, recentFrom, last),
  };
}
