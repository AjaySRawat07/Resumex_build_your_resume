import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { sanitizeServerError } from "@/server/security/sanitize-error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        ok: true,
        service: "resumix",
        database: "connected",
        timestamp,
      },
      { status: 200 }
    );
  } catch (err) {
    sanitizeServerError(err, "Database health check failed.");
    return NextResponse.json(
      {
        ok: false,
        service: "resumix",
        database: "unreachable",
        timestamp,
      },
      { status: 503 }
    );
  }
}
