import { clearUnlock, getUnlockedEmail } from "@/lib/unlock";
import { logUnlockEvent } from "@/lib/unlockLog";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };

/** GET: is this browser unlocked? */
export async function GET() {
  const email = await getUnlockedEmail();
  return Response.json({ unlocked: !!email, email }, { headers: noStore });
}

/** DELETE: lock again. */
export async function DELETE(req: Request) {
  const email = await getUnlockedEmail();
  try {
    const headers = await clearUnlock(req);
    if (email) logUnlockEvent(req, "locked", email);
    return Response.json({ unlocked: false }, { headers });
  } catch (err) {
    console.error("[api/unlock]", err);
    return Response.json({ error: "Could not lock" }, { status: 503, headers: noStore });
  }
}
