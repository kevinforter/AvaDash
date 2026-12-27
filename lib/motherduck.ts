import { Client } from "pg";

/**
 * Minimal MotherDuck client over its Postgres endpoint (DuckDB SQL, not
 * Postgres SQL). Server-side only: the token must never reach the browser.
 *
 * One connection per query: results are cached for a day (see the API routes),
 * so there is nothing to pool.
 */
export const isMotherDuckConfigured = () => !!process.env.MOTHERDUCK_TOKEN?.trim();

export async function queryMotherDuck(
  statement: string,
): Promise<Record<string, string | null>[]> {
  const client = new Client({
    // The host depends on the region of the MotherDuck organization
    host: process.env.MOTHERDUCK_HOST?.trim() || "pg.eu-central-1-aws.motherduck.com",
    port: 5432,
    user: "postgres",
    password: process.env.MOTHERDUCK_TOKEN?.trim(),
    database: "md:",
    ssl: { rejectUnauthorized: true },
    connectionTimeoutMillis: 10_000,
    query_timeout: 30_000,
  });
  // Without a listener, a connection dropped while idle would crash the process
  client.on("error", (err) => console.error("[motherduck]", err));
  try {
    await client.connect();
    const { rows } = await client.query<Record<string, string | null>>(statement);
    return rows;
  } finally {
    await client.end().catch(() => {});
  }
}
