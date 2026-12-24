import { after } from "next/server";
import { queryDatabricks } from "@/lib/databricks";

/**
 * History of unlock requests in a Databricks table (default
 * workspace.avadash.unlock_log, override with UNLOCK_LOG_TABLE as
 * catalog.schema.table). Created on first write. Never stores the code itself.
 *
 * Written with next/server `after()`, so it never delays or breaks the
 * response; a failed write is only logged.
 *
 *   select * from workspace.avadash.unlock_log order by event_at desc
 */
export type UnlockEvent =
  | "code_requested" // registered address, code sent
  | "code_send_failed" // registered address, mail failed
  | "not_registered" // address not in UNLOCK_EMAILS, nothing sent
  | "unlocked" // correct code, session started
  | "code_invalid" // wrong code, or no valid code for this address
  | "code_expired" // too many attempts or expired
  | "locked"; // locked again in the dashboard

function table() {
  const t = process.env.UNLOCK_LOG_TABLE?.trim() || "workspace.avadash.unlock_log";
  if (!/^[A-Za-z0-9_]+\.[A-Za-z0-9_]+\.[A-Za-z0-9_]+$/.test(t)) {
    throw new Error(`UNLOCK_LOG_TABLE must be catalog.schema.table, got "${t}"`);
  }
  return t;
}

let ensured: Promise<void> | null = null;
function ensureTable(t: string) {
  ensured ??= (async () => {
    const [catalog, schema] = t.split(".");
    await queryDatabricks(`create schema if not exists ${catalog}.${schema}`);
    await queryDatabricks(`
      create table if not exists ${t} (
        event_at timestamp,
        event string,
        email string,
        code_expires_at timestamp,
        unlock_expires_at timestamp,
        ip string,
        user_agent string
      )
      comment 'AvaDash: requested unlock codes (OTP) and unlocks. Written by /api/unlock.'`);
  })().catch((err) => {
    ensured = null;
    throw err;
  });
  return ensured;
}

const iso = (unixSeconds?: number) =>
  unixSeconds ? new Date(unixSeconds * 1000).toISOString() : null;

export function logUnlockEvent(
  req: Request,
  event: UnlockEvent,
  email: string | null,
  { codeExpiresAt, unlockExpiresAt }: { codeExpiresAt?: number; unlockExpiresAt?: number } = {},
) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    null;
  const userAgent = req.headers.get("user-agent")?.slice(0, 300) ?? null;
  // Time of the event itself: the insert may run later (warehouse start)
  const eventAt = new Date().toISOString();

  after(async () => {
    try {
      const t = table();
      await ensureTable(t);
      await queryDatabricks(
        `insert into ${t} values (cast(:event_at as timestamp), :event, :email,
           try_cast(:code_expires_at as timestamp), try_cast(:unlock_expires_at as timestamp),
           :ip, :user_agent)`,
        {
          parameters: [
            { name: "event_at", value: eventAt },
            { name: "event", value: event },
            { name: "email", value: email ? email.slice(0, 254) : null },
            { name: "code_expires_at", value: iso(codeExpiresAt) },
            { name: "unlock_expires_at", value: iso(unlockExpiresAt) },
            { name: "ip", value: ip },
            { name: "user_agent", value: userAgent },
          ],
        },
      );
    } catch (err) {
      console.error("[unlock-log]", err);
    }
  });
}
