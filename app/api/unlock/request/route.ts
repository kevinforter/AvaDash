import { createChallenge, isAllowed, normalizeEmail } from "@/lib/unlock";
import { sendUnlockCode } from "@/lib/mailer";
import { logUnlockEvent } from "@/lib/unlockLog";

export const dynamic = "force-dynamic";

/**
 * POST { email }: sends a one-time code, but only to addresses in UNLOCK_EMAILS.
 * The answer is the same for every address, so the allowlist can't be probed.
 * Every request is written to the unlock history (lib/unlockLog.ts).
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body?.email);

  if (isAllowed(email)) {
    let expiresAt: number | undefined;
    try {
      const challenge = await createChallenge(email);
      expiresAt = challenge.expiresAt;
      await sendUnlockCode(email, challenge.code, challenge.ttlMinutes);
      logUnlockEvent(req, "code_requested", email, { codeExpiresAt: expiresAt });
    } catch (err) {
      // Logged only: an error answer would reveal that the address is registered
      console.error("[api/unlock/request]", err);
      logUnlockEvent(req, "code_send_failed", email, { codeExpiresAt: expiresAt });
    }
  } else if (email) {
    logUnlockEvent(req, "not_registered", email);
  }

  return Response.json(
    { ok: true, message: "If this address is registered, a code is on its way." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
