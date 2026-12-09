import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "resumix",
    timestamp: new Date().toISOString(),
  });
}
