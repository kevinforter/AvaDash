/**
 * Fatal avalanche accidents from the Databricks SLF mart, via /api/accidents.
 * Rows use the column names of the former CSV, with string values.
 *
 * Weather before each accident (Open-Meteo, columns `weather.*`) comes from
 * /api/accident-weather and is merged in by `avalanche.id`. If that request
 * fails, the accidents are returned without weather.
 */
export type AccidentRow = Record<string, string>;

async function fetchWeather(): Promise<Map<string, AccidentRow>> {
  try {
    const res = await fetch("/api/accident-weather");
    if (!res.ok) throw new Error(`status ${res.status}`);
    const rows: AccidentRow[] = await res.json();
    return new Map(rows.map((r) => [r["avalanche.id"], r]));
  } catch (err) {
    console.warn("Accident weather unavailable:", err);
    return new Map();
  }
}

export async function fetchAccidents(): Promise<AccidentRow[]> {
  const [res, weather] = await Promise.all([fetch("/api/accidents"), fetchWeather()]);
  if (!res.ok) throw new Error(`Failed to load accidents (${res.status})`);
  const rows: AccidentRow[] = await res.json();
  if (weather.size === 0) return rows;
  return rows.map((r) => {
    const w = weather.get(r["avalanche.id"]);
    return w ? { ...w, ...r } : r;
  });
}
