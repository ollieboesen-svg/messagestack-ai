import { NextResponse } from "next/server";
import { getAiConfig } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Tells the UI whether AI drafting is available. Never returns secrets. */
export async function GET() {
  const cfg = getAiConfig();
  return NextResponse.json(
    { enabled: !!cfg, provider: cfg?.label ?? null },
    { headers: { "Cache-Control": "no-store" } }
  );
}
