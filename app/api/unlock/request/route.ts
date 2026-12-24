import { normalizeEmail, requestCode } from "@/lib/unlock";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

/**
 * POST { email }: sends a one-time code, but only to addresses in UNLOCK_EMAILS.
 * The answer is the same for every address, so the allowlist can't be probed.
 * Requests are written to the unlock history (see lib/unlock.ts, lib/unlockLog.ts).
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  try {
    const { limited } = await requestCode(req, normalizeEmail(body?.email));
    if (limited) {
      return Response.json(
        { error: "Too many requests. Try again in a minute." },
        { status: 429, headers: noStore },
      );
    }
  } catch (err) {
    // Redis or configuration problem, the same for every address
    console.error("[api/unlock/request]", err);
    return Response.json(
      { error: "Unlocking is not available right now." },
      { status: 503, headers: noStore },
    );
  }
  return Response.json(
    { ok: true, message: "If this address is registered, a code is on its way." },
    { headers: noStore },
  );
}
