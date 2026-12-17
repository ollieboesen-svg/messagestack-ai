// ============================================================================
// AI drafting — prompt construction and strict response validation.
//
// Pure functions shared by the API route and tests. Nothing here talks to a
// model or reads secrets.
//
// Grounding guarantee: the model only ever returns short reference ids
// ("p3", "b2"). Quotes shown to the user are resolved from OUR extracted
// passages, never from model output, so a citation can't be fabricated. Ids
// that weren't supplied are dropped, and an imperative with no valid citation
// is rejected outright.
// ============================================================================

import { POSITIONING_CATEGORIES, type Citation, type PositioningCategory } from "@/lib/insights-engine";

export type DraftTask = "imperatives" | "positioning";

export interface DraftPassage {
  id: string;
  text: string;
  source: string;
}

export interface DraftRequestBody {
  task: DraftTask;
  projectName: string;
  brief: string;
  themes: string[];
  passages: DraftPassage[];
}

export interface AiImperative {
  title: string;
  description: string;
  priority: "high" | "medium" | "low";
  citations: Citation[];
}

export interface AiPositioning {
  category: PositioningCategory;
  content: string;
  citations: Citation[];
}

export const LIMITS = {
  passages: 40,
  passageChars: 500,
  briefChars: 8000,
  briefLines: 40,
  themes: 15,
  imperatives: 5,
} as const;

const clip = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max).replace(/\s+\S*$/, "")}…`);
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

// ---------------------------------------------------------------------------
// Request sanitising
// ---------------------------------------------------------------------------
export function sanitiseRequest(raw: unknown): DraftRequestBody | { error: string } {
  if (!raw || typeof raw !== "object") return { error: "Invalid request body" };
  const r = raw as Record<string, unknown>;
  const task = r.task;
  if (task !== "imperatives" && task !== "positioning") return { error: "Unknown task" };

  const passages: DraftPassage[] = (Array.isArray(r.passages) ? r.passages : [])
    .map((p) => {
      const o = (p || {}) as Record<string, unknown>;
      return { id: str(o.id), text: clip(str(o.text), LIMITS.passageChars), source: clip(str(o.source), 120) };
    })
    .filter((p) => p.id && p.text)
    .slice(0, LIMITS.passages);

  const brief = clip(str(r.brief), LIMITS.briefChars);
  if (!passages.length && !brief) return { error: "No material to draft from" };

  const themes = (Array.isArray(r.themes) ? r.themes : [])
    .map((t) => clip(str(t), 60))
    .filter(Boolean)
    .slice(0, LIMITS.themes);

  return { task, projectName: clip(str(r.projectName), 120), brief, themes, passages };
}

// ---------------------------------------------------------------------------
// Prompt construction
// ---------------------------------------------------------------------------
function briefLines(brief: string): string[] {
  return brief
    .split(/\n+/)
    .flatMap((line) => (line.length > 300 ? line.split(/(?<=[.!?])\s+/) : [line]))
    .map((l) => l.trim().replace(/^[-•*]\s*/, ""))
    .filter((l) => l.split(/\s+/).length >= 3)
    .slice(0, LIMITS.briefLines);
}

const HOUSE_RULES = `Rules:
- Use only facts present in the passages and brief lines provided. Never invent numbers, customers, competitors, quotes or claims.
- Cite supporting material by id only (for example "p4" or "b2"). Never cite an id that is not listed.
- Write in plain, confident British English. Avoid hype words such as revolutionary, cutting-edge, seamless, game-changing, unlock, leverage, best-in-class.
- Respond with a single JSON object and nothing else.`;

export interface BuiltPrompt {
  system: string;
  user: string;
  /** Short id ("p1", "b1") -> the real passage it stands for. */
  citations: Map<string, Citation>;
}

export function buildPrompt(req: DraftRequestBody): BuiltPrompt {
  const citations = new Map<string, Citation>();

  const passageBlock = req.passages
    .map((p, i) => {
      const key = `p${i + 1}`;
      citations.set(key, { id: p.id, text: p.text, source: p.source });
      return `[${key}] (Source: ${p.source}) ${p.text}`;
    })
    .join("\n");

  const briefBlock = briefLines(req.brief)
    .map((line, i) => {
      const key = `b${i + 1}`;
      citations.set(key, { id: `brief:${i + 1}`, text: clip(line, 300), source: "Brief & context" });
      return `[${key}] ${clip(line, 300)}`;
    })
    .join("\n");

  const context = [
    `Project: ${req.projectName || "Untitled project"}`,
    req.themes.length ? `Recurring themes in the material: ${req.themes.join(", ")}` : "",
    briefBlock ? `Brief lines written by the client:\n${briefBlock}` : "",
    passageBlock ? `Passages from the client's documents:\n${passageBlock}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  if (req.task === "imperatives") {
    return {
      citations,
      system: `You are a senior positioning strategist drafting strategic messaging imperatives for a client. Ground every statement strictly in the client's own material.
${HOUSE_RULES}
- Each imperative cites 1 to 3 ids that directly support it.
- Titles: 4 to 9 words, start with a verb, specific to this client rather than a generic template.
- Descriptions: 2 to 3 sentences on what the messaging must do and why, referring to what the evidence shows.`,
      user: `${context}

Write 3 to 5 strategic messaging imperatives, most important first.
Return JSON in exactly this shape:
{"imperatives":[{"title":"","description":"","priority":"high|medium|low","citations":["p1"]}]}`,
    };
  }

  return {
    citations,
    system: `You are a senior positioning strategist drafting an internal positioning brief for a client. Ground every statement strictly in the client's own material.
${HOUSE_RULES}
- Each field is 1 to 2 sentences written as an internal positioning statement, not advertising copy.
- Each filled field cites 1 to 3 ids that directly support it.
- If the material does not support a field, return an empty content string and an empty citations list. Do not guess.`,
    user: `${context}

Fill these five fields:
- Target Market: who the offer is for, as specifically as the material allows.
- Problem Statement: the problem or tension that audience faces.
- Unique Value: the outcome the client delivers.
- Key Differentiator: what sets the client apart from alternatives.
- Proof Points: concrete evidence such as numbers, results or named customers, only if present in the material.

Return JSON in exactly this shape, with the five categories in this order:
{"positioning":[{"category":"Target Market","content":"","citations":[]}]}`,
  };
}

// ---------------------------------------------------------------------------
// Response validation
// ---------------------------------------------------------------------------
/** Accept a parsed object or a raw string (tolerating ```json fences). */
export function coerceJson(raw: unknown): Record<string, unknown> | null {
  if (raw && typeof raw === "object") return raw as Record<string, unknown>;
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    const v = JSON.parse(cleaned);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function resolveCitations(raw: unknown, map: Map<string, Citation>, max = 3): Citation[] {
  const ids = Array.isArray(raw) ? raw : [];
  const out: Citation[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    const key = str(id).toLowerCase().replace(/[\[\]\s]/g, "");
    const hit = map.get(key);
    if (hit && !seen.has(key)) {
      seen.add(key);
      out.push(hit);
    }
    if (out.length >= max) break;
  }
  return out;
}

export function parseImperatives(raw: unknown, map: Map<string, Citation>): AiImperative[] {
  const obj = coerceJson(raw);
  const list = Array.isArray(obj?.imperatives) ? (obj?.imperatives as unknown[]) : [];
  const out: AiImperative[] = [];
  for (const item of list) {
    const o = (item || {}) as Record<string, unknown>;
    const title = clip(str(o.title), 120);
    const description = clip(str(o.description), 700);
    const citations = resolveCitations(o.citations, map);
    // No title, no description, or no verifiable source -> not trustworthy
    if (!title || !description || citations.length === 0) continue;
    const p = str(o.priority).toLowerCase();
    const priority: AiImperative["priority"] = p === "high" || p === "low" ? p : "medium";
    out.push({ title, description, priority, citations });
    if (out.length >= LIMITS.imperatives) break;
  }
  return out;
}

export function parsePositioning(raw: unknown, map: Map<string, Citation>): AiPositioning[] {
  const obj = coerceJson(raw);
  const list = Array.isArray(obj?.positioning) ? (obj?.positioning as unknown[]) : [];
  return POSITIONING_CATEGORIES.map((category) => {
    const match = list.find(
      (item) => str((item as Record<string, unknown>)?.category).toLowerCase() === category.toLowerCase()
    ) as Record<string, unknown> | undefined;
    const content = clip(str(match?.content), 500);
    const citations = resolveCitations(match?.citations, map);
    // Uncited content is discarded so the rules-based draft (or a blank) shows instead
    return citations.length && content ? { category, content, citations } : { category, content: "", citations: [] };
  });
}
