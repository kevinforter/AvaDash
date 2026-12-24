import { createHmac } from "node:crypto";
import { dash } from "@better-auth/infra";
import { redisStorage } from "@better-auth/redis-storage";
import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins";
import { Redis } from "ioredis";
import { after } from "next/server";
import { headers } from "next/headers";
import { sendUnlockCode } from "@/lib/mailer";
import { logUnlockEvent } from "@/lib/unlockLog";

/**
 * "Unlock all data" flow for the dashboard, built on Better Auth (e-mail OTP).
 *
 * Better Auth creates and checks the codes, counts wrong attempts, limits
 * requests per IP and keeps the sessions. Codes, counters and sessions live in
 * Redis (REDIS_URL) and expire there on their own. There is no user table:
 * UNLOCK_EMAILS decides who gets in, and is checked again on every request.
 *
 * /api/unlock/* calls the Better Auth endpoints it needs through callAuth().
 * Publicly, only the read-only ones for the Better Auth dashboard are exposed
 * (see handleDashboard()). Server only.
 */

const CODE_DIGITS = 8;
const CODE_TTL_S = 10 * 60;
const SESSION_TTL_S = 30 * 24 * 60 * 60;
const MAX_ATTEMPTS = 5;
/** Requests per minute and IP, separately for requesting and for checking a code */
const MAX_REQUESTS_PER_MINUTE = 5;

const AUTH_PATH = "/api/auth";

/**
 * What the Better Auth dashboard (dash.better-auth.com) may call. Reading only:
 * its endpoints for creating, changing or impersonating users stay closed.
 */
const DASHBOARD_ENDPOINTS = new Set([
  "/dash/validate",
  "/dash/config",
  "/dash/list-users",
  "/dash/user",
  "/dash/user-stats",
  "/dash/user-graph-data",
  "/dash/user-retention-data",
]);

export function normalizeEmail(email: unknown) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function isAllowed(email: string) {
  const allow = (process.env.UNLOCK_EMAILS ?? "")
    .split(/[,;\s]+/)
    .map(normalizeEmail)
    .filter(Boolean);
  return email !== "" && allow.includes(email);
}

function createAuth() {
  const secret = process.env.UNLOCK_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error("UNLOCK_SECRET is not set (min. 32 characters)");
  }
  const redisUrl = process.env.REDIS_URL?.trim();
  if (!redisUrl) throw new Error("REDIS_URL is not set");

  const dashApiKey = process.env.BETTER_AUTH_API_KEY?.trim();

  // Fail fast instead of hanging when Redis is unreachable
  const redis = new Redis(redisUrl, {
    lazyConnect: true,
    connectTimeout: 5_000,
    commandTimeout: 5_000,
    maxRetriesPerRequest: 1,
  });
  redis.on("error", (err) => console.error("[unlock] redis", err.message));

  return betterAuth({
    appName: "AvaDash",
    secret,
    basePath: AUTH_PATH,
    // Production and preview deployments, plus an own domain if there is one
    baseURL: {
      allowedHosts: [
        "localhost:*",
        "*.vercel.app",
        ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
          ? [process.env.VERCEL_PROJECT_PRODUCTION_URL]
          : []),
      ],
    },
    // Previews may share the Redis database with production
    secondaryStorage: redisStorage({
      client: redis,
      keyPrefix: `avadash:${process.env.VERCEL_ENV ?? "local"}:`,
    }),
    session: {
      expiresIn: SESSION_TTL_S,
      disableSessionRefresh: true,
      // Always ask Redis, so that locking takes effect at once
      cookieCache: { enabled: false },
      // dash() needs a session table, here only in memory. Redis stays the only
      // source ("preserve" = never fall back to the table), else a locked
      // session could live on in another server instance.
      ...(dashApiKey ? { storeSessionInDatabase: true, preserveSessionInDatabase: true } : {}),
    },
    verification: { storeIdentifier: "hashed" },
    rateLimit: { enabled: true, storage: "secondary-storage" },
    advanced: {
      cookiePrefix: "ava",
      defaultCookieAttributes: { sameSite: "strict" },
      // Set by Vercel, can't be forged by the client there
      ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for"] },
      // Mails go out after the response, so its timing doesn't reveal
      // whether an address is registered
      backgroundTasks: { handler: (task) => after(() => task) },
    },
    telemetry: { enabled: false },
    databaseHooks: {
      user: { create: { before: async (user) => isAllowed(normalizeEmail(user.email)) } },
    },
    plugins: [
      emailOTP({
        otpLength: CODE_DIGITS,
        expiresIn: CODE_TTL_S,
        allowedAttempts: MAX_ATTEMPTS,
        rateLimit: { window: 60, max: MAX_REQUESTS_PER_MINUTE },
        // Keyed hash: a plain hash of 8 digits could be reversed by trying all
        storeOTP: {
          hash: async (otp) =>
            createHmac("sha256", secret).update(`otp:${otp}`).digest("base64url"),
        },
        // Called for every address, so all of them count towards the rate limit
        async sendVerificationOTP({ email, otp, type }, ctx) {
          const req = ctx?.request;
          if (type !== "sign-in" || !req) return;
          if (!isAllowed(email)) {
            logUnlockEvent(req, "not_registered", email);
            return;
          }
          const codeExpiresAt = Math.floor(Date.now() / 1000) + CODE_TTL_S;
          try {
            await sendUnlockCode(email, otp, CODE_TTL_S / 60);
            logUnlockEvent(req, "code_requested", email, { codeExpiresAt });
          } catch (err) {
            console.error("[unlock] mail", err);
            logUnlockEvent(req, "code_send_failed", email, { codeExpiresAt });
          }
        },
      }),
      // Monitoring: reports sign-ins to the Better Auth dashboard, if configured
      ...(dashApiKey ? [dash({ apiKey: dashApiKey })] : []),
    ],
  });
}

// Created on first use: `next build` has no secrets and needs no Redis
let instance: ReturnType<typeof createAuth> | undefined;
const auth = () => (instance ??= createAuth());

/** Runs one Better Auth endpoint for a browser request, incl. its rate limit. */
function callAuth(req: Request, path: string, body: object) {
  const h = new Headers(req.headers);
  h.set("content-type", "application/json");
  h.delete("content-length");
  return auth().handler(
    new Request(new URL(AUTH_PATH + path, req.url), {
      method: "POST",
      headers: h,
      body: JSON.stringify(body),
    }),
  );
}

/** Passes on the cookies Better Auth sets, with our own headers and body. */
function withCookies(from: Response | null) {
  const h = new Headers({ "Cache-Control": "private, no-store" });
  for (const cookie of from?.headers.getSetCookie() ?? []) h.append("Set-Cookie", cookie);
  return h;
}

/** Sends a code if the address is registered. */
export async function requestCode(req: Request, email: string) {
  const res = await callAuth(req, "/email-otp/send-verification-otp", { email, type: "sign-in" });
  if (res.status >= 500) throw new Error(`Better Auth ${res.status}: ${await res.text()}`);
  return { limited: res.status === 429 };
}

export type VerifyResult = {
  result: "ok" | "invalid" | "expired" | "limited";
  headers: Headers;
  /** Unix seconds when the unlock ends (result "ok") */
  unlockExpiresAt?: number;
};

/** Checks a code; on success the headers carry the session cookie. */
export async function verifyCode(
  req: Request,
  email: string,
  code: unknown,
): Promise<VerifyResult> {
  const otp = typeof code === "string" ? code.replace(/\D/g, "") : "";
  const res = await callAuth(req, "/sign-in/email-otp", { email, otp });
  const headers = withCookies(res);
  if (res.ok) {
    return {
      result: "ok",
      headers,
      unlockExpiresAt: Math.floor(Date.now() / 1000) + SESSION_TTL_S,
    };
  }
  if (res.status === 429) return { result: "limited", headers };
  if (res.status >= 500) throw new Error(`Better Auth ${res.status}: ${await res.text()}`);
  const error = await res.json().catch(() => null);
  const expired = error?.code === "TOO_MANY_ATTEMPTS" || error?.code === "OTP_EXPIRED";
  return { result: expired ? "expired" : "invalid", headers };
}

/** The unlocked address, or null. The address must still be on the allowlist. */
export async function getUnlockedEmail() {
  const h = await headers();
  if (!h.has("cookie")) return null;
  try {
    const session = await auth().api.getSession({ headers: h });
    const email = normalizeEmail(session?.user.email);
    return isAllowed(email) ? email : null;
  } catch (err) {
    // Redis down or not configured: stay locked, the public data still works
    console.error("[unlock] session", err);
    return null;
  }
}

/** Ends the session in Redis; the headers clear the cookie. */
export async function clearUnlock(req: Request) {
  const res = await callAuth(req, "/sign-out", {});
  if (!res.ok) throw new Error(`Better Auth ${res.status}: ${await res.text()}`);
  return withCookies(res);
}

/**
 * Requests of the Better Auth dashboard to /api/auth/dash/*. Better Auth checks
 * that they are signed for our BETTER_AUTH_API_KEY.
 */
export async function handleDashboard(req: Request) {
  const path = new URL(req.url).pathname.slice(AUTH_PATH.length);
  if (!process.env.BETTER_AUTH_API_KEY?.trim() || !DASHBOARD_ENDPOINTS.has(path)) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return auth().handler(req);
}
