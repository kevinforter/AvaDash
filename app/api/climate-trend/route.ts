import { unstable_cache } from "next/cache";
import { queryDatabricks } from "@/lib/databricks";

// Downloads and queries at request time, never during `next build`.
export const dynamic = "force-dynamic";

const ONE_DAY = 86400;

/**
 * Climate trend per avalanche winter (Nov–Apr, named by the year of its
 * January) for Section 10 of the report. Two sources:
 *
 * - MeteoSchweiz Open Data (OGD), downloaded as files from data.geo.admin.ch
 *   (there is no query API yet):
 *   - ogd-nbcn, the homogeneous climate series: winter mean temperature
 *     (ths200m0) of 12 mountain stations, as an anomaly to 1961–1990.
 *   - ogd-nime, the manual precipitation network: monthly new snow sum
 *     (hns000m0) and mean snow depth (hto000m0) of 7 stations with ongoing
 *     series, as % of their 1961–1990 mean.
 * - SLF manual study plots since 1930 (slf.mart.fct_snow_daily): mean snow
 *   depth Dec–Mar and snow-cover days Nov–Apr per station, compared with the
 *   station's own 1961–1990 mean, then averaged per elevation band.
 *
 * Each station is compared with itself before averaging, so stations that
 * start or stop do not shift the average. Either source may fail on its own:
 * its fields are then null and `errors` names it.
 */

const OGD = "https://data.geo.admin.ch";

// Homogeneous series (NBCN), mountain stations above 1000 m
const TEMP_STATIONS = [
  "ant", "chd", "dav", "eng", "grc", "grh", "gsb", "jun", "sae", "sam", "sbe", "sia",
];
// Manual precipitation network, ongoing snow series back to before 1961
const SNOW_STATIONS = ["sae", "sia", "scu", "air", "gtt", "elm", "chd"];

const REF_FROM = 1961;
const REF_TO = 1990;
const FIRST_WINTER = 1950;

type Monthly = Map<string, Map<string, number>>; // "YYYY-MM" -> param -> value

async function fetchMonthly(url: string): Promise<Monthly> {
  const res = await fetch(url, {
    headers: { "User-Agent": "ava-dash" },
    next: { revalidate: ONE_DAY },
  });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const lines = (await res.text()).trim().split(/\r?\n/);
  const header = lines[0].split(";");
  const out: Monthly = new Map();
  for (const line of lines.slice(1)) {
    const cells = line.split(";");
    // reference_timestamp: "01.11.1961 00:00"
    const m = /^(\d{2})\.(\d{2})\.(\d{4})/.exec(cells[1] ?? "");
    if (!m) continue;
    const values = new Map<string, number>();
    header.forEach((name, i) => {
      if (i < 2 || cells[i] === "" || cells[i] === undefined) return;
      const v = Number(cells[i]);
      if (Number.isFinite(v)) values.set(name, v);
    });
    out.set(`${m[3]}-${m[2]}`, values);
  }
  return out;
}

const WINTER_MONTHS = [11, 12, 1, 2, 3, 4];
const CORE_MONTHS = [12, 1, 2, 3];

function monthKey(winter: number, month: number) {
  const year = month >= 10 ? winter - 1 : winter;
  return `${year}-${String(month).padStart(2, "0")}`;
}

/** Aggregate one parameter over the given months of each winter; null if a month is missing. */
function perWinter(
  data: Monthly,
  param: string,
  months: number[],
  agg: "mean" | "sum",
): Map<number, number> {
  const years = new Set<number>();
  for (const k of data.keys()) years.add(+k.slice(0, 4));
  const out = new Map<number, number>();
  for (const winter of years) {
    let sum = 0;
    let ok = true;
    for (const month of months) {
      const v = data.get(monthKey(winter, month))?.get(param);
      if (v === undefined) {
        ok = false;
        break;
      }
      sum += v;
    }
    if (ok) out.set(winter, agg === "mean" ? sum / months.length : sum);
  }
  return out;
}

function refMean(series: Map<number, number>): number | null {
  const ref = [...series].filter(([w]) => w >= REF_FROM && w <= REF_TO).map(([, v]) => v);
  if (ref.length < 20) return null;
  return ref.reduce((a, b) => a + b, 0) / ref.length;
}

/** Average over stations of (value − ref) or (100 · value / ref), per winter. */
function combine(
  stations: Map<number, number>[],
  mode: "diff" | "pct",
): Map<number, { value: number; n: number }> {
  const acc = new Map<number, { sum: number; n: number }>();
  for (const series of stations) {
    const ref = refMean(series);
    if (ref === null || (mode === "pct" && ref <= 0)) continue;
    for (const [winter, v] of series) {
      const a = acc.get(winter) ?? { sum: 0, n: 0 };
      a.sum += mode === "diff" ? v - ref : (100 * v) / ref;
      a.n += 1;
      acc.set(winter, a);
    }
  }
  return new Map([...acc].map(([w, a]) => [w, { value: a.sum / a.n, n: a.n }]));
}

const loadMeteoSwiss = unstable_cache(
  async () => {
    const [temp, snow] = await Promise.all([
      Promise.all(
        TEMP_STATIONS.map((s) =>
          fetchMonthly(`${OGD}/ch.meteoschweiz.ogd-nbcn/${s}/ogd-nbcn_${s}_m.csv`).catch(() => null),
        ),
      ),
      Promise.all(
        SNOW_STATIONS.map((s) =>
          fetchMonthly(`${OGD}/ch.meteoschweiz.ogd-nime/${s}/ogd-nime_${s}_m.csv`).catch(() => null),
        ),
      ),
    ]);
    const tempOk = temp.filter((d): d is Monthly => d !== null);
    const snowOk = snow.filter((d): d is Monthly => d !== null);
    if (tempOk.length === 0 && snowOk.length === 0) {
      throw new Error("No MeteoSchweiz file could be downloaded");
    }
    const tempAnom = combine(tempOk.map((d) => perWinter(d, "ths200m0", WINTER_MONTHS, "mean")), "diff");
    const newSnow = combine(snowOk.map((d) => perWinter(d, "hns000m0", WINTER_MONTHS, "sum")), "pct");
    const depth = combine(snowOk.map((d) => perWinter(d, "hto000m0", CORE_MONTHS, "mean")), "pct");
    return {
      tempAnom: Object.fromEntries([...tempAnom].map(([w, v]) => [w, v.value])),
      newSnowPct: Object.fromEntries([...newSnow].map(([w, v]) => [w, v.value])),
      depthPct: Object.fromEntries([...depth].map(([w, v]) => [w, v.value])),
      tempStations: tempOk.length,
      snowStations: snowOk.length,
    };
  },
  ["meteoschweiz-climate-trend-v1"],
  { revalidate: ONE_DAY },
);

const SLF_SQL = `
with d as (
  select station_key, measure_date, hs_cm, hn_1d_cm,
    case when month(measure_date) >= 10 then year(measure_date) + 1 else year(measure_date) end as winter
  from slf.mart.fct_snow_daily
  where method = 'manual' and month(measure_date) in (11, 12, 1, 2, 3, 4)
), station_winter as (
  select station_key, winter,
    avg(case when month(measure_date) in (12, 1, 2, 3) then hs_cm end) as hs_mean,
    sum(case when hs_cm >= 1 then 1 else 0 end) as snow_days
  from d
  group by 1, 2
  having count(hs_cm) >= 150
), ref as (
  select station_key, avg(hs_mean) as ref_hs, avg(snow_days) as ref_sd
  from station_winter
  where winter between ${REF_FROM} and ${REF_TO}
  group by 1
  having count(*) >= 20 and avg(hs_mean) > 0
)
select
  cast(w.winter as string)                                      as winter,
  case when s.elevation_m >= 1500 then 'high' else 'low' end    as band,
  cast(count(*) as string)                                      as stations,
  cast(avg(100 * w.hs_mean / r.ref_hs) as string)               as hs_pct,
  cast(avg(w.snow_days - r.ref_sd) as string)                   as snow_days_diff
from station_winter w
join ref r using (station_key)
join slf.mart.dim_station s using (station_key)
where s.elevation_m >= 800 and w.winter >= ${FIRST_WINTER}
group by 1, 2
having count(*) >= 10
order by 1, 2
`;

const loadSlf = unstable_cache(
  async () => {
    const rows = await queryDatabricks(SLF_SQL);
    return rows.map((r) => ({
      winter: Number(r.winter),
      band: r.band as "high" | "low",
      stations: Number(r.stations),
      hsPct: Number(r.hs_pct),
      snowDaysDiff: Number(r.snow_days_diff),
    }));
  },
  ["slf-climate-trend-v1"],
  { revalidate: ONE_DAY, tags: ["accidents"] },
);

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

const round = (v: number | undefined, digits = 1) =>
  v === undefined || !Number.isFinite(v) ? null : +v.toFixed(digits);

export async function GET() {
  const [ms, slf] = await Promise.allSettled([loadMeteoSwiss(), loadSlf()]);
  const errors: string[] = [];
  if (ms.status === "rejected") {
    console.error("[api/climate-trend] MeteoSchweiz", ms.reason);
    errors.push("meteoschweiz");
  }
  if (slf.status === "rejected") {
    console.error("[api/climate-trend] SLF", slf.reason);
    errors.push("slf");
  }
  if (errors.length === 2) {
    return Response.json({ error: "Failed to load climate data" }, { status: 502 });
  }

  const m = ms.status === "fulfilled" ? ms.value : null;
  const s = slf.status === "fulfilled" ? slf.value : [];
  const slfBy = new Map(s.map((r) => [`${r.winter}-${r.band}`, r]));

  const winters = new Set<number>();
  if (m) for (const k of Object.keys(m.tempAnom)) winters.add(+k);
  for (const r of s) winters.add(r.winter);

  const data: ClimateWinter[] = [...winters]
    .filter((w) => w >= FIRST_WINTER)
    .sort((a, b) => a - b)
    .map((w) => ({
      winter: w,
      tempAnom: round(m?.tempAnom[w], 2),
      msNewSnowPct: round(m?.newSnowPct[w]),
      msDepthPct: round(m?.depthPct[w]),
      slfDepthHighPct: round(slfBy.get(`${w}-high`)?.hsPct),
      slfDepthLowPct: round(slfBy.get(`${w}-low`)?.hsPct),
      slfSnowDaysHigh: round(slfBy.get(`${w}-high`)?.snowDaysDiff),
      slfSnowDaysLow: round(slfBy.get(`${w}-low`)?.snowDaysDiff),
    }));

  return Response.json(
    {
      reference: `${REF_FROM}–${REF_TO}`,
      stations: {
        temperature: m?.tempStations ?? 0,
        meteoswissSnow: m?.snowStations ?? 0,
        slfHigh: Math.max(0, ...s.filter((r) => r.band === "high").map((r) => r.stations)),
        slfLow: Math.max(0, ...s.filter((r) => r.band === "low").map((r) => r.stations)),
      },
      errors,
      winters: data,
    },
    {
      headers: {
        "Cache-Control": `public, s-maxage=${ONE_DAY}, stale-while-revalidate=${ONE_DAY}`,
      },
    },
  );
}
