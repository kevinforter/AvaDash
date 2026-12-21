/**
 * Minimal client for the Databricks SQL Statement Execution API.
 * Reads DATABRICKS_HOST, DATABRICKS_TOKEN and DATABRICKS_WAREHOUSE_ID from the
 * environment (.env.local locally, project env vars on Vercel). Never expose
 * these to the browser.
 */

type Column = { name: string };
type StatementResponse = {
  statement_id: string;
  status: { state: string; error?: { message?: string } };
  manifest?: { schema?: { columns?: Column[] }; total_chunk_count?: number };
  result?: {
    data_array?: (string | null)[][];
    next_chunk_internal_link?: string;
  };
};

function config() {
  // Accept the host with or without scheme ("dbc-….cloud.databricks.com").
  const rawHost = process.env.DATABRICKS_HOST?.trim().replace(/\/+$/, "");
  const host =
    rawHost && !/^https?:\/\//i.test(rawHost) ? `https://${rawHost}` : rawHost;
  const token = process.env.DATABRICKS_TOKEN?.trim();
  const warehouseId = process.env.DATABRICKS_WAREHOUSE_ID?.trim();
  if (!host || !token || !warehouseId) {
    throw new Error(
      "Databricks is not configured: set DATABRICKS_HOST, DATABRICKS_TOKEN and DATABRICKS_WAREHOUSE_ID",
    );
  }
  return { host, token, warehouseId };
}

async function call<T>(url: string, token: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Databricks ${res.status}: ${await res.text()}`);
  }
  return (await res.json()) as T;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Runs a SQL statement and returns the rows as objects keyed by column name. */
export type SqlParam = { name: string; value: string | null; type?: string };

export async function queryDatabricks(
  statement: string,
  {
    timeoutMs = 120_000,
    parameters,
  }: {
    timeoutMs?: number;
    /** Named parameters (:name in the statement), sent separately: no SQL injection */
    parameters?: SqlParam[];
  } = {},
): Promise<Record<string, string | null>[]> {
  const { host, token, warehouseId } = config();

  let res = await call<StatementResponse>(`${host}/api/2.0/sql/statements`, token, {
    method: "POST",
    body: JSON.stringify({
      warehouse_id: warehouseId,
      statement,
      ...(parameters ? { parameters } : {}),
      wait_timeout: "50s",
      on_wait_timeout: "CONTINUE",
      disposition: "INLINE",
      format: "JSON_ARRAY",
    }),
  });

  // A stopped serverless warehouse can take longer than 50s to start: poll.
  const deadline = Date.now() + timeoutMs;
  while (res.status.state === "PENDING" || res.status.state === "RUNNING") {
    if (Date.now() > deadline) {
      throw new Error(`Databricks statement ${res.statement_id} timed out`);
    }
    await sleep(2_000);
    res = await call<StatementResponse>(
      `${host}/api/2.0/sql/statements/${res.statement_id}`,
      token,
    );
  }

  if (res.status.state !== "SUCCEEDED") {
    throw new Error(
      `Databricks statement ${res.status.state}: ${res.status.error?.message ?? "unknown error"}`,
    );
  }

  const columns = res.manifest?.schema?.columns?.map((c) => c.name) ?? [];
  const rows: (string | null)[][] = [...(res.result?.data_array ?? [])];

  let next = res.result?.next_chunk_internal_link;
  while (next) {
    const chunk = await call<NonNullable<StatementResponse["result"]>>(
      `${host}${next}`,
      token,
    );
    rows.push(...(chunk.data_array ?? []));
    next = chunk.next_chunk_internal_link;
  }

  return rows.map((row) =>
    Object.fromEntries(columns.map((name, i) => [name, row[i]])),
  );
}
