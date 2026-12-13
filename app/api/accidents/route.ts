import { queryDatabricks } from "@/lib/databricks";

// Mart is rebuilt by dbt at most daily: cache the response for a day.
export const revalidate = 86400;

/**
 * Fatal avalanche accidents from slf.mart.fct_avalanche_accident, returned with
 * the column names of the former EnviDat CSV
 * (avalanche_accidents_fatal_switzerland_since_1936.csv) so the charts keep
 * working unchanged. Values are strings and missing values are "", like d3.csv.
 *
 * The fact table holds every accident since 1970/71 plus fatal ones since
 * 1936/37; the CSV only had fatal ones, hence `where is_fatal`.
 */
const SQL = `
select
  avalanche_id                                   as \`avalanche.id\`,
  cast(accident_date as string)                  as \`date\`,
  hydrological_year                              as \`hydrological.year\`,
  trim(canton)                                   as \`canton\`,
  trim(municipality)                             as \`municipality\`,
  cast(latitude as string)                       as \`start.zone.coordinates.latitude\`,
  cast(longitude as string)                      as \`start.zone.coordinates.longitude\`,
  coordinates_quality                            as \`coordinates.quality\`,
  cast(cast(round(start_zone_elevation_m) as int) as string) as \`start.zone.elevation\`,
  start_zone_aspect                              as \`start.zone.slope.aspect\`,
  cast(start_zone_inclination_deg as string)     as \`start.zone.inclination\`,
  cast(danger_level as string)                   as \`forecasted.dangerlevel.rating1\`,
  cast(number_dead as string)                    as \`number.dead\`,
  cast(number_caught as string)                  as \`number.caught\`,
  cast(number_fully_buried as string)            as \`number.fully.buried\`,
  trim(activity)                                 as \`activity\`
from slf.mart.fct_avalanche_accident
where is_fatal
order by accident_date, avalanche_id
`;

export async function GET() {
  try {
    const rows = await queryDatabricks(SQL);
    const data = rows.map((r) =>
      Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v ?? ""])),
    );
    return Response.json(data);
  } catch (err) {
    console.error("[api/accidents]", err);
    return Response.json(
      { error: "Failed to load accidents from Databricks" },
      { status: 502 },
    );
  }
}
