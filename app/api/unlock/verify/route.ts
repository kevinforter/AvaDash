import { verifyChallenge } from "@/lib/unlock";

export const dynamic = "force-dynamic";

/** POST { code }: unlocks all data for 30 days if the code is right. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  try {
    const result = await verifyChallenge(body?.code);
    const status = result === "ok" ? 200 : result === "invalid" ? 401 : 410;
    return Response.json({ result }, { status, headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[api/unlock/verify]", err);
    return Response.json({ error: "Unlock failed" }, { status: 500 });
  }
}
