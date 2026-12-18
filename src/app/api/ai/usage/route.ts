import { auth } from "@clerk/nextjs/server";
import { getUserAiQuotaSnapshot } from "@/server/ai/telemetry";

export const dynamic = "force-dynamic";

export async function GET() {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Sign in required." }, { status: 401 });
  return Response.json({ isGuest: false, ...await getUserAiQuotaSnapshot(userId) });
}
