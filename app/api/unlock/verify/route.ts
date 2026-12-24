import { normalizeEmail, verifyCode } from "@/lib/unlock";
import { logUnlockEvent } from "@/lib/unlockLog";

export const dynamic = "force-dynamic";

const STATUS = { ok: 200, invalid: 401, expired: 410, limited: 429 } as const;

/** POST { email, code }: unlocks all data for 30 days if the code is right. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body?.email);
  try {
    const { result, headers, unlockExpiresAt } = await verifyCode(req, email, body?.code);
    if (result !== "limited") {
      logUnlockEvent(
        req,
        result === "ok" ? "unlocked" : result === "invalid" ? "code_invalid" : "code_expired",
        email || null,
        { unlockExpiresAt },
      );
    }
    return Response.json({ result }, { status: STATUS[result], headers });
  } catch (err) {
    console.error("[api/unlock/verify]", err);
    return Response.json(
      { error: "Unlocking is not available right now." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
