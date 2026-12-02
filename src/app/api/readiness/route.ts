import { NextRequest, NextResponse } from "next/server";
import { computeDailyReadiness } from "@/lib/readiness";
import { todayISO } from "@/lib/dates";
import { refreshDbFromBlobIfNewer } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date") ?? todayISO();
  try {
    await refreshDbFromBlobIfNewer();
    const readiness = computeDailyReadiness(date);
    return NextResponse.json({ readiness });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Error calculando readiness" }, { status: 500 });
  }
}
