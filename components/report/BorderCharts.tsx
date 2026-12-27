"use client";

import React, { useMemo } from "react";
import { motion } from "motion/react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
} from "@/components/ui/chart";
import {
  ClimateTooltip,
  Placeholder,
  axisProps,
  median,
  smooth,
  useMountWhenVisible,
  winterOf,
} from "@/components/report/ClimateTrendCharts";
import { regionCodes, regionLabel } from "@/lib/regions";

/**
 * Section 11 of the report: Austria and France next to Switzerland.
 *
 * The French rows (ANENA) and the Austrian history (LAWIS) carry no open
 * licence. Everything derived from them is computed in the browser from
 * /api/accidents?scope=all, which needs the unlock cookie. Never write such
 * figures, or conclusions drawn from them, into this public repository.
 * Only ALPS_1970_2015 is hard-coded; it comes from an open-access paper.
 */
type Row = Record<string, string>;
export type BorderCountry = "CH" | "AT" | "FR";

const COUNTRIES: BorderCountry[] = ["CH", "AT", "FR"];
const COLOR: Record<BorderCountry, string> = {
  CH: "#2470a3",
  AT: "#C2452D",
  FR: "#C98A1B",
};
// avalanche.report covers Tyrol and Carinthia, not all of Austria
const NAME: Record<BorderCountry, string> = {
  CH: "Switzerland",
  AT: "Tyrol & Carinthia",
  FR: "France",
};

/**
 * Winters covered by all three archives: avalanche.report starts in 1992/93,
 * ANENA publishes no rows for 2023/24. A winter is named by its second year.
 */
export const WINDOW = { from: 1993, to: 2023 };
const season = (w: number) => `${w - 1}/${String(w).slice(2)}`;
export const WINDOW_LABEL = `${season(WINDOW.from)}–${season(WINDOW.to)}`;

const pct = (n: number, total: number) => (total > 0 ? (n / total) * 100 : 0);

// ── Published figures (public) ─────────────────────────────────────────────

/** Techel et al. (2016), Table 2, CC BY 3.0: deaths per year, 1970–2015. */
const ALPS_1970_2015 = [
  { name: "France (Alps)", mean: 27.3, min: 8, max: 58, uncontrolled: 89, color: COLOR.FR },
  { name: "Austria", mean: 26.3, min: 3, max: 61, uncontrolled: 76, color: COLOR.AT },
  { name: "Switzerland", mean: 26.1, min: 11, max: 56, uncontrolled: 87, color: COLOR.CH },
  { name: "Italy", mean: 19.5, min: 5, max: 43, uncontrolled: 83, color: "#9aa5ad" },
];

export function AlpsComparisonChart() {
  const max = Math.max(...ALPS_1970_2015.map((c) => c.mean));
  return (
    <div className="w-full space-y-4">
      {ALPS_1970_2015.map((c, i) => (
        <div key={c.name} className="space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            <span>{c.name}</span>
            <span>
              <span className="text-foreground">{c.mean.toFixed(1)} / year</span>
              {" · "}range {c.min}&ndash;{c.max}
              {" · "}
              {100 - c.uncontrolled}% in villages or on roads
            </span>
          </div>
          <div className="h-3 w-full">
            <motion.div
              className="flex h-full gap-[2px]"
              initial={{ width: "0%" }}
              whileInView={{ width: `${(c.mean / max) * 100}%` }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              <div
                className="h-full"
                style={{ width: `${c.uncontrolled}%`, background: c.color }}
              />
              <div
                className="h-full flex-1 rounded-r-[4px]"
                style={{ background: c.color, opacity: 0.35 }}
              />
            </motion.div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Accident rows (only after the unlock) ──────────────────────────────────

const ACTIVITIES = [
  { label: "Ski touring", match: (a: string) => a.includes("tour") },
  { label: "Off-piste", match: (a: string) => a.includes("offpiste") },
  { label: "Mountaineering", match: (a: string) => a === "mountaineering" },
];
const OTHER = "Other or unknown";

const LEVELS = ["1 — Low", "2 — Moderate", "3 — Considerable", "4 — High", "5 — Very high"];
/** Below this many rated accidents a country is left out of the danger chart. */
const MIN_RATED = 50;

export interface ShareRow {
  label: string;
  values: { country: BorderCountry; share: number; count: number }[];
}

export interface CountrySummary {
  country: BorderCountry;
  name: string;
  accidents: number;
  deaths: number;
  deathsPerAccident: number;
  medianElevation: number | null;
  touring: number;
  offpiste: number;
  rated: number;
}

export function borderStats(rows: Row[]) {
  const byCountry = new Map<BorderCountry, Row[]>(COUNTRIES.map((c) => [c, []]));
  const winters = new Map<number, Record<BorderCountry, number>>();
  for (let w = WINDOW.from; w <= WINDOW.to; w++) winters.set(w, { CH: 0, AT: 0, FR: 0 });

  for (const row of rows) {
    const w = winterOf(row);
    const list = byCountry.get(row.country as BorderCountry);
    if (!list || w === null || !winters.has(w)) continue;
    list.push(row);
    winters.get(w)![row.country as BorderCountry] += 1;
  }

  const activityOf = (r: Row) =>
    ACTIVITIES.find((a) => a.match(r.activity ?? ""))?.label ?? OTHER;
  const levelOf = (r: Row) => +(r["forecasted.dangerlevel.rating1"] || 0);

  const summary: CountrySummary[] = COUNTRIES.map((country) => {
    const list = byCountry.get(country)!;
    const deaths = list.reduce((s, r) => s + (parseInt(r["number.dead"] || "0", 10) || 0), 0);
    const count = (label: string) => list.filter((r) => activityOf(r) === label).length;
    return {
      country,
      name: NAME[country],
      accidents: list.length,
      deaths,
      deathsPerAccident: list.length ? deaths / list.length : 0,
      medianElevation: median(
        list.map((r) => +r["start.zone.elevation"]).filter((e) => e > 0),
      ),
      touring: pct(count("Ski touring"), list.length),
      offpiste: pct(count("Off-piste"), list.length),
      rated: list.filter((r) => levelOf(r) > 0).length,
    };
  });

  const activity: ShareRow[] = [...ACTIVITIES.map((a) => a.label), OTHER].map((label) => ({
    label,
    values: COUNTRIES.map((country) => {
      const list = byCountry.get(country)!;
      const count = list.filter((r) => activityOf(r) === label).length;
      return { country, count, share: pct(count, list.length) };
    }),
  }));

  const ratedCountries = summary.filter((s) => s.rated >= MIN_RATED);
  const danger: ShareRow[] = LEVELS.map((label, i) => ({
    label,
    values: ratedCountries.map(({ country, rated }) => {
      const count = byCountry.get(country)!.filter((r) => levelOf(r) === i + 1).length;
      return { country, count, share: pct(count, rated) };
    }),
  }));

  const regionCount = new Map<string, { country: BorderCountry; count: number }>();
  for (const country of ["AT", "FR"] as const) {
    for (const r of byCountry.get(country)!) {
      for (const code of regionCodes(r)) {
        const entry = regionCount.get(code) ?? { country, count: 0 };
        entry.count += 1;
        regionCount.set(code, entry);
      }
    }
  }
  const regions = [...regionCount]
    .map(([code, v]) => ({ code, name: regionLabel(code), ...v }))
    .sort((a, b) => b.count - a.count);

  return {
    // The fallback of /api/accidents holds Swiss rows only
    complete: summary.every((s) => s.accidents > 0),
    winters: [...winters].map(([winter, counts]) => ({ winter, ...counts })),
    summary,
    activity,
    danger,
    regions,
  };
}

export type BorderStats = ReturnType<typeof borderStats>;

const winterConfig = {
  chSmooth: { label: NAME.CH, color: COLOR.CH },
  atSmooth: { label: NAME.AT, color: COLOR.AT },
  frSmooth: { label: NAME.FR, color: COLOR.FR },
} satisfies ChartConfig;

export function BorderWintersChart({ rows }: { rows: BorderStats["winters"] }) {
  const { ref, inView } = useMountWhenVisible();
  const data = useMemo(() => {
    const ch = smooth(rows, (r) => r.CH, 2);
    const at = smooth(rows, (r) => r.AT, 2);
    const fr = smooth(rows, (r) => r.FR, 2);
    return rows.map((r, i) => ({
      ...r,
      label: season(r.winter),
      chSmooth: ch[i],
      atSmooth: at[i],
      frSmooth: fr[i],
    }));
  }, [rows]);

  return (
    <div ref={ref} className="h-full w-full">
      {data.length === 0 ? (
        <Placeholder text="Loading…" />
      ) : (
        inView && (
          <ChartContainer config={winterConfig} className="aspect-auto h-full w-full">
            <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid vertical={false} strokeDasharray="2 4" />
              <XAxis dataKey="label" {...axisProps} minTickGap={28} tickMargin={8} />
              <YAxis {...axisProps} domain={[0, "auto"]} allowDecimals={false} />
              <ChartTooltip
                content={
                  <ClimateTooltip
                    labelSuffix=" (single winter)"
                    rows={COUNTRIES.map((c) => ({
                      key: c,
                      label: NAME[c],
                      unit: "",
                      color: COLOR[c],
                    }))}
                  />
                }
              />
              {(["ch", "at", "fr"] as const).map((c) => (
                <Line
                  key={c}
                  dataKey={`${c}Smooth`}
                  stroke={`var(--color-${c}Smooth)`}
                  strokeWidth={2}
                  dot={false}
                  animationDuration={1400}
                />
              ))}
              <ChartLegend content={<ChartLegendContent />} verticalAlign="top" />
            </LineChart>
          </ChartContainer>
        )
      )}
    </div>
  );
}

function Bar({ share, max, color }: { share: number; max: number; color: string }) {
  return (
    <div className="h-2 flex-1">
      <motion.div
        className="h-full rounded-r-[4px]"
        style={{ background: color }}
        initial={{ width: "0%" }}
        whileInView={{ width: `${max > 0 ? (share / max) * 100 : 0}%` }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  );
}

/** Shares per category, one bar per country. */
export function CountryShareBars({ rows }: { rows: ShareRow[] }) {
  const max = Math.max(...rows.flatMap((r) => r.values.map((v) => v.share)));
  const countries = rows[0]?.values.map((v) => v.country) ?? [];
  return (
    <div className="w-full space-y-3 font-mono text-[11px] text-muted-foreground">
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {countries.map((c) => (
          <span key={c} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px]" style={{ background: COLOR[c] }} />
            {NAME[c]}
          </span>
        ))}
      </div>
      {rows.map((row) => (
        <div key={row.label} className="space-y-1">
          <div className="uppercase tracking-widest">{row.label}</div>
          {row.values.map((v) => (
            <div key={v.country} className="flex items-center gap-2">
              <span className="w-5 shrink-0">{v.country}</span>
              <Bar share={v.share} max={max} color={COLOR[v.country]} />
              <span className="w-20 shrink-0 text-right tabular-nums text-foreground">
                {v.count} · {v.share.toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function BorderRegionsChart({ regions }: { regions: BorderStats["regions"] }) {
  const top = regions.slice(0, 8);
  const max = top[0]?.count ?? 0;
  return (
    <div className="w-full space-y-3 font-mono text-[11px] text-muted-foreground">
      {top.map((r) => (
        <div key={r.code} className="space-y-1">
          <div className="flex items-baseline justify-between gap-2 uppercase tracking-widest">
            <span>
              {r.name} ({r.country})
            </span>
            <span className="tabular-nums text-foreground">{r.count}</span>
          </div>
          <div className="flex">
            <Bar share={r.count} max={max} color={COLOR[r.country]} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BorderSummaryTable({ rows }: { rows: CountrySummary[] }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
        <thead className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          <tr className="border-b border-foreground/20">
            <th className="py-2 pr-3 font-normal">Archive</th>
            <th className="py-2 pr-3 text-right font-normal">Fatal accidents</th>
            <th className="py-2 pr-3 text-right font-normal">Deaths</th>
            <th className="py-2 pr-3 text-right font-normal">Deaths / accident</th>
            <th className="py-2 text-right font-normal">Median start zone</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((r) => (
            <tr key={r.country} className="border-b border-foreground/10">
              <td className="py-2 pr-3">
                <span
                  className="mr-2 inline-block h-2 w-2 rounded-[2px]"
                  style={{ background: COLOR[r.country] }}
                />
                {r.name}
              </td>
              <td className="py-2 pr-3 text-right">{r.accidents}</td>
              <td className="py-2 pr-3 text-right">{r.deaths}</td>
              <td className="py-2 pr-3 text-right">{r.deathsPerAccident.toFixed(2)}</td>
              <td className="py-2 text-right">
                {r.medianElevation === null ? "…" : `${Math.round(r.medianElevation)} m`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
