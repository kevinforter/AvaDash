/**
 * Fatal avalanche accidents from the Databricks SLF mart, via /api/accidents.
 * Rows use the column names of the former CSV, with string values.
 */
export type AccidentRow = Record<string, string>;

export async function fetchAccidents(): Promise<AccidentRow[]> {
  const res = await fetch("/api/accidents");
  if (!res.ok) throw new Error(`Failed to load accidents (${res.status})`);
  return res.json();
}
