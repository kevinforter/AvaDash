import { clearUnlock, getUnlockedEmail } from "@/lib/unlock";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };

/** GET: is this browser unlocked? */
export async function GET() {
  const email = await getUnlockedEmail();
  return Response.json({ unlocked: !!email, email }, { headers: noStore });
}

/** DELETE: lock again. */
export async function DELETE() {
  await clearUnlock();
  return Response.json({ unlocked: false }, { headers: noStore });
}
