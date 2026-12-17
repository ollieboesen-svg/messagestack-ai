import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { AiError, chatJson, getAiConfig } from "@/lib/ai/server";
import { buildPrompt, parseImperatives, parsePositioning, sanitiseRequest } from "@/lib/ai/drafting";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 26;

/** Only signed-in MessageStack users may spend the model budget. */
async function isSignedIn(req: Request): Promise<boolean> {
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !anon) return false;

  const sb = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.auth.getUser(token);
  return !error && !!data?.user;
}

export async function POST(req: Request) {
  const cfg = getAiConfig();
  if (!cfg) {
    return NextResponse.json({ error: "AI drafting is not configured", code: "ai_disabled" }, { status: 503 });
  }

  if (!(await isSignedIn(req))) {
    return NextResponse.json({ error: "Sign in to use AI drafting", code: "unauthorised" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON", code: "bad_request" }, { status: 400 });
  }

  const request = sanitiseRequest(body);
  if ("error" in request) {
    return NextResponse.json({ error: request.error, code: "bad_request" }, { status: 400 });
  }

  const prompt = buildPrompt(request);

  try {
    const raw = await chatJson(cfg, prompt.system, prompt.user, request.task === "imperatives" ? 1400 : 1000);
    const items =
      request.task === "imperatives"
        ? parseImperatives(raw, prompt.citations)
        : parsePositioning(raw, prompt.citations);
    return NextResponse.json({ task: request.task, items, provider: cfg.label });
  } catch (err) {
    const message = err instanceof AiError ? err.message : "AI drafting failed";
    const status = err instanceof AiError ? err.status : 502;
    console.error("[ai/draft]", request.task, message);
    return NextResponse.json({ error: message, code: "ai_failed" }, { status });
  }
}
