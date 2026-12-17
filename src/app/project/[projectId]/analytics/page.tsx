"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  ArrowLeft,
  BarChart3,
  Target,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Save,
  Edit3,
  Plus,
  Trash2,
  Lightbulb,
  Users,
  MessageSquare,
  TrendingUp,
  Cloud,
  CloudOff,
  FileText,
  Quote,
  Tags,
  PenLine,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ProjectWorkspaceNav } from "@/components/project-workspace-nav";
import type { ProjectDocument } from "@/lib/research";
import {
  summariseCorpus,
  derivePositioning,
  type Theme,
  type EvidenceSentence,
  type CorpusSummary,
  type Citation,
} from "@/lib/insights-engine";
import { getAiStatus, draftImperatives, draftPositioning, type AiStatus, type DraftPayload } from "@/lib/ai/client";

interface Question {
  id: string;
  text: string;
  type: "text" | "multiple-choice" | "scale";
  options?: string[];
}

interface Survey {
  id: string;
  title: string;
  questions: Question[];
}

interface QuestionStat {
  questionId: string;
  text: string;
  type: string;
  answered: number;
  average?: number;
  distribution?: { label: string; count: number }[];
  textSamples?: string[];
}

interface Insight {
  id: string;
  category: string;
  finding: string;
  sentiment: "positive" | "negative" | "neutral";
  importance: "high" | "medium" | "low";
  origin?: string;
}

type DraftSource = "ai" | "rules";

interface Imperative {
  id: string;
  title: string;
  description: string;
  rationale: string;
  priority: "high" | "medium" | "low";
  origin?: string;
  /** Passages that support this imperative, resolved from the extracted material. */
  citations?: Citation[];
  generatedBy?: DraftSource;
  /** Set once the user rewrites the text, so it no longer claims to be a draft. */
  edited?: boolean;
}

interface PositioningElement {
  id: string;
  category: string;
  content: string;
  citations?: Citation[];
  hint?: string;
  generatedBy?: DraftSource;
  edited?: boolean;
}

const rid = () => Math.random().toString(36).slice(2, 10);

// Build aggregated stats + starter insights from real survey responses
function analyzeResponses(surveys: Survey[], responses: any[]) {
  const questions: Question[] = surveys.flatMap((s) => s.questions || []);
  const stats: QuestionStat[] = [];

  for (const q of questions) {
    const answers = responses
      .map((r) => r.answers?.[q.id])
      .filter((a) => a !== undefined && a !== null && a !== "");

    if (q.type === "scale") {
      const nums = answers.map((a) => Number(a)).filter((n) => !Number.isNaN(n));
      const average = nums.length ? nums.reduce((s, n) => s + n, 0) / nums.length : 0;
      const distribution = [1, 2, 3, 4, 5].map((v) => ({
        label: String(v),
        count: nums.filter((n) => n === v).length,
      }));
      stats.push({ questionId: q.id, text: q.text, type: q.type, answered: nums.length, average, distribution });
    } else if (q.type === "multiple-choice") {
      const opts = q.options || [];
      const distribution = opts.map((opt) => ({
        label: opt,
        count: answers.filter((a) => (Array.isArray(a) ? a.includes(opt) : a === opt)).length,
      }));
      stats.push({ questionId: q.id, text: q.text, type: q.type, answered: answers.length, distribution });
    } else {
      stats.push({
        questionId: q.id,
        text: q.text,
        type: q.type,
        answered: answers.length,
        textSamples: answers.slice(0, 5).map((a) => String(a)),
      });
    }
  }

  // Derive starter insights from the strongest signals
  const insights: Insight[] = [];
  for (const st of stats) {
    if (st.type === "scale" && st.average !== undefined && st.answered > 0) {
      const sentiment: Insight["sentiment"] = st.average >= 3.5 ? "positive" : st.average <= 2.5 ? "negative" : "neutral";
      insights.push({
        id: rid(),
        category: st.text.slice(0, 40),
        finding: `Average rating of ${st.average.toFixed(1)}/5 across ${st.answered} responses`,
        sentiment,
        importance: st.answered >= 5 ? "high" : "medium",
      });
    } else if (st.type === "multiple-choice" && st.distribution && st.answered > 0) {
      const top = [...st.distribution].sort((a, b) => b.count - a.count)[0];
      if (top && top.count > 0) {
        const pct = Math.round((top.count / st.answered) * 100);
        insights.push({
          id: rid(),
          category: st.text.slice(0, 40),
          finding: `${pct}% selected "${top.label}"`,
          sentiment: "neutral",
          importance: pct >= 60 ? "high" : "medium",
        });
      }
    }
  }

  return { stats, insights };
}

export default function ProjectAnalyticsPage() {
  const params = useParams();
  const projectId = params?.projectId as string;

  const [projectName, setProjectName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [responses, setResponses] = useState<any[]>([]);
  const [stats, setStats] = useState<QuestionStat[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [imperatives, setImperatives] = useState<Imperative[]>([]);
  const [positioning, setPositioning] = useState<PositioningElement[]>([]);

  // Source material coming from the Research stage
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [brief, setBrief] = useState("");
  const [themes, setThemes] = useState<Theme[]>([]);
  const [evidence, setEvidence] = useState<EvidenceSentence[]>([]);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  // Upload-first flow: arriving with ?run=1 drafts findings + strategy in one pass
  const autoRunChecked = useRef(false);
  const [autoRunning, setAutoRunning] = useState(false);
  const [firstDraft, setFirstDraft] = useState<{ themes: number; imperatives: number; ai: boolean } | null>(null);

  // AI drafting availability (server decides; no secrets reach the browser).
  // Mirrored in a ref so the auto-run, which fires right after loading, reads it.
  const [aiStatus, setAiStatus] = useState<AiStatus>({ enabled: false, provider: null });
  const aiStatusRef = useRef<AiStatus>({ enabled: false, provider: null });
  const [draftNotice, setDraftNotice] = useState<string | null>(null);

  const totalResponses = responses.length;
  const uniqueRespondents = new Set(
    responses.map((r) => r.respondent_email).filter(Boolean)
  ).size;

  const readableDocs = documents.filter(
    (d) => (d.text_status === "extracted" || d.text_status === "truncated") && d.text?.trim()
  );
  const docWords = readableDocs.reduce((n, d) => n + (d.word_count || 0), 0);
  const briefWords = brief.trim() ? brief.trim().split(/\s+/).length : 0;
  const hasSourceMaterial = readableDocs.length > 0 || briefWords > 0 || totalResponses > 0;

  // Free-text answers are the only survey data worth running language analysis on
  const openTextAnswers = responses.flatMap((r) => {
    const qs: Question[] = surveys.flatMap((s) => s.questions || []);
    return qs
      .filter((q) => q.type === "text")
      .map((q) => r.answers?.[q.id])
      .filter((a): a is string => typeof a === "string" && a.trim().length > 20)
      .map((a) => ({ text: a, label: `Survey response — ${r.respondent_name || "anonymous"}` }));
  });

  // Load everything on mount
  useEffect(() => {
    async function load() {
      try {
        const { getProject, getResearchData, getStrategyData } = await import("@/lib/projects");
        const { getProjectResponses } = await import("@/lib/survey-responses");

        // Fetched in parallel, but awaited before loading ends so ?run=1 knows the mode
        const aiReady = getAiStatus().then((s) => {
          aiStatusRef.current = s;
          setAiStatus(s);
        });

        const project = await getProject(projectId);
        if (project) setProjectName(project.name);

        const research = await getResearchData(projectId);
        const loadedSurveys: Survey[] = research?.survey_data?.surveys || [];
        setSurveys(loadedSurveys);
        setDocuments(research?.survey_data?.documents || []);
        setBrief(research?.survey_data?.brief || "");

        let loadedResponses: any[] = [];
        try {
          loadedResponses = await getProjectResponses(projectId);
        } catch {
          loadedResponses = [];
        }
        setResponses(loadedResponses);

        const strategy = await getStrategyData(projectId);
        if (strategy) {
          setInsights(strategy.analytics_summary?.insights || []);
          setStats(strategy.analytics_summary?.question_stats || []);
          setImperatives(strategy.imperatives || []);
          setPositioning(strategy.positioning_brief?.elements || []);
          setThemes(strategy.analytics_summary?.themes || []);
          setEvidence(strategy.analytics_summary?.evidence || []);
        }

        await aiReady;
      } catch (error) {
        console.error("Failed to load analytics:", error);
      } finally {
        setIsLoading(false);
      }
    }
    if (projectId) load();
  }, [projectId]);

  const persist = useCallback(
    async (next: {
      insights?: Insight[];
      stats?: QuestionStat[];
      imperatives?: Imperative[];
      positioning?: PositioningElement[];
      themes?: Theme[];
      evidence?: EvidenceSentence[];
    }) => {
      setSaveState("saving");
      try {
        const { saveStrategyData } = await import("@/lib/projects");
        await saveStrategyData(projectId, {
          imperatives: next.imperatives ?? imperatives,
          positioning_brief: { elements: next.positioning ?? positioning },
          analytics_summary: {
            generated_at: new Date().toISOString(),
            total_responses: totalResponses,
            unique_respondents: uniqueRespondents,
            survey_count: surveys.length,
            document_count: readableDocs.length,
            brief_words: briefWords,
            insights: next.insights ?? insights,
            question_stats: next.stats ?? stats,
            themes: next.themes ?? themes,
            evidence: next.evidence ?? evidence,
          },
        });
        setSaveState("saved");
        setTimeout(() => setSaveState("idle"), 2500);
      } catch (error) {
        console.error("Failed to save strategy:", error);
        setSaveState("error");
      }
    },
    [
      projectId,
      imperatives,
      positioning,
      insights,
      stats,
      themes,
      evidence,
      totalResponses,
      uniqueRespondents,
      surveys.length,
      readableDocs.length,
      briefWords,
    ]
  );

  // Build the corpus from every source the Research stage captured
  const buildSummary = useCallback((): CorpusSummary => {
    return summariseCorpus({
      documents: readableDocs.map((d) => ({ id: d.id, name: d.name, text: d.text || "" })),
      brief,
      responseTexts: openTextAnswers,
    });
  }, [readableDocs, brief, openTextAnswers]);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    await new Promise((r) => setTimeout(r, 700));

    // 1. Quantitative: scale + multiple-choice breakdowns from survey responses
    const { stats: newStats, insights: surveyInsights } = analyzeResponses(surveys, responses);

    // 2. Qualitative: language analysis of documents, brief and open-text answers
    const summary = buildSummary();

    const merged: Insight[] = [
      ...surveyInsights.map((i) => ({ ...i, origin: "survey" })),
      ...summary.insights,
      ...insights.filter((i) => i.category.startsWith("Custom:")),
    ];

    setStats(newStats);
    setInsights(merged);
    setThemes(summary.themes);
    setEvidence(summary.evidence);
    setIsAnalyzing(false);

    await persist({
      stats: newStats,
      insights: merged,
      themes: summary.themes,
      evidence: summary.evidence,
    });
  };

  // Imperatives derived from the language of the documents + brief, topped up
  // with strong quantitative survey signals when the written corpus is thin.
  const deriveImperatives = (summary: CorpusSummary, basis: Insight[]): Imperative[] => {
    const byId = new Map(summary.evidence.map((e) => [e.id, e]));
    const newImperatives: Imperative[] = summary.imperatives.map((imp) => ({
      id: imp.id,
      title: imp.title,
      description: imp.description,
      rationale: imp.rationale,
      priority: imp.priority,
      origin: imp.origin,
      generatedBy: "rules",
      citations: imp.evidence
        .map((eid) => byId.get(eid))
        .filter((e): e is EvidenceSentence => !!e)
        .map((e) => ({ id: e.id, text: e.text, source: e.source })),
    }));

    // Top up with quantitative survey signals if the corpus was thin
    if (newImperatives.length < 3) {
      const quant = basis.filter((i) => i.origin === "survey" && i.importance === "high");
      for (const i of quant.slice(0, 3 - newImperatives.length)) {
        newImperatives.push({
          id: rid(),
          title: `Address "${i.category}"`,
          description: `Build messaging that responds directly to: ${i.finding}`,
          rationale: `Derived from ${totalResponses} survey response${totalResponses !== 1 ? "s" : ""}. ${
            i.sentiment === "negative"
              ? "This is a pain point to neutralise."
              : i.sentiment === "positive"
              ? "This is a strength to amplify."
              : "This is a signal worth positioning around."
          }`,
          priority: "high",
          origin: "Survey",
        });
      }
    }

    if (newImperatives.length === 0) {
      newImperatives.push({
        id: rid(),
        title: "Define your core strategic imperative",
        description: "Add the single most important message this project must land.",
        rationale:
          "Upload your existing material or write a short brief in Step 1, then run the analysis to produce evidence-based imperatives automatically.",
        priority: "high",
        origin: "Manual",
      });
    }

    return newImperatives;
  };

  // Positioning brief pre-filled from the brief's labelled lines and evidence
  const rulesPositioning = (summary: CorpusSummary): PositioningElement[] =>
    derivePositioning(summary, brief).map((p) => ({
      id: rid(),
      category: p.category,
      content: p.content,
      citations: p.citations,
      hint: p.hint,
      generatedBy: "rules",
    }));

  /**
   * Draft imperatives + positioning. The rules-based draft is always built
   * first; when AI is configured it replaces each part independently, so a
   * failure in one call never leaves the user with nothing.
   */
  const draftStrategy = async (
    summary: CorpusSummary,
    basis: Insight[]
  ): Promise<{ imperatives: Imperative[]; positioning: PositioningElement[]; ai: boolean }> => {
    const ruleImperatives = deriveImperatives(summary, basis);
    const rulePositioning = rulesPositioning(summary);
    const ai = aiStatusRef.current;

    if (!ai.enabled || (summary.evidence.length === 0 && !brief.trim())) {
      setDraftNotice(null);
      return { imperatives: ruleImperatives, positioning: rulePositioning, ai: false };
    }

    const payload: DraftPayload = {
      projectName,
      brief,
      themes: summary.themes.map((t) => t.label),
      passages: summary.evidence.map((e) => ({ id: e.id, text: e.text, source: e.source })),
    };

    const [impResult, posResult] = await Promise.allSettled([draftImperatives(payload), draftPositioning(payload)]);
    const problems: string[] = [];

    let nextImperatives = ruleImperatives;
    if (impResult.status === "fulfilled" && impResult.value.length > 0) {
      nextImperatives = impResult.value.map((it) => ({
        id: rid(),
        title: it.title,
        description: it.description,
        priority: it.priority,
        origin: "AI draft",
        generatedBy: "ai",
        citations: it.citations,
        rationale: it.citations.map((c) => `“${c.text}” — ${c.source}`).join("\n\n"),
      }));
    } else {
      problems.push(
        impResult.status === "rejected"
          ? (impResult.reason as Error)?.message || "imperatives failed"
          : "no imperative could be tied to your material"
      );
    }

    let nextPositioning = rulePositioning;
    if (posResult.status === "fulfilled") {
      nextPositioning = rulePositioning.map((rp) => {
        const drafted = posResult.value.find((p) => p.category === rp.category);
        return drafted?.content
          ? { ...rp, content: drafted.content, citations: drafted.citations, hint: undefined, generatedBy: "ai" as const }
          : rp;
      });
    } else {
      problems.push((posResult.reason as Error)?.message || "positioning failed");
    }

    setDraftNotice(
      problems.length
        ? `AI drafting didn't fully complete (${problems[0]}). The rules-based draft is shown where needed.`
        : null
    );
    const usedAi = nextImperatives.some((i) => i.generatedBy === "ai") || nextPositioning.some((p) => p.generatedBy === "ai");
    return { imperatives: nextImperatives, positioning: nextPositioning, ai: usedAi };
  };

  const handleGenerateStrategy = async () => {
    setIsGenerating(true);
    const started = Date.now();

    const drafted = await draftStrategy(buildSummary(), insights);
    // Keep a brief pause for the rules path so the change is perceptible
    const elapsed = Date.now() - started;
    if (elapsed < 700) await new Promise((r) => setTimeout(r, 700 - elapsed));

    setImperatives(drafted.imperatives);
    setPositioning(drafted.positioning);
    setIsGenerating(false);
    await persist({ imperatives: drafted.imperatives, positioning: drafted.positioning });
  };

  // One pass: findings + imperatives + positioning shell, saved together so no
  // partial state is ever persisted.
  const runFullAnalysis = async () => {
    setAutoRunning(true);
    setIsAnalyzing(true);
    setIsGenerating(true);
    const started = Date.now();

    const { stats: newStats, insights: surveyInsights } = analyzeResponses(surveys, responses);
    const summary = buildSummary();
    const merged: Insight[] = [
      ...surveyInsights.map((i) => ({ ...i, origin: "survey" })),
      ...summary.insights,
    ];
    const drafted = await draftStrategy(summary, merged);
    const newImperatives = drafted.imperatives;
    const newPositioning = drafted.positioning;

    const elapsed = Date.now() - started;
    if (elapsed < 1400) await new Promise((r) => setTimeout(r, 1400 - elapsed));

    setStats(newStats);
    setInsights(merged);
    setThemes(summary.themes);
    setEvidence(summary.evidence);
    setImperatives(newImperatives);
    setPositioning(newPositioning);
    setIsAnalyzing(false);
    setIsGenerating(false);
    setAutoRunning(false);
    setFirstDraft({ themes: summary.themes.length, imperatives: newImperatives.length, ai: drafted.ai });

    await persist({
      stats: newStats,
      insights: merged,
      themes: summary.themes,
      evidence: summary.evidence,
      imperatives: newImperatives,
      positioning: newPositioning,
    });
  };

  // Once data is loaded, honour ?run=1 exactly once — and never overwrite an
  // analysis the user already has (they can re-run it manually).
  // biome-ignore lint/correctness/useExhaustiveDependencies: must run once, right after loading
  useEffect(() => {
    if (isLoading || autoRunChecked.current) return;
    autoRunChecked.current = true;
    const wantsRun = new URLSearchParams(window.location.search).get("run") === "1";
    if (!wantsRun) return;
    window.history.replaceState(null, "", window.location.pathname);
    const alreadyAnalysed = imperatives.length > 0 || themes.length > 0;
    if (hasSourceMaterial && !alreadyAnalysed) runFullAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading]);

  // --- Insight editing ---
  const addInsight = () => {
    const next = [
      ...insights,
      { id: rid(), category: "Custom: New insight", finding: "Describe the finding...", sentiment: "neutral" as const, importance: "medium" as const },
    ];
    setInsights(next);
    persist({ insights: next });
  };
  const deleteInsight = (id: string) => {
    const next = insights.filter((i) => i.id !== id);
    setInsights(next);
    persist({ insights: next });
  };

  // --- Imperative / positioning editing ---
  const startEdit = (id: string, val: string) => {
    setEditingId(id);
    setEditValue(val);
  };
  const saveEdit = (id: string, type: "imperative" | "positioning") => {
    if (type === "imperative") {
      const next = imperatives.map((imp) =>
        imp.id === id ? { ...imp, description: editValue, edited: editValue !== imp.description || imp.edited } : imp
      );
      setImperatives(next);
      persist({ imperatives: next });
    } else {
      const next = positioning.map((p) =>
        p.id === id ? { ...p, content: editValue, edited: editValue !== p.content || p.edited } : p
      );
      setPositioning(next);
      persist({ positioning: next });
    }
    setEditingId(null);
    setEditValue("");
  };

  const getSentimentColor = (s: string) =>
    s === "positive" ? "bg-green-50 border-green-200 text-green-700" : s === "negative" ? "bg-red-50 border-red-200 text-red-700" : "bg-yellow-50 border-yellow-200 text-yellow-700";
  const getPriorityColor = (p: string) =>
    p === "high" ? "bg-red-100 text-red-700" : p === "medium" ? "bg-yellow-100 text-yellow-700" : "bg-gray-100 text-gray-700";

  const strategyGenerated = imperatives.length > 0 || positioning.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50">
      {/* Header */}
      <header className="border-b bg-white/95 backdrop-blur sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <div className="flex items-center cursor-pointer group">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg"
                    style={{ background: "linear-gradient(135deg, #1DD1A1 0%, #1BC4B2 100%)" }}
                  >
                    <Sparkles className="h-5 w-5 text-white group-hover:rotate-12 transition-transform duration-300" />
                  </div>
                </div>
              </Link>
              <div>
                <h1 className="text-xl font-bold text-slate-900">{isLoading ? "Loading..." : projectName}</h1>
                <p className="text-sm text-slate-600">Step 2 · Findings & strategy</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <SaveStatus state={saveState} />
              <Link href={`/project/${projectId}`}>
                <Button variant="outline" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Project
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <ProjectWorkspaceNav projectId={projectId} active="analytics" />

          {isLoading ? (
            <Card className="p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4" />
              <p className="text-slate-600">Loading analytics...</p>
            </Card>
          ) : (
            <>
              {/* Auto-run progress (arriving from "Analyse my material") */}
              {autoRunning && (
                <Card className="mb-8 p-8 border-teal-200 bg-white">
                  <div className="flex flex-col md:flex-row md:items-center gap-6">
                    <div className="relative h-14 w-14 flex-shrink-0">
                      <div className="absolute inset-0 rounded-full border-4 border-teal-100" />
                      <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-teal-500 animate-spin" />
                      <Sparkles className="absolute inset-0 m-auto h-5 w-5 text-teal-600" />
                    </div>
                    <div className="flex-1">
                      <h2 className="text-2xl font-bold text-slate-900 mb-2">Reading your material…</h2>
                      <ul className="space-y-1.5 text-sm text-slate-600">
                        <li className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-teal-600" />
                          {readableDocs.length} document{readableDocs.length !== 1 ? "s" : ""}
                          {docWords ? ` · ${docWords.toLocaleString()} words` : ""}
                          {briefWords ? ` + your brief` : ""}
                        </li>
                        <li className="flex items-center gap-2">
                          <RefreshCw className="h-4 w-4 text-slate-400 animate-spin" />
                          Finding recurring themes and key passages
                        </li>
                        <li className="flex items-center gap-2 text-slate-400">
                          <Target className="h-4 w-4" />
                          Drafting strategic imperatives
                        </li>
                      </ul>
                    </div>
                  </div>
                </Card>
              )}

              {/* First-draft banner */}
              {firstDraft && !autoRunning && (
                <Card className="mb-8 p-6 md:p-7 border-teal-300 bg-gradient-to-r from-teal-50 via-white to-blue-50">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="flex items-start gap-4">
                      <div className="w-11 h-11 rounded-full bg-teal-600 flex items-center justify-center flex-shrink-0">
                        <CheckCircle className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-slate-900 mb-1">Your first draft is ready</h2>
                        <p className="text-slate-600 text-sm leading-relaxed max-w-2xl">
                          We read {readableDocs.length} document{readableDocs.length !== 1 ? "s" : ""}
                          {briefWords ? " and your brief" : ""}, found {firstDraft.themes} recurring theme
                          {firstDraft.themes !== 1 ? "s" : ""}, {firstDraft.ai ? "drafted with AI" : "drafted"}{" "}
                          {firstDraft.imperatives} strategic imperative{firstDraft.imperatives !== 1 ? "s" : ""} and
                          pre-filled your positioning brief. Every point links to the passage it came from. Review,
                          edit and approve below.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 md:flex-shrink-0">
                      <Button
                        variant="outline"
                        onClick={() =>
                          document.getElementById("imperatives")?.scrollIntoView({ behavior: "smooth", block: "start" })
                        }
                      >
                        Review imperatives
                      </Button>
                      <Link href={`/project/${projectId}/message-grid`}>
                        <Button className="text-white" style={{ background: "linear-gradient(90deg, #17A2B8 0%, #1E6EEB 100%)" }}>
                          Build framework
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              )}

              {/* Generate Analytics */}
              <Card className="mb-8 p-8 bg-gradient-to-r from-teal-50 to-blue-50 border-teal-200">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-12 h-12 bg-teal-600 rounded-lg flex items-center justify-center">
                        <BarChart3 className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-slate-900">Analyse your material</h2>
                        <p className="text-slate-600">Read every source and pull out the signal</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <StatLine ok={readableDocs.length > 0}>
                        {readableDocs.length} readable document{readableDocs.length !== 1 ? "s" : ""}
                        {docWords > 0 ? ` · ${docWords.toLocaleString()} words` : ""}
                      </StatLine>
                      <StatLine ok={briefWords > 0}>
                        Brief &amp; context {briefWords > 0 ? `· ${briefWords} words` : "not written yet"}
                      </StatLine>
                      <StatLine ok={totalResponses > 0}>
                        {totalResponses} survey response{totalResponses !== 1 ? "s" : ""}
                        {openTextAnswers.length > 0 ? ` · ${openTextAnswers.length} open-text` : ""}
                      </StatLine>
                    </div>
                  </div>
                  <Button
                    size="lg"
                    onClick={handleAnalyze}
                    disabled={isAnalyzing || !hasSourceMaterial}
                    style={{ background: "linear-gradient(90deg, #17A2B8 0%, #1E6EEB 100%)" }}
                    className="text-white px-8"
                  >
                    {isAnalyzing ? (
                      <><RefreshCw className="h-5 w-5 mr-2 animate-spin" />Analyzing...</>
                    ) : (
                      <><Sparkles className="h-5 w-5 mr-2" />{themes.length || insights.length ? "Re-run analysis" : "Run analysis"}</>
                    )}
                  </Button>
                </div>
              </Card>

              {/* Source material */}
              {(readableDocs.length > 0 || briefWords > 0) && (
                <Card className="p-6 mb-8">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-9 h-9 bg-teal-100 rounded-lg flex items-center justify-center">
                      <FileText className="h-4 w-4 text-teal-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">Source material</h3>
                      <p className="text-xs text-slate-500">
                        From Step 1 · Your material, included in the analysis
                      </p>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {readableDocs.map((doc) => (
                      <div key={doc.id} className="flex items-start gap-3 bg-slate-50 rounded-lg px-3 py-2.5">
                        <FileText className="h-4 w-4 text-slate-400 mt-0.5 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{doc.name}</p>
                          <p className="text-xs text-slate-500">
                            {(doc.word_count || 0).toLocaleString()} words
                            {doc.pages ? ` · ${doc.pages} page${doc.pages !== 1 ? "s" : ""}` : ""}
                          </p>
                        </div>
                      </div>
                    ))}
                    {briefWords > 0 && (
                      <div className="flex items-start gap-3 bg-slate-50 rounded-lg px-3 py-2.5">
                        <PenLine className="h-4 w-4 text-slate-400 mt-0.5 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900">Brief &amp; context</p>
                          <p className="text-xs text-slate-500">{briefWords} words</p>
                        </div>
                      </div>
                    )}
                  </div>
                  {documents.length > readableDocs.length && (
                    <p className="text-xs text-slate-500 mt-3">
                      {documents.length - readableDocs.length} uploaded file
                      {documents.length - readableDocs.length !== 1 ? "s" : ""} couldn't be read automatically
                      (scans and images need manual notes).
                    </p>
                  )}
                </Card>
              )}

              {/* No data state */}
              {!hasSourceMaterial && stats.length === 0 && (
                <Card className="p-8 mb-8 text-center border-dashed">
                  <AlertCircle className="h-10 w-10 text-amber-500 mx-auto mb-3" />
                  <h3 className="text-lg font-bold text-slate-900 mb-2">No material yet</h3>
                  <p className="text-slate-600 mb-4 max-w-lg mx-auto">
                    The analysis reads the documents you upload and the context you write in Step 1.
                    Add one document or a short brief, then come back here.
                  </p>
                  <Link href={`/project/${projectId}/research`}>
                    <Button variant="outline"><FileText className="h-4 w-4 mr-2" />Add your material</Button>
                  </Link>
                </Card>
              )}

              {/* Themes */}
              {themes.length > 0 && (
                <div className="mb-12">
                  <div className="flex items-center gap-2 mb-4">
                    <Tags className="h-5 w-5 text-teal-600" />
                    <h2 className="text-2xl font-bold text-slate-900">Recurring Themes</h2>
                  </div>
                  <Card className="p-6">
                    <div className="flex flex-wrap gap-2">
                      {themes.map((theme) => {
                        const max = Math.max(...themes.map((t) => t.weight));
                        const intensity = theme.weight / max;
                        return (
                          <span
                            key={theme.term}
                            title={`${theme.count} mentions across: ${theme.sources.join(", ")}`}
                            className="rounded-full px-3 py-1.5 text-sm font-medium border transition-transform hover:-translate-y-0.5"
                            style={{
                              borderColor: `rgba(29, 209, 161, ${0.25 + intensity * 0.55})`,
                              background: `rgba(29, 209, 161, ${0.05 + intensity * 0.16})`,
                              color: "#0f766e",
                            }}
                          >
                            {theme.label}
                            <span className="ml-1.5 text-xs text-teal-700/60">{theme.count}</span>
                          </span>
                        );
                      })}
                    </div>
                    <p className="text-xs text-slate-500 mt-4">
                      Weighted by how often each phrase appears and how many separate sources mention it.
                    </p>
                  </Card>
                </div>
              )}

              {/* Evidence */}
              {evidence.length > 0 && (
                <div className="mb-12">
                  <div className="flex items-center gap-2 mb-4">
                    <Quote className="h-5 w-5 text-blue-600" />
                    <h2 className="text-2xl font-bold text-slate-900">Key Passages</h2>
                  </div>
                  <div className="space-y-3">
                    {evidence.slice(0, 8).map((e) => (
                      <Card key={e.id} className="p-4">
                        <div className="flex items-start gap-3">
                          <div
                            className="w-1 self-stretch rounded-full flex-shrink-0"
                            style={{
                              background:
                                e.sentiment === "negative"
                                  ? "#ef4444"
                                  : e.sentiment === "positive"
                                  ? "#10b981"
                                  : "#94a3b8",
                            }}
                          />
                          <div className="min-w-0">
                            <p className="text-sm text-slate-800 leading-relaxed">"{e.text}"</p>
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              <Badge variant="outline" className="text-xs text-slate-500">
                                {e.source}
                              </Badge>
                              {e.cue && (
                                <Badge className="bg-blue-50 text-blue-700 text-xs capitalize">{e.cue}</Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Overview cards */}
              {(stats.length > 0 || insights.length > 0) && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mb-8">
                  <MetricCard icon={<FileText className="h-5 w-5 text-slate-600" />} value={readableDocs.length} label="Documents Read" iconBg="bg-slate-100" />
                  <MetricCard icon={<MessageSquare className="h-5 w-5 text-blue-600" />} value={totalResponses} label="Responses" iconBg="bg-blue-100" />
                  <MetricCard icon={<Lightbulb className="h-5 w-5 text-teal-600" />} value={insights.length} label="Key Insights" iconBg="bg-teal-100" />
                  <MetricCard icon={<TrendingUp className="h-5 w-5 text-purple-600" />} value={insights.filter((i) => i.importance === "high").length} label="High-Priority Signals" iconBg="bg-purple-100" />
                </div>
              )}

              {/* Question stats */}
              {stats.length > 0 && (
                <div className="mb-12">
                  <h2 className="text-2xl font-bold text-slate-900 mb-4">Question Breakdown</h2>
                  <div className="space-y-4">
                    {stats.map((st) => (
                      <Card key={st.questionId} className="p-6">
                        <div className="flex items-center justify-between mb-3">
                          <p className="font-semibold text-slate-900">{st.text}</p>
                          <Badge variant="outline" className="text-xs">{st.answered} answered</Badge>
                        </div>
                        {st.type === "scale" && st.distribution && (
                          <div>
                            <p className="text-sm text-slate-600 mb-2">Average: <span className="font-bold text-teal-600">{st.average?.toFixed(1)}/5</span></p>
                            <div className="space-y-1">
                              {st.distribution.map((d) => (
                                <div key={d.label} className="flex items-center gap-2 text-xs">
                                  <span className="w-4 text-slate-500">{d.label}</span>
                                  <div className="flex-1 bg-slate-100 rounded-full h-2">
                                    <div className="h-2 rounded-full bg-teal-500" style={{ width: `${st.answered ? (d.count / st.answered) * 100 : 0}%` }} />
                                  </div>
                                  <span className="w-6 text-right text-slate-500">{d.count}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {st.type === "multiple-choice" && st.distribution && (
                          <div className="space-y-1">
                            {st.distribution.map((d) => (
                              <div key={d.label} className="flex items-center gap-2 text-xs">
                                <span className="w-32 truncate text-slate-600">{d.label}</span>
                                <div className="flex-1 bg-slate-100 rounded-full h-2">
                                  <div className="h-2 rounded-full bg-blue-500" style={{ width: `${st.answered ? (d.count / st.answered) * 100 : 0}%` }} />
                                </div>
                                <span className="w-6 text-right text-slate-500">{d.count}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {st.type === "text" && st.textSamples && (
                          <div className="space-y-2">
                            {st.textSamples.length === 0 && <p className="text-sm text-slate-400 italic">No text answers yet</p>}
                            {st.textSamples.map((t, i) => (
                              <p key={i} className="text-sm text-slate-600 bg-slate-50 rounded p-2">"{t}"</p>
                            ))}
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Insights */}
              {insights.length > 0 && (
                <div className="mb-12">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold text-slate-900">Key Insights</h2>
                    <Button variant="outline" size="sm" onClick={addInsight}>
                      <Plus className="h-4 w-4 mr-2" />Add Insight
                    </Button>
                  </div>
                  <div className="space-y-4">
                    {insights.map((insight) => (
                      <Card key={insight.id} className="p-5">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="text-xs">{insight.category}</Badge>
                              {insight.importance === "high" && <Badge className="bg-red-100 text-red-700 text-xs">High Priority</Badge>}
                              <Badge className={`text-xs ${getSentimentColor(insight.sentiment)}`}>{insight.sentiment}</Badge>
                            </div>
                            <p className="text-slate-900">{insight.finding}</p>
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => deleteInsight(insight.id)}>
                            <Trash2 className="h-4 w-4 text-slate-400" />
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Generate Strategy */}
              <Card className="mb-8 p-8 bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center">
                        <Target className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-slate-900">Build Strategy</h2>
                        <p className="text-slate-600">Turn insights into strategic imperatives</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <StatLine ok={insights.length > 0}>
                        Based on {insights.length} insight{insights.length !== 1 ? "s" : ""}
                      </StatLine>
                      <StatLine ok={themes.length > 0}>
                        {themes.length} recurring theme{themes.length !== 1 ? "s" : ""} and {evidence.length} key
                        passage{evidence.length !== 1 ? "s" : ""}
                      </StatLine>
                      <div className="flex items-center gap-2 text-sm text-slate-700">
                        <Sparkles className={`h-4 w-4 ${aiStatus.enabled ? "text-teal-600" : "text-slate-400"}`} />
                        <span>
                          {aiStatus.enabled
                            ? `AI drafting on (${aiStatus.provider}) · every point cites your material`
                            : "Rules-based drafting · AI drafting not connected"}
                        </span>
                      </div>
                    </div>
                    {draftNotice && (
                      <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                        <AlertCircle className="h-3.5 w-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                        <span>{draftNotice}</span>
                      </div>
                    )}
                  </div>
                  <Button
                    size="lg"
                    onClick={handleGenerateStrategy}
                    disabled={isGenerating}
                    style={{ background: "linear-gradient(90deg, #9333EA 0%, #1E6EEB 100%)" }}
                    className="text-white px-8"
                  >
                    {isGenerating ? (
                      <><RefreshCw className="h-5 w-5 mr-2 animate-spin" />{aiStatus.enabled ? "Drafting..." : "Generating..."}</>
                    ) : (
                      <><Sparkles className="h-5 w-5 mr-2" />{strategyGenerated ? "Regenerate Strategy" : "Generate Strategy"}</>
                    )}
                  </Button>
                </div>
              </Card>

              {/* Imperatives */}
              {imperatives.length > 0 && (
                <div id="imperatives" className="mb-12 scroll-mt-28">
                  <h2 className="text-2xl font-bold text-slate-900 mb-4">Strategic Imperatives</h2>
                  <div className="space-y-4">
                    {imperatives.map((imp, idx) => (
                      <Card key={imp.id} className="p-6">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="text-xs">Imperative {idx + 1}</Badge>
                              <Badge className={`text-xs ${getPriorityColor(imp.priority)}`}>{imp.priority} priority</Badge>
                              <SourceBadge generatedBy={imp.generatedBy} edited={imp.edited} fallback={imp.origin} />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 mb-2">{imp.title}</h3>
                            {editingId === imp.id ? (
                              <div className="space-y-2">
                                <textarea value={editValue} onChange={(e) => setEditValue(e.target.value)} rows={2}
                                  className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 text-sm" autoFocus />
                                <div className="flex gap-2">
                                  <Button size="sm" onClick={() => saveEdit(imp.id, "imperative")}>Save</Button>
                                  <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                                </div>
                              </div>
                            ) : (
                              <p className="text-slate-700 mb-3">{imp.description}</p>
                            )}
                            <div className="bg-slate-50 rounded-lg p-3 mt-3">
                              <p className="text-xs font-semibold text-slate-700 mb-2">
                                Evidence from your source material
                              </p>
                              {imp.citations?.length ? (
                                <CitationList citations={imp.citations} />
                              ) : (
                                <div className="space-y-2">
                                  {imp.rationale.split("\n\n").map((line, i) => (
                                    <p key={i} className="text-sm text-slate-600 leading-relaxed">
                                      {line}
                                    </p>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                          {editingId !== imp.id && (
                            <Button variant="ghost" size="sm" onClick={() => startEdit(imp.id, imp.description)}>
                              <Edit3 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Positioning */}
              {positioning.length > 0 && (
                <div className="mb-12">
                  <div className="mb-4">
                    <h2 className="text-2xl font-bold text-slate-900">Positioning Brief</h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Pre-filled from your material. Edit anything to make it yours.
                    </p>
                  </div>
                  <div className="grid md:grid-cols-2 gap-6">
                    {positioning.map((el) => (
                      <Card key={el.id} className="p-6">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                              <Lightbulb className="h-4 w-4 text-blue-600" />
                            </div>
                            <h3 className="font-bold text-slate-900">{el.category}</h3>
                          </div>
                          <div className="flex items-center gap-1">
                            {el.content && <SourceBadge generatedBy={el.generatedBy} edited={el.edited} />}
                            {editingId !== el.id && (
                              <Button variant="ghost" size="sm" onClick={() => startEdit(el.id, el.content)}>
                                <Edit3 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                        {editingId === el.id ? (
                          <div className="space-y-2">
                            <textarea value={editValue} onChange={(e) => setEditValue(e.target.value)} rows={3}
                              className="w-full px-3 py-2 border border-teal-300 rounded-lg focus:ring-2 focus:ring-teal-500 text-sm" autoFocus />
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => saveEdit(el.id, "positioning")}>Save</Button>
                              <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {el.content ? (
                              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{el.content}</p>
                            ) : (
                              <p className="text-sm text-slate-400 italic">{el.hint || "Click edit to fill this in..."}</p>
                            )}
                            {el.content && el.citations && el.citations.length > 0 && (
                              <details className="group mt-3 rounded-lg bg-slate-50 px-3 py-2">
                                <summary className="cursor-pointer list-none text-xs font-medium text-slate-500 hover:text-slate-700">
                                  Based on {el.citations.length} passage{el.citations.length !== 1 ? "s" : ""} ·{" "}
                                  {Array.from(new Set(el.citations.map((c) => c.source))).join(", ")}
                                </summary>
                                <div className="mt-2">
                                  <CitationList citations={el.citations} />
                                </div>
                              </details>
                            )}
                          </>
                        )}
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Next step */}
              {strategyGenerated && (
                <Card className="p-6 bg-gradient-to-r from-teal-50 to-blue-50 border-teal-200">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-slate-900 mb-1">Strategy saved</h3>
                      <p className="text-sm text-slate-600">Build your message framework next.</p>
                    </div>
                    <Link href={`/project/${projectId}/message-grid`}>
                      <Button style={{ background: "linear-gradient(90deg, #17A2B8 0%, #1E6EEB 100%)" }} className="text-white">
                        Build Message Framework
                        <BarChart3 className="h-4 w-4 ml-2" />
                      </Button>
                    </Link>
                  </div>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SaveStatus({ state }: { state: "idle" | "saving" | "saved" | "error" }) {
  if (state === "idle") return null;
  const map = {
    saving: { icon: <RefreshCw className="h-4 w-4 animate-spin" />, text: "Saving...", cls: "text-slate-500" },
    saved: { icon: <Cloud className="h-4 w-4" />, text: "Saved", cls: "text-teal-600" },
    error: { icon: <CloudOff className="h-4 w-4" />, text: "Save failed", cls: "text-red-600" },
  } as const;
  const s = map[state];
  return <span className={`flex items-center gap-1.5 text-sm font-medium ${s.cls}`}>{s.icon}{s.text}</span>;
}

/** Where a strategy line came from: AI draft, rules-based extraction, or the user. */
function SourceBadge({
  generatedBy,
  edited,
  fallback,
}: {
  generatedBy?: DraftSource;
  edited?: boolean;
  fallback?: string;
}) {
  if (edited) return <Badge className="bg-slate-100 text-slate-700 text-xs">Edited</Badge>;
  if (generatedBy === "ai") {
    return (
      <Badge className="bg-teal-50 text-teal-700 text-xs">
        <Sparkles className="h-3 w-3 mr-1" />
        AI draft
      </Badge>
    );
  }
  if (fallback) return <Badge className="bg-teal-50 text-teal-700 text-xs">{fallback}</Badge>;
  if (generatedBy === "rules") return <Badge className="bg-slate-50 text-slate-600 text-xs">From your material</Badge>;
  return null;
}

/** Quoted passages with their source document, resolved from extracted text. */
function CitationList({ citations }: { citations: Citation[] }) {
  return (
    <ul className="space-y-2.5">
      {citations.map((c, i) => (
        <li key={`${c.id}-${i}`} className="flex gap-2.5">
          <span className="w-0.5 self-stretch rounded-full bg-teal-300 flex-shrink-0" aria-hidden />
          <div className="min-w-0">
            <p className="text-sm text-slate-700 leading-relaxed">
              “{c.text.length > 260 ? `${c.text.slice(0, 260).replace(/\s+\S*$/, "")}…` : c.text}”
            </p>
            <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <FileText className="h-3 w-3" />
              {c.source}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function StatLine({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-sm text-slate-700">
      {ok ? <CheckCircle className="h-4 w-4 text-teal-600" /> : <AlertCircle className="h-4 w-4 text-amber-500" />}
      <span>{children}</span>
    </div>
  );
}

function MetricCard({ icon, value, label, iconBg }: { icon: React.ReactNode; value: number; label: string; iconBg: string }) {
  return (
    <Card className="p-6">
      <div className={`w-10 h-10 ${iconBg} rounded-lg flex items-center justify-center mb-3`}>{icon}</div>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-sm text-slate-600">{label}</p>
    </Card>
  );
}
