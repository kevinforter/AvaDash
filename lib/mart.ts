import { queryDatabricks } from "@/lib/databricks";
import { isMotherDuckConfigured, queryMotherDuck } from "@/lib/motherduck";

/**
 * Reads the mart tables from MotherDuck, where Dagster (kpdw repo,
 * docs/motherduck.md) copies them after each dbt run. Databricks is only
 * queried if MOTHERDUCK_TOKEN is not set or MotherDuck fails, so a locked
 * Databricks warehouse no longer empties the dashboard.
 *
 * Statements are written once, in Databricks SQL. Keep them to functions that
 * DuckDB also has; names and quoting are translated by toMotherDuckSql().
 */
export async function queryMart(statement: string) {
  if (isMotherDuckConfigured()) {
    try {
      return await queryMotherDuck(toMotherDuckSql(statement));
    } catch (err) {
      console.error("[mart] MotherDuck failed, falling back to Databricks", err);
    }
  }
  return queryDatabricks(statement);
}

/** The only openly licensed table of an otherwise private data product. */
const PUBLIC_TABLE = "lawinenunfaelle.fct_avalanche_accident_public";
const PUBLIC_PRODUCTS = ["slf", "meteoschweiz", "openmeteo"];

/**
 * `slf.mart.x` -> `kpdw.slf.x`; tables without an open licence are in a
 * database of their own, `kpdw_private`. Same rule as in the export
 * (dagster/kpdw/motherduck_core.py).
 */
export function toMotherDuckSql(statement: string) {
  return statement
    .replace(/\b(\w+)\.mart\.(\w+)/g, (_, product: string, table: string) => {
      const isPublic =
        PUBLIC_PRODUCTS.includes(product) || `${product}.${table}` === PUBLIC_TABLE;
      return `${isPublic ? "kpdw" : "kpdw_private"}.${product}.${table}`;
    })
    .replaceAll("`", '"');
}
