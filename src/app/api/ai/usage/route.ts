import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { USER_DAILY_AI_LIMIT } from "@/server/ai/rateLimit";
import { getUserAiQuotaSnapshot } from "@/server/ai/telemetry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        {
          isGuest: true,
          limit: USER_DAILY_AI_LIMIT,
          used: 0,
          remaining: USER_DAILY_AI_LIMIT,
        },
        { status: 200 }
      );
    }

    const snapshot = await getUserAiQuotaSnapshot(userId);
    return NextResponse.json(
      {
        isGuest: false,
        ...snapshot,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        isGuest: true,
        limit: USER_DAILY_AI_LIMIT,
        used: 0,
        remaining: USER_DAILY_AI_LIMIT,
      },
      { status: 200 }
    );
  }
}
