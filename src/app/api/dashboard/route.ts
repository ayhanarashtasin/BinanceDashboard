import { NextRequest, NextResponse } from "next/server";
import { getDashboardPayload } from "@/lib/providers";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const force = request.nextUrl.searchParams.get("refresh") === "1";
    const payload = await getDashboardPayload(force);
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to build BTC fundamental payload";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
