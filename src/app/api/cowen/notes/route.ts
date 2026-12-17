import { NextRequest, NextResponse } from "next/server";
import { getLabNotes } from "@/lib/cowen/lab";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const key = request.nextUrl.searchParams.get("k");
    if (!key || !/^[a-z0-9-]{1,80}$/.test(key)) {
      return NextResponse.json({ error: "Missing or invalid item key" }, { status: 400 });
    }
    return NextResponse.json(await getLabNotes(key), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load notes";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
