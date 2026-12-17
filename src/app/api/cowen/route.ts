import { NextRequest, NextResponse } from "next/server";
import { getLabGroup, getLabIndex, LAB_GROUPS } from "@/lib/cowen/lab";
import type { LabGroupId } from "@/lib/cowen/types";

export const dynamic = "force-dynamic";
// The first cold build backfills several free APIs; later builds read the disk cache.
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  try {
    const group = request.nextUrl.searchParams.get("group") ?? "index";
    const force = request.nextUrl.searchParams.get("refresh") === "1";
    if (group === "index") {
      return NextResponse.json(await getLabIndex(force), { headers: { "Cache-Control": "no-store" } });
    }
    if (!LAB_GROUPS.includes(group as LabGroupId)) {
      return NextResponse.json({ error: `Unknown group "${group}"` }, { status: 400 });
    }
    return NextResponse.json(await getLabGroup(group as LabGroupId, force), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to build the Cowen catalog";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
