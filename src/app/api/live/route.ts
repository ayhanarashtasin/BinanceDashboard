import { NextRequest, NextResponse } from "next/server";
import { getLivePrice, normalizeInterval } from "@/lib/providers";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const interval = normalizeInterval(request.nextUrl.searchParams.get("interval"));
    const rawLimit = Number(request.nextUrl.searchParams.get("limit") ?? 240);
    const limit = Number.isFinite(rawLimit) ? rawLimit : 240;
    const force = request.nextUrl.searchParams.get("refresh") === "1";

    const payload = await getLivePrice(interval, limit, force);
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load live BTC price";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
