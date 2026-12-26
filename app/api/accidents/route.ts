import { unstable_cache } from "next/cache";
import { queryDatabricks } from "@/lib/databricks";
import { getUnlockedEmail } from "@/lib/unlock";

// Query Databricks at request time, never during `next build`: a build-time
// prerender would bake a failed or stale response into the static output.
export const dynamic = "force-dynamic";

// Mart is rebuilt by dbt at most daily: cache the result for a day.
const ONE_DAY = 86400;

/**
 * Fatal avalanche accidents CH/AT/FR from the data product `lawinenunfaelle`,
 * returned with the column names of the former SLF CSV so the charts keep
 * working, plus `country`, `source`, `coverage.scope`, `license` and
 * `attribution`. Values are strings, missing values "" (like d3.csv).
 *
 * GET /api/accidents            -> mart.fct_avalanche_accident_public
 *                                  (only openly licensed rows: SLF, Euregio
 *                                  since 1.10.2026). Cached on the CDN.
 * GET /api/accidents?scope=all  -> mart.fct_avalanche_accident (private: ANENA,
 *                                  LAWIS history). Only with a valid unlock
 *                                  cookie (see lib/unlock.ts), never cached
 *                                  publicly. A separate URL so the CDN can
 *                                  never serve it to anyone else.
 *
 * `location.approximate` is "true" where the source names only the municipality
 * (ANENA before 2024/25): the coordinates are then the municipality's centre.
 *
 * Activities keep the SLF vocabulary (tour, offpiste, transportation.corridor,
 * building) the dashboard filters on; other sources are mapped to it.
 */
function sql(from: string, slfActivity: string, approximate: string) {
  return `
select
  a.source_accident_id                             as \`avalanche.id\`,
  cast(a.accident_date as string)                  as \`date\`,
  a.season                                         as \`hydrological.year\`,
  -- Some Euregio rows carry the country name instead of the ISO code
  case when a.country in ('Österreich', 'Austria') then 'AT'
       when a.country in ('Italien', 'Italy') then 'IT'
       else a.country end                        as \`country\`,
  a.source                                         as \`source\`,
  case when a.country = 'CH' then trim(a.region_name)
       else coalesce(a.region_code, a.region_name, a.country) end as \`canton\`,
  trim(a.region_name)                              as \`region\`,
  trim(a.location)                                 as \`municipality\`,
  cast(a.latitude as string)                       as \`start.zone.coordinates.latitude\`,
  cast(a.longitude as string)                      as \`start.zone.coordinates.longitude\`,
  ${approximate}                                   as \`location.approximate\`,
  cast(cast(round(a.elevation_m) as int) as string) as \`start.zone.elevation\`,
  a.aspect                                         as \`start.zone.slope.aspect\`,
  cast(a.incline_deg as string)                    as \`start.zone.inclination\`,
  cast(a.danger_level as string)                   as \`forecasted.dangerlevel.rating1\`,
  cast(a.number_dead as string)                    as \`number.dead\`,
  cast(a.number_caught as string)                  as \`number.caught\`,
  cast(a.number_fully_buried as string)            as \`number.fully.buried\`,
  case
    when a.source = 'slf' then ${slfActivity}
    when a.activity = 'touring' then 'tour'
    when a.activity in ('offpiste', 'piste', 'building') then a.activity
    when a.activity = 'transport_route' then 'transportation.corridor'
    else a.activity
  end                                            as \`activity\`,
  a.coverage_scope                                 as \`coverage.scope\`,
  a.license                                        as \`license\`,
  a.attribution                                    as \`attribution\`
from ${from}
where a.is_fatal
order by a.accident_date, a.source, a.source_accident_id
`;
}

const PUBLIC_SQL = sql(
  // The public view has no raw SLF activity: take it from the SLF mart.
  `lawinenunfaelle.mart.fct_avalanche_accident_public a
left join slf.mart.fct_avalanche_accident s
  on a.source = 'slf' and s.avalanche_id = a.source_accident_id`,
  "trim(s.activity)",
  // Only French rows are approximate, and those are never public
  "''",
);
const PRIVATE_SQL = sql(
  "lawinenunfaelle.mart.fct_avalanche_accident a",
  "trim(a.activity_source_value)",
  "case when a.location_quality = 'commune_centre' then 'true' else '' end",
);

// Fallback while lawinenunfaelle.mart is missing or fails: SLF only (CH,
// CC BY 4.0), same columns. Keeps the dashboard working instead of empty.
const SLF_FALLBACK_SQL = `
select
  avalanche_id                                   as \`avalanche.id\`,
  cast(accident_date as string)                  as \`date\`,
  hydrological_year                              as \`hydrological.year\`,
  'CH'                                           as \`country\`,
  'slf'                                          as \`source\`,
  trim(canton)                                   as \`canton\`,
  trim(canton)                                   as \`region\`,
  trim(municipality)                             as \`municipality\`,
  cast(latitude as string)                       as \`start.zone.coordinates.latitude\`,
  cast(longitude as string)                      as \`start.zone.coordinates.longitude\`,
  cast(cast(round(start_zone_elevation_m) as int) as string) as \`start.zone.elevation\`,
  start_zone_aspect                              as \`start.zone.slope.aspect\`,
  cast(start_zone_inclination_deg as string)     as \`start.zone.inclination\`,
  cast(danger_level as string)                   as \`forecasted.dangerlevel.rating1\`,
  cast(number_dead as string)                    as \`number.dead\`,
  cast(number_caught as string)                  as \`number.caught\`,
  cast(number_fully_buried as string)            as \`number.fully.buried\`,
  trim(activity)                                 as \`activity\`,
  case when accident_date < date'1970-10-01' then 'fatal_only' else 'all' end as \`coverage.scope\`,
  'CC BY 4.0'                                    as \`license\`,
  'Quelle: SLF (www.slf.ch)'                     as \`attribution\`
from slf.mart.fct_avalanche_accident
where is_fatal
order by accident_date, avalanche_id
`;

const clean = (rows: Record<string, string | null>[]) =>
  rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v ?? ""])));

// Errors are thrown, so a failed query is never cached.
const loadPublic = unstable_cache(
  async () => clean(await queryDatabricks(PUBLIC_SQL)),
  ["lawinenunfaelle-public-fatal-v1"],
  { revalidate: ONE_DAY, tags: ["accidents"] },
);
const loadSlfFallback = unstable_cache(
  async () => clean(await queryDatabricks(SLF_FALLBACK_SQL)),
  ["slf-fatal-fallback-v1"],
  // Short: switch to lawinenunfaelle soon after its mart exists
  { revalidate: 600, tags: ["accidents"] },
);
// Server-side data cache only (not the CDN); reached only after the cookie check.
const loadPrivate = unstable_cache(
  async () => clean(await queryDatabricks(PRIVATE_SQL)),
  ["lawinenunfaelle-private-fatal-v2"],
  { revalidate: ONE_DAY, tags: ["accidents"] },
);

export async function GET(req: Request) {
  const all = new URL(req.url).searchParams.get("scope") === "all";

  if (all && !(await getUnlockedEmail())) {
    return Response.json(
      { error: "Not unlocked" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  try {
    const data = all ? await loadPrivate() : await loadPublic();
    return Response.json(data, {
      headers: {
        "Cache-Control": all
          ? "private, no-store"
          : `public, s-maxage=${ONE_DAY}, stale-while-revalidate=${ONE_DAY}`,
        "X-Data-Source": "lawinenunfaelle",
      },
    });
  } catch (err) {
    console.error("[api/accidents] lawinenunfaelle failed, falling back to SLF", err);
  }

  try {
    const data = await loadSlfFallback();
    return Response.json(data, {
      headers: {
        "Cache-Control": all
          ? "private, no-store"
          : "public, s-maxage=600, stale-while-revalidate=600",
        "X-Data-Source": "slf-fallback",
      },
    });
  } catch (err) {
    console.error("[api/accidents]", err);
    return Response.json(
      { error: "Failed to load accidents from Databricks" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
