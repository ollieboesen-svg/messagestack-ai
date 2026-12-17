// Browser-side helpers for AI drafting. Secrets never reach the client: these
// call our own API routes, which hold the model credentials server-side.

import { supabase } from "@/lib/supabase";
import type { AiImperative, AiPositioning, DraftPassage } from "./drafting";

export interface AiStatus {
  enabled: boolean;
  provider: string | null;
}

export interface DraftPayload {
  projectName: string;
  brief: string;
  themes: string[];
  passages: DraftPassage[];
}

export async function getAiStatus(): Promise<AiStatus> {
  try {
    const res = await fetch("/api/ai/status", { cache: "no-store" });
    if (!res.ok) return { enabled: false, provider: null };
    const json = await res.json();
    return { enabled: !!json.enabled, provider: json.provider ?? null };
  } catch {
    return { enabled: false, provider: null };
  }
}

async function post<T>(task: "imperatives" | "positioning", payload: DraftPayload): Promise<T[]> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("sign in to use AI drafting");

  const res = await fetch("/api/ai/draft", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ task, ...payload }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `AI drafting failed (${res.status})`);
  return Array.isArray(json.items) ? (json.items as T[]) : [];
}

export const draftImperatives = (payload: DraftPayload) => post<AiImperative>("imperatives", payload);
export const draftPositioning = (payload: DraftPayload) => post<AiPositioning>("positioning", payload);
