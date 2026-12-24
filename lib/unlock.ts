import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Stateless "unlock all data" flow for the dashboard.
 *
 * 1. requestCode(email): only addresses in UNLOCK_EMAILS get a one-time code by
 *    mail. The challenge (email, code hash, expiry, attempts) lives in a signed
 *    httpOnly cookie, so no database is needed.
 * 2. verifyCode(code): checks the code against the challenge cookie and, if it
 *    matches, sets a signed session cookie that unlocks the private data.
 *
 * Signed with UNLOCK_SECRET (HMAC-SHA256). Server only.
 */

export const CHALLENGE_COOKIE = "ava_unlock_challenge";
export const SESSION_COOKIE = "ava_unlock";

const CODE_DIGITS = 8;
const CODE_TTL_S = 10 * 60;
const SESSION_TTL_S = 30 * 24 * 60 * 60;
const MAX_ATTEMPTS = 5;

type Challenge = { e: string; h: string; exp: number; n: number };
type Session = { e: string; exp: number };

function secret() {
  const s = process.env.UNLOCK_SECRET?.trim();
  if (!s || s.length < 32) {
    throw new Error("UNLOCK_SECRET is not set (min. 32 characters)");
  }
  return s;
}

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const hmac = (data: string) =>
  createHmac("sha256", secret()).update(data).digest("base64url");

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function sign(payload: object) {
  const body = b64(JSON.stringify(payload));
  return `${body}.${hmac(body)}`;
}

function unsign<T extends { exp: number }>(token: string | undefined): T | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || !safeEqual(sig, hmac(body))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as T;
    return payload.exp > Date.now() / 1000 ? payload : null;
  } catch {
    return null;
  }
}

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

const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
};

/** Creates a code for an allowed address and stores the challenge cookie. */
export async function createChallenge(email: string) {
  const code = String(randomInt(0, 10 ** CODE_DIGITS)).padStart(CODE_DIGITS, "0");
  const challenge: Challenge = {
    e: email,
    h: hmac(`otp:${email}:${code}`),
    exp: Math.floor(Date.now() / 1000) + CODE_TTL_S,
    n: 0,
  };
  (await cookies()).set(CHALLENGE_COOKIE, sign(challenge), {
    ...cookieBase,
    maxAge: CODE_TTL_S,
  });
  return { code, ttlMinutes: CODE_TTL_S / 60, expiresAt: challenge.exp };
}

export type VerifyResult = {
  result: "ok" | "invalid" | "expired";
  /** Address of the challenge, if there was a valid one */
  email: string | null;
  /** Unix seconds when the unlock ends (result "ok") */
  unlockExpiresAt?: number;
};

/** Checks a code; on success replaces the challenge with a session cookie. */
export async function verifyChallenge(code: unknown): Promise<VerifyResult> {
  const jar = await cookies();
  const challenge = unsign<Challenge>(jar.get(CHALLENGE_COOKIE)?.value);
  if (!challenge || challenge.n >= MAX_ATTEMPTS) {
    jar.delete(CHALLENGE_COOKIE);
    return { result: "expired", email: challenge?.e ?? null };
  }

  const clean = typeof code === "string" ? code.replace(/\D/g, "") : "";
  if (clean.length === CODE_DIGITS && safeEqual(hmac(`otp:${challenge.e}:${clean}`), challenge.h)) {
    jar.delete(CHALLENGE_COOKIE);
    const session: Session = {
      e: challenge.e,
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_S,
    };
    jar.set(SESSION_COOKIE, sign(session), { ...cookieBase, maxAge: SESSION_TTL_S });
    return { result: "ok", email: challenge.e, unlockExpiresAt: session.exp };
  }

  const next = { ...challenge, n: challenge.n + 1 };
  if (next.n >= MAX_ATTEMPTS) {
    jar.delete(CHALLENGE_COOKIE);
    return { result: "expired", email: challenge.e };
  }
  jar.set(CHALLENGE_COOKIE, sign(next), {
    ...cookieBase,
    maxAge: Math.max(1, challenge.exp - Math.floor(Date.now() / 1000)),
  });
  return { result: "invalid", email: challenge.e };
}

/** The unlocked address, or null. The address must still be on the allowlist. */
export async function getUnlockedEmail() {
  try {
    const session = unsign<Session>((await cookies()).get(SESSION_COOKIE)?.value);
    return session && isAllowed(session.e) ? session.e : null;
  } catch {
    return null;
  }
}

export async function clearUnlock() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(CHALLENGE_COOKIE);
}
