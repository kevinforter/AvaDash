/**
 * Fatal avalanche accidents (CH/AT/FR) from the Databricks data product
 * `lawinenunfaelle`, via /api/accidents. Rows use the column names of the
 * former SLF CSV, with string values, plus `country`, `source`,
 * `coverage.scope`, `license` and `attribution`.
 *
 * scope "public" (default): openly licensed rows only.
 * scope "all": also private rows (ANENA, LAWIS history); needs the unlock
 * cookie, see lib/unlock.ts and /api/unlock.
 *
 * Weather before each accident (Open-Meteo, columns `weather.*`) comes from
 * /api/accident-weather and is merged in by `avalanche.id`. If that request
 * fails, the accidents are returned without weather.
 */
export type AccidentRow = Record<string, string>;

export type AccidentScope = "public" | "all";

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

export async function fetchAccidents({
  scope = "public",
  countries,
}: {
  scope?: AccidentScope;
  /** Keep only these countries (ISO codes); all if omitted. */
  countries?: string[];
} = {}): Promise<AccidentRow[]> {
  const url = scope === "all" ? "/api/accidents?scope=all" : "/api/accidents";
  const [res, weather] = await Promise.all([
    fetch(url, { credentials: "same-origin" }),
    fetchWeather(),
  ]);
  if (!res.ok) throw new Error(`Failed to load accidents (${res.status})`);
  let rows: AccidentRow[] = await res.json();
  if (countries?.length) rows = rows.filter((r) => countries.includes(r.country));
  if (weather.size === 0) return rows;
  return rows.map((r) => {
    const w = r.source === "slf" ? weather.get(r["avalanche.id"]) : undefined;
    return w ? { ...w, ...r } : r;
  });
}

/** Unlock state of this browser (see /api/unlock). */
export async function fetchUnlockState(): Promise<{ unlocked: boolean; email: string | null }> {
  try {
    const res = await fetch("/api/unlock", { cache: "no-store" });
    if (!res.ok) return { unlocked: false, email: null };
    return res.json();
  } catch {
    return { unlocked: false, email: null };
  }
}
