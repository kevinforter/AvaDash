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
  await clearUnlock();
  if (email) logUnlockEvent(req, "locked", email);
  return Response.json({ unlocked: false }, { headers: noStore });
}
