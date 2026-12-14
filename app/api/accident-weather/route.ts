import { unstable_cache } from "next/cache";
import { queryDatabricks } from "@/lib/databricks";

// Query Databricks at request time, never during `next build`.
export const dynamic = "force-dynamic";

const ONE_DAY = 86400;

/**
 * Weather before each fatal accident, from openmeteo.mart.fct_accident_weather
 * (Open-Meteo reanalysis, ERA5, since 1940), keyed by `avalanche.id` like
 * /api/accidents. Served separately so the accidents keep loading even if the
 * weather mart is missing or fails. Values are strings, missing values "".
 */
const SQL = `
select
  a.avalanche_id                                 as \`avalanche.id\`,
  cast(w.snowfall_d0_cm as string)               as \`weather.snowfall.d0.cm\`,
  cast(w.snowfall_3d_cm as string)               as \`weather.snowfall.3d.cm\`,
  cast(w.precipitation_3d_mm as string)          as \`weather.precipitation.3d.mm\`,
  cast(w.temperature_max_d0_c as string)         as \`weather.temperature.max.d0.c\`,
  cast(w.temperature_mean_d0_c as string)        as \`weather.temperature.mean.d0.c\`,
  cast(w.warming_c as string)                    as \`weather.warming.c\`,
  cast(w.wind_gust_max_4d_kmh as string)         as \`weather.wind.gust.max.kmh\`,
  cast(cast(round(w.grid_elevation_m) as int) as string) as \`weather.grid.elevation.m\`
from slf.mart.fct_avalanche_accident a
join openmeteo.mart.fct_accident_weather w using (accident_key)
where a.is_fatal
`;

const loadWeather = unstable_cache(
  async () => {
    const rows = await queryDatabricks(SQL);
    return rows.map((r) =>
      Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v ?? ""])),
    );
  },
  ["openmeteo-fatal-accident-weather-v1"],
  { revalidate: ONE_DAY, tags: ["accidents"] },
);

export async function GET() {
  try {
    const data = await loadWeather();
    return Response.json(data, {
      headers: {
        "Cache-Control": `public, s-maxage=${ONE_DAY}, stale-while-revalidate=${ONE_DAY}`,
      },
    });
  } catch (err) {
    console.error("[api/accident-weather]", err);
    return Response.json(
      { error: "Failed to load accident weather from Databricks" },
      { status: 502 },
    );
  }
}
