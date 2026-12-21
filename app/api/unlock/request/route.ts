import { createChallenge, isAllowed, normalizeEmail } from "@/lib/unlock";
import { sendUnlockCode } from "@/lib/mailer";

export const dynamic = "force-dynamic";

/**
 * POST { email }: sends a one-time code, but only to addresses in UNLOCK_EMAILS.
 * The answer is the same for every address, so the allowlist can't be probed.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body?.email);

  if (isAllowed(email)) {
    try {
      const { code, ttlMinutes } = await createChallenge(email);
      await sendUnlockCode(email, code, ttlMinutes);
    } catch (err) {
      // Logged only: an error answer would reveal that the address is registered
      console.error("[api/unlock/request]", err);
    }
  }

  return Response.json(
    { ok: true, message: "If this address is registered, a code is on its way." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
