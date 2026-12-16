"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  ArrowLeft,
  Plus,
  Users,
  Target,
  MessageSquare,
  Trash2,
  Save,
  X,
  Link2,
  BarChart3,
  Check,
  Eye,
  AlertCircle,
  Upload,
  PenLine,
  Cloud,
  CloudOff,
  Download,
  File as FileIcon,
  ClipboardList,
  CheckCircle,
  FileSearch,
  RefreshCw,
  ChevronDown,
  FileStack,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ProjectWorkspaceNav } from "@/components/project-workspace-nav";
import { ReadinessPanel } from "@/components/readiness-panel";
import {
  getResearchBundle,
  saveResearchBundle,
  uploadProjectDocument,
  deleteProjectDocument,
  downloadProjectDocument,
  getDocumentUrl,
  isStorageReady,
  getCompleteness,
  MIN_BRIEF_WORDS,
  type ProjectDocument,
  type ResearchBundle,
} from "@/lib/research";
import { extractTextFromFile, extractTextFromBlob, canExtract, fileKindLabel } from "@/lib/document-text";
import { themesForDocument } from "@/lib/insights-engine";

interface Question {
  id: string;
  text: string;
  type: "text" | "multiple-choice" | "scale";
  options?: string[];
}

interface Survey {
  id: string;
  title: string;
  description: string;
  audience: string;
  questions: Question[];
  status: "draft" | "active" | "completed";
}

type SaveState = "idle" | "saving" | "saved" | "error";

// Quick prompts that seed the brief with the context analysis benefits from most
const BRIEF_PROMPTS = ["Goal", "Audience", "Competitors", "Proof points", "Tone of voice", "Non-negotiables"];

const formatBytes = (bytes: number) => {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
};

// Responses Viewer Component
function ResponsesViewer({ surveyId, survey }: { surveyId: string; survey: Survey }) {
  const [responses, setResponses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    async function loadResponses() {
      try {
        const { getSurveyResponses } = await import("@/lib/survey-responses");
        const data = await getSurveyResponses(surveyId);
        setResponses(data);
      } catch (err) {
        console.error("Failed to load responses:", err);
      } finally {
        setLoading(false);
      }
    }

    loadResponses();
  }, [surveyId]);

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const { exportResponsesToCSV } = await import("@/lib/survey-responses");
      const csvContent = exportResponsesToCSV(responses, survey.title);

      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${survey.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_responses.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to export:", err);
      alert("Failed to export responses");
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="mt-4 p-6 bg-slate-50 rounded-lg">
        <p className="text-sm text-slate-600">Loading responses...</p>
      </div>
    );
  }

  return (
    <div className="mt-4 border-t pt-4">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-slate-900">Responses ({responses.length})</h4>
        {responses.length > 0 && (
          <Button variant="outline" size="sm" onClick={handleExportCSV} disabled={exporting}>
            {exporting ? "Exporting..." : "Export CSV"}
          </Button>
        )}
      </div>

      {responses.length === 0 ? (
        <div className="p-6 bg-slate-50 rounded-lg text-center">
          <p className="text-sm text-slate-600">No responses yet</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {responses.map((response, idx) => (
            <div key={response.id} className="p-4 bg-slate-50 rounded-lg">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-medium text-slate-900">
                    {response.respondent_name || `Anonymous Respondent #${idx + 1}`}
                  </p>
                  <p className="text-xs text-slate-500">
                    {response.respondent_role && `${response.respondent_role} • `}
                    {response.respondent_company && `${response.respondent_company} • `}
                    {new Date(response.submitted_at).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {survey.questions.map((question, qIdx) => {
                  const answer = response.answers[question.id];
                  if (!answer) return null;

                  return (
                    <div key={question.id} className="text-sm">
                      <p className="font-medium text-slate-700">
                        Q{qIdx + 1}: {question.text}
                      </p>
                      <p className="text-slate-600 mt-1">
                        {Array.isArray(answer) ? answer.join(", ") : answer}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ResearchPage() {
  const params = useParams();
  const projectId = params?.projectId as string;

  const [projectName, setProjectName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  // Surveys are an optional, collapsed path in the upload-first flow
  const [showSurveys, setShowSurveys] = useState(false);
  const [hasAnalysis, setHasAnalysis] = useState(false);

  // Surveys
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [showCreateSurvey, setShowCreateSurvey] = useState(false);
  const [newSurveyTitle, setNewSurveyTitle] = useState("");
  const [newSurveyDescription, setNewSurveyDescription] = useState("");
  const [newSurveyAudience, setNewSurveyAudience] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [editingSurvey, setEditingSurvey] = useState<Survey | null>(null);
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newQuestionType, setNewQuestionType] = useState<"text" | "multiple-choice" | "scale">("text");
  const [newQuestionOptions, setNewQuestionOptions] = useState<string[]>(["", ""]);

  // Documents
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [uploading, setUploading] = useState(false);
  const [storageReady, setStorageReady] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadStage, setUploadStage] = useState("");
  const [reExtractingId, setReExtractingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Brief
  const [brief, setBrief] = useState("");
  const [briefSaveState, setBriefSaveState] = useState<SaveState>("idle");
  const briefTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const briefRef = useRef<HTMLTextAreaElement>(null);

  // Response tracking
  const [responseCounts, setResponseCounts] = useState<Record<string, number>>({});
  const [copiedSurveyId, setCopiedSurveyId] = useState<string | null>(null);
  const [showResponses, setShowResponses] = useState<string | null>(null);
  const [tableExists, setTableExists] = useState(true);
  const [totalResponses, setTotalResponses] = useState(0);

  // Load project + research bundle
  useEffect(() => {
    async function loadData() {
      try {
        const { getProject, getStrategyData } = await import("@/lib/projects");
        const project = await getProject(projectId);
        if (project) setProjectName(project.name);

        const bundle = await getResearchBundle(projectId);
        setSurveys(bundle.surveys);
        setDocuments(bundle.documents);
        setBrief(bundle.brief);

        // Open the optional survey section only if it's already in use or was asked for
        const wantsSurveys = new URLSearchParams(window.location.search).get("surveys") === "1";
        if (bundle.surveys.length > 0 || wantsSurveys) setShowSurveys(true);
        if (wantsSurveys) {
          setTimeout(() => document.getElementById("surveys")?.scrollIntoView({ behavior: "smooth" }), 300);
        }

        // Knowing whether an analysis exists decides the readiness CTA
        getStrategyData(projectId)
          .then((s) =>
            setHasAnalysis(!!(s?.imperatives?.length || s?.analytics_summary?.themes?.length))
          )
          .catch(() => setHasAnalysis(false));

        // Storage availability (documents upload)
        isStorageReady().then(setStorageReady);

        // Load response counts for each survey
        if (bundle.surveys.length > 0) {
          const { getSurveyResponseCount } = await import("@/lib/survey-responses");
          const counts: Record<string, number> = {};
          for (const survey of bundle.surveys) {
            try {
              counts[survey.id] = await getSurveyResponseCount(survey.id);
            } catch (err: any) {
              counts[survey.id] = 0;
              if (err?.message?.includes("relation") || err?.code === "42P01") {
                setTableExists(false);
              }
            }
          }
          setResponseCounts(counts);
          setTotalResponses(Object.values(counts).reduce((a, b) => a + b, 0));
        }
      } catch (error) {
        console.error("Failed to load data:", error);
      } finally {
        setIsLoading(false);
      }
    }

    if (projectId) loadData();
  }, [projectId]);

  // Always-current snapshot of the bundle so delayed saves (the brief
  // autosave timer) never write back a stale document or survey list.
  const latest = useRef<ResearchBundle>({ surveys: [], documents: [], brief: "" });
  latest.current = { surveys, documents, brief };

  // Persist the whole bundle; pass the changed field so it's never stale
  const persist = useCallback(
    async (override: Partial<ResearchBundle>) => {
      const next: ResearchBundle = {
        surveys: override.surveys ?? latest.current.surveys,
        documents: override.documents ?? latest.current.documents,
        brief: override.brief ?? latest.current.brief,
      };
      latest.current = next;
      await saveResearchBundle(projectId, next);
    },
    [projectId]
  );

  // Track the brief save that's currently in flight so navigation can wait on it
  const briefSaveInFlight = useRef<Promise<void> | null>(null);
  const saveBrief = async (value: string) => {
    setBriefSaveState("saving");
    const job = persist({ brief: value });
    briefSaveInFlight.current = job;
    try {
      await job;
      setBriefSaveState("saved");
      setTimeout(() => setBriefSaveState("idle"), 2500);
    } catch {
      setBriefSaveState("error");
    } finally {
      if (briefSaveInFlight.current === job) briefSaveInFlight.current = null;
    }
  };

  // ---------- Brief ----------
  const handleBriefChange = (value: string) => {
    setBrief(value);
    setBriefSaveState("idle");
    if (briefTimer.current) clearTimeout(briefTimer.current);
    // Documents carry their extracted text in the same row, so keep the
    // autosave interval generous rather than writing on every keystroke.
    briefTimer.current = setTimeout(() => {
      briefTimer.current = null;
      saveBrief(value);
    }, 1800);
  };

  const handleBriefBlur = async () => {
    if (briefTimer.current) clearTimeout(briefTimer.current);
    briefTimer.current = null;
    await saveBrief(brief);
  };

  // Make sure the latest brief is saved before leaving, so the analysis on the
  // next page always sees it: flush a pending debounce, or wait on a save
  // that's already in flight (e.g. the one triggered by the textarea blur).
  const flushPendingBrief = async () => {
    if (briefTimer.current) {
      clearTimeout(briefTimer.current);
      briefTimer.current = null;
      await saveBrief(latest.current.brief);
      return;
    }
    if (briefSaveInFlight.current) await briefSaveInFlight.current;
  };

  // Append a labelled line to the brief and put the cursor at the end of it
  const insertBriefPrompt = (label: string) => {
    const prefix = brief.trim() ? `${brief.replace(/\s+$/, "")}\n` : "";
    const next = `${prefix}${label}: `;
    handleBriefChange(next);
    requestAnimationFrame(() => {
      const el = briefRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(next.length, next.length);
    });
  };

  const goToSection = (id: "documents" | "brief" | "surveys") => {
    if (id === "surveys") setShowSurveys(true);
    requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
    );
  };

  // ---------- Documents ----------
  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError("");
    setUploading(true);

    const uploaded: ProjectDocument[] = [];
    try {
      const list = Array.from(files);
      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        if (file.size > 50 * 1024 * 1024) {
          setUploadError(`"${file.name}" is larger than 50 MB and was skipped.`);
          continue;
        }

        setUploadStage(`Uploading ${file.name}${list.length > 1 ? ` (${i + 1}/${list.length})` : ""}...`);
        const doc = await uploadProjectDocument(projectId, file);

        // Read the text out of the file in the browser so Analytics can use it
        if (canExtract(file.name)) {
          setUploadStage(`Reading text from ${file.name}...`);
          const result = await extractTextFromFile(file);
          doc.text = result.text;
          doc.text_status = result.status;
          doc.word_count = result.wordCount;
          doc.pages = result.pages;
          doc.extract_error = result.error;
          doc.themes = themesForDocument(result.text);
        } else {
          doc.text_status = "unsupported";
          doc.extract_error = `${fileKindLabel(file.name)} files are stored but can't be read automatically.`;
        }

        uploaded.push(doc);
      }

      if (uploaded.length > 0) {
        const next = [...documents, ...uploaded];
        setDocuments(next);
        await persist({ documents: next });
      }
    } catch (err: any) {
      console.error("Upload failed:", err);
      const msg: string = err?.message || "";
      if (msg.toLowerCase().includes("bucket") || msg.toLowerCase().includes("not found")) {
        setStorageReady(false);
        setUploadError("Document storage isn't set up yet. Run supabase-storage-setup.sql in Supabase.");
      } else {
        setUploadError(msg || "Upload failed. Please try again.");
      }
    } finally {
      setUploading(false);
      setUploadStage("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Pull the file back out of storage and re-read it (useful after a failure,
  // or for documents uploaded before extraction existed).
  const handleReextract = async (doc: ProjectDocument) => {
    setReExtractingId(doc.id);
    setUploadError("");
    try {
      const blob = await downloadProjectDocument(doc.path);
      const result = await extractTextFromBlob(blob, doc.name);
      const next = documents.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              text: result.text,
              text_status: result.status,
              word_count: result.wordCount,
              pages: result.pages,
              extract_error: result.error,
              themes: themesForDocument(result.text),
            }
          : d
      );
      setDocuments(next);
      await persist({ documents: next });
    } catch (err: any) {
      console.error("Re-extract failed:", err);
      setUploadError(err?.message || "Couldn't re-read that document.");
    } finally {
      setReExtractingId(null);
    }
  };

  const handleDeleteDocument = async (doc: ProjectDocument) => {
    if (!confirm(`Remove "${doc.name}"?`)) return;
    try {
      await deleteProjectDocument(doc.path).catch(() => {});
      const next = documents.filter((d) => d.id !== doc.id);
      setDocuments(next);
      await persist({ documents: next });
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Failed to remove document.");
    }
  };

  const handleViewDocument = async (doc: ProjectDocument) => {
    try {
      const url = await getDocumentUrl(doc.path);
      window.open(url, "_blank");
    } catch (err) {
      console.error("Failed to open document:", err);
      alert("Couldn't open this document. Storage may not be configured.");
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    handleFiles(e.dataTransfer.files);
  };

  // ---------- Surveys ----------
  const handleCreateSurvey = async () => {
    if (!newSurveyTitle.trim()) {
      alert("Please enter a survey title");
      return;
    }
    setIsSaving(true);
    try {
      const newSurvey: Survey = {
        id: Date.now().toString(),
        title: newSurveyTitle,
        description: newSurveyDescription,
        audience: newSurveyAudience,
        questions: [],
        status: "draft",
      };
      const updatedSurveys = [...surveys, newSurvey];
      setSurveys(updatedSurveys);
      await persist({ surveys: updatedSurveys });

      setShowCreateSurvey(false);
      setNewSurveyTitle("");
      setNewSurveyDescription("");
      setNewSurveyAudience("");
    } catch (error) {
      console.error("Failed to create survey:", error);
      alert("Failed to create survey. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSurvey = async (surveyId: string) => {
    if (!confirm("Are you sure you want to delete this survey?")) return;
    try {
      const updatedSurveys = surveys.filter((s) => s.id !== surveyId);
      setSurveys(updatedSurveys);
      await persist({ surveys: updatedSurveys });
    } catch (error) {
      console.error("Failed to delete survey:", error);
      alert("Failed to delete survey.");
    }
  };

  const handleAddQuestion = async () => {
    if (!editingSurvey || !newQuestionText.trim()) {
      alert("Please enter a question");
      return;
    }
    setIsSaving(true);
    try {
      const newQuestion: Question = {
        id: Date.now().toString(),
        text: newQuestionText,
        type: newQuestionType,
        options: newQuestionType === "multiple-choice" ? newQuestionOptions.filter((o) => o.trim()) : undefined,
      };
      const updatedSurvey = { ...editingSurvey, questions: [...editingSurvey.questions, newQuestion] };
      const updatedSurveys = surveys.map((s) => (s.id === editingSurvey.id ? updatedSurvey : s));
      setSurveys(updatedSurveys);
      setEditingSurvey(updatedSurvey);
      await persist({ surveys: updatedSurveys });

      setShowAddQuestion(false);
      setNewQuestionText("");
      setNewQuestionType("text");
      setNewQuestionOptions(["", ""]);
    } catch (error) {
      console.error("Failed to add question:", error);
      alert("Failed to add question.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!editingSurvey) return;
    setIsSaving(true);
    try {
      const updatedSurvey = {
        ...editingSurvey,
        questions: editingSurvey.questions.filter((q) => q.id !== questionId),
      };
      const updatedSurveys = surveys.map((s) => (s.id === editingSurvey.id ? updatedSurvey : s));
      setSurveys(updatedSurveys);
      setEditingSurvey(updatedSurvey);
      await persist({ surveys: updatedSurveys });
    } catch (error) {
      console.error("Failed to delete question:", error);
      alert("Failed to delete question.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopySurveyLink = async (surveyId: string) => {
    const surveyUrl = `${window.location.origin}/survey/${projectId}_${surveyId}`;
    try {
      await navigator.clipboard.writeText(surveyUrl);
      setCopiedSurveyId(surveyId);
      setTimeout(() => setCopiedSurveyId(null), 2000);
    } catch (err) {
      prompt("Copy this survey link:", surveyUrl);
    }
  };

  const handleViewResponses = (surveyId: string) => {
    setShowResponses(showResponses === surveyId ? null : surveyId);
  };

  const handlePreviewSurvey = (surveyId: string) => {
    const surveyUrl = `${window.location.origin}/survey/${projectId}_${surveyId}`;
    const newWindow = window.open(surveyUrl, "_blank");
    if (!newWindow) alert(`Please allow popups or visit: ${surveyUrl}`);
  };

  const audiences = [
    "Customers (current)",
    "Prospects (potential)",
    "Internal team",
    "Partners",
    "Executives",
    "Sales team",
    "Product team",
    "Other",
  ];

  const briefWordCount = brief.trim() ? brief.trim().split(/\s+/).length : 0;
  const completeness = getCompleteness({ surveys, documents, brief }, totalResponses);
  const totalDocWords = documents.reduce((n, d) => n + (d.word_count || 0), 0);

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
                <p className="text-sm text-slate-600">Step 1 · Your material</p>
              </div>
            </div>
            <Link href={`/project/${projectId}`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Project
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <ProjectWorkspaceNav projectId={projectId} active="research" />

          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700 mb-2">
              Step 1 of 4 · Your material
            </p>
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight mb-3">
              Start with what you already have
            </h2>
            <p className="text-slate-600 text-lg leading-relaxed">
              Drop in the decks, briefs, brand guidelines and research you&apos;ve already got. We read them and take
              you straight to findings, strategy and copy. No survey needed.
            </p>
          </div>

          {isLoading ? (
            <Card className="p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4" />
              <p className="text-slate-600">Loading your material...</p>
            </Card>
          ) : (
            <>
              <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
                {/* Main column */}
                <div className="space-y-6 min-w-0">
                  {!storageReady && (
                    <Card className="p-4 bg-amber-50 border-amber-200">
                      <div className="flex items-start space-x-3">
                        <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
                        <div>
                          <h3 className="font-semibold text-amber-900 mb-1">Document storage not set up</h3>
                          <p className="text-sm text-amber-800">
                            Run <code className="bg-amber-100 px-1 rounded">supabase-storage-setup.sql</code> in your
                            Supabase SQL Editor to enable secure file uploads.
                          </p>
                        </div>
                      </div>
                    </Card>
                  )}

                  {/* ---------- Upload (primary path) ---------- */}
                  <section id="documents" className="scroll-mt-28">
                    <Card className="overflow-hidden">
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        className="hidden"
                        accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.md,.csv,.rtf,.pages,.key,.png,.jpg,.jpeg"
                        onChange={(e) => handleFiles(e.target.files)}
                      />
                      <div className="p-3">
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragActive(true);
                          }}
                          onDragLeave={() => setDragActive(false)}
                          onDrop={onDrop}
                          onClick={() => !uploading && fileInputRef.current?.click()}
                          className={`rounded-xl border-2 border-dashed text-center transition-all cursor-pointer ${
                            documents.length ? "px-6 py-8" : "px-6 py-12 md:py-16"
                          } ${
                            dragActive
                              ? "border-teal-500 bg-teal-50 scale-[1.01]"
                              : "border-slate-300 bg-gradient-to-b from-slate-50 to-white hover:border-teal-400 hover:bg-teal-50/40"
                          }`}
                        >
                          <div className="relative mx-auto mb-5 h-14 w-14">
                            <div className="absolute inset-0 rotate-6 rounded-xl bg-teal-100" />
                            <div className="absolute inset-0 -rotate-6 rounded-xl bg-blue-100/80" />
                            <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-white shadow-sm border border-slate-200">
                              {uploading ? (
                                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-teal-600" />
                              ) : (
                                <FileStack className="h-6 w-6 text-teal-600" />
                              )}
                            </div>
                          </div>
                          <h3 className="text-xl font-bold text-slate-900 mb-1.5">
                            {uploading
                              ? uploadStage || "Uploading..."
                              : documents.length
                                ? "Add more material"
                                : "Drop your existing material here"}
                          </h3>
                          <p className="text-sm text-slate-600 max-w-md mx-auto mb-5">
                            Pitch decks, positioning docs, brand guidelines, customer research, win/loss notes,
                            analyst reports. Whatever you already have.
                          </p>
                          <Button
                            type="button"
                            className="text-white pointer-events-none shadow-sm"
                            style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}
                            disabled={uploading}
                          >
                            <Upload className="h-4 w-4 mr-2" />
                            {uploading ? "Working..." : "Choose files"}
                          </Button>
                          <p className="text-xs text-slate-400 mt-4">
                            PDF, Word, PowerPoint, Excel and text up to 50 MB · images and scans are stored but not
                            read
                          </p>
                        </div>
                      </div>

                      {uploadError && (
                        <div className="mx-3 mb-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center text-sm text-red-700">
                          <AlertCircle className="h-4 w-4 mr-2 flex-shrink-0" />
                          {uploadError}
                        </div>
                      )}

                      {documents.length > 0 && (
                        <div className="border-t border-slate-100 px-5 py-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <h4 className="text-sm font-semibold text-slate-900">
                              Your material ({documents.length})
                            </h4>
                            <span className="text-xs text-slate-500">
                              {completeness.readableDocs} readable · {totalDocWords.toLocaleString()} words read
                            </span>
                          </div>
                          <div className="space-y-2">
                            {documents.map((doc) => (
                              <div key={doc.id} className="bg-slate-50 rounded-lg px-4 py-3">
                                <div className="flex items-center justify-between gap-3">
                                  <div className="flex items-center space-x-3 min-w-0">
                                    <div className="w-9 h-9 bg-white border border-slate-200 rounded-lg flex items-center justify-center flex-shrink-0">
                                      <FileIcon className="h-4 w-4 text-teal-600" />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium text-slate-900 truncate">{doc.name}</p>
                                      <p className="text-xs text-slate-500">
                                        {fileKindLabel(doc.name)} • {formatBytes(doc.size)} •{" "}
                                        {new Date(doc.uploaded_at).toLocaleDateString()}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-1 flex-shrink-0">
                                    <span className="hidden sm:inline-flex">
                                      <ExtractBadge doc={doc} />
                                    </span>
                                    {canExtract(doc.name) && (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        title="Re-read this document"
                                        onClick={() => handleReextract(doc)}
                                        disabled={reExtractingId === doc.id}
                                      >
                                        <RefreshCw
                                          className={`h-4 w-4 text-slate-500 ${
                                            reExtractingId === doc.id ? "animate-spin" : ""
                                          }`}
                                        />
                                      </Button>
                                    )}
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      title="Open"
                                      onClick={() => handleViewDocument(doc)}
                                    >
                                      <Download className="h-4 w-4 text-slate-500" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      title="Remove"
                                      onClick={() => handleDeleteDocument(doc)}
                                    >
                                      <Trash2 className="h-4 w-4 text-slate-400" />
                                    </Button>
                                  </div>
                                </div>

                                {doc.themes && doc.themes.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1.5 mt-2 pl-12">
                                    <span className="text-xs text-slate-400">Themes:</span>
                                    {doc.themes.map((t) => (
                                      <span
                                        key={t}
                                        className="text-xs bg-white border border-slate-200 text-slate-600 rounded-full px-2 py-0.5"
                                      >
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {doc.extract_error && (
                                  <p className="text-xs text-slate-500 mt-2 pl-12">{doc.extract_error}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </Card>
                  </section>

                  {/* ---------- Brief (recommended) ---------- */}
                  <section id="brief" className="scroll-mt-28">
                    <Card className="p-6">
                      <div className="flex items-start justify-between gap-4 mb-4">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                            <PenLine className="h-4 w-4 text-slate-600" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-slate-900">Add the context only you know</h3>
                              <Badge variant="outline" className="text-[10px] uppercase tracking-wide text-slate-500">
                                Recommended
                              </Badge>
                            </div>
                            <p className="text-sm text-slate-600">
                              Goals, audience, competitors and tone. A few lines is plenty. Saves as you type.
                            </p>
                          </div>
                        </div>
                        <SaveStatus state={briefSaveState} />
                      </div>

                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {BRIEF_PROMPTS.map((label) => (
                          <button
                            key={label}
                            type="button"
                            onClick={() => insertBriefPrompt(label)}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                          >
                            <Plus className="h-3 w-3" />
                            {label}
                          </button>
                        ))}
                      </div>

                      <textarea
                        ref={briefRef}
                        value={brief}
                        onChange={(e) => handleBriefChange(e.target.value)}
                        onBlur={handleBriefBlur}
                        placeholder={
                          "e.g.\nGoal: reposition us as the enterprise choice ahead of the March launch.\nAudience: IT directors at 500+ person companies.\nTone: confident, plain-spoken, no hype."
                        }
                        className="w-full min-h-[180px] px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm leading-relaxed resize-y"
                      />
                      <div className="flex items-center justify-between mt-3">
                        <p className="text-xs text-slate-500">
                          {briefWordCount} words
                          {briefWordCount > 0 && briefWordCount < MIN_BRIEF_WORDS
                            ? ` · about ${MIN_BRIEF_WORDS - briefWordCount} more for a sharper analysis`
                            : ""}
                        </p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleBriefBlur}
                          disabled={briefSaveState === "saving"}
                        >
                          <Save className="h-4 w-4 mr-2" />
                          Save now
                        </Button>
                      </div>
                    </Card>
                  </section>
                </div>

                {/* Readiness sidebar */}
                <aside className="lg:sticky lg:top-24">
                  <ReadinessPanel
                    completeness={completeness}
                    analyseHref={`/project/${projectId}/analytics?run=1`}
                    viewHref={`/project/${projectId}/analytics`}
                    hasExistingAnalysis={hasAnalysis}
                    onGoTo={goToSection}
                    onBeforeNavigate={flushPendingBrief}
                  />
                </aside>
              </div>

              {/* ---------- Surveys (optional path) ---------- */}
              <section id="surveys" className="scroll-mt-28 mt-10">
                <Card
                  className={`overflow-hidden transition-colors ${
                    showSurveys ? "border-slate-300" : "border-dashed border-slate-300 bg-white/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setShowSurveys((v) => !v)}
                    aria-expanded={showSurveys}
                    className="w-full flex items-center justify-between gap-4 p-5 text-left transition-colors hover:bg-slate-50/80"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <ClipboardList className="h-5 w-5 text-slate-500" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-0.5">
                          <h3 className="font-bold text-slate-900">No research yet? Run a stakeholder survey</h3>
                          <Badge variant="outline" className="text-[10px] uppercase tracking-wide text-slate-500">
                            Optional
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-600">
                          Only needed when you want fresh input from customers, prospects or your own team. Responses
                          feed the same analysis.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      {surveys.length > 0 && (
                        <span className="hidden sm:inline text-xs text-slate-500 whitespace-nowrap">
                          {surveys.length} survey{surveys.length !== 1 ? "s" : ""} · {totalResponses} response
                          {totalResponses !== 1 ? "s" : ""}
                        </span>
                      )}
                      <ChevronDown
                        className={`h-5 w-5 text-slate-400 transition-transform duration-200 ${
                          showSurveys ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {showSurveys && (
                    <div className="border-t border-slate-200 bg-slate-50/60 p-5 md:p-6">
                      <div className="flex items-center justify-between mb-6">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900">Your surveys</h3>
                          <p className="text-sm text-slate-600">Create a survey, share the link, and responses flow into the analysis.</p>
                        </div>
                        <Button
                          onClick={() => setShowCreateSurvey(true)}
                          className="text-white"
                          style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Create Survey
                        </Button>
                      </div>

                      {!tableExists && (
                        <Card className="p-4 mb-6 bg-amber-50 border-amber-200">
                          <div className="flex items-start space-x-3">
                            <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
                            <div className="flex-1">
                              <h3 className="font-semibold text-amber-900 mb-1">Survey Responses Table Not Set Up</h3>
                              <p className="text-sm text-amber-800 mb-2">
                                You can create and share surveys, but response collection requires database setup.
                              </p>
                              <p className="text-xs text-amber-700">
                                Run the <code className="bg-amber-100 px-1 rounded">supabase-survey-responses.sql</code>{" "}
                                file in your Supabase SQL Editor to enable response collection.
                              </p>
                            </div>
                          </div>
                        </Card>
                      )}

                      {surveys.length === 0 ? (
                        <Card className="p-12 text-center">
                          <div className="max-w-md mx-auto">
                            <div className="w-16 h-16 bg-cyan-100 rounded-full flex items-center justify-center mx-auto mb-4">
                              <Users className="h-8 w-8 text-cyan-600" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-2">No surveys yet</h3>
                            <p className="text-slate-600 mb-6">
                              Create your first survey to start collecting insights from stakeholders.
                            </p>
                            <Button
                              onClick={() => setShowCreateSurvey(true)}
                              className="text-white"
                              style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Create Your First Survey
                            </Button>
                          </div>
                        </Card>
                      ) : (
                        <div className="grid gap-6">
                          {surveys.map((survey) => (
                            <Card key={survey.id} className="p-6">
                              <div className="flex items-start justify-between mb-4">
                                <div className="flex-1">
                                  <div className="flex items-center space-x-3 mb-2">
                                    <h3 className="text-xl font-bold text-slate-900">{survey.title}</h3>
                                    <Badge
                                      className={
                                        survey.status === "active"
                                          ? "bg-green-100 text-green-700"
                                          : survey.status === "completed"
                                          ? "bg-blue-100 text-blue-700"
                                          : "bg-gray-100 text-gray-700"
                                      }
                                    >
                                      {survey.status}
                                    </Badge>
                                  </div>
                                  {survey.description && <p className="text-slate-600 mb-2">{survey.description}</p>}
                                  <div className="flex items-center space-x-4 text-sm text-slate-500">
                                    <span className="flex items-center">
                                      <Users className="h-4 w-4 mr-1" />
                                      {survey.audience || "No audience set"}
                                    </span>
                                    <span className="flex items-center">
                                      <MessageSquare className="h-4 w-4 mr-1" />
                                      {survey.questions.length} questions
                                    </span>
                                    <span className="flex items-center">
                                      <BarChart3 className="h-4 w-4 mr-1" />
                                      {responseCounts[survey.id] || 0} responses
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handlePreviewSurvey(survey.id)}
                                    className="text-blue-600 border-blue-300 hover:bg-blue-50"
                                  >
                                    <Eye className="h-4 w-4 mr-1" />
                                    Preview
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleCopySurveyLink(survey.id)}
                                    className={copiedSurveyId === survey.id ? "border-teal-500 text-teal-600" : ""}
                                  >
                                    {copiedSurveyId === survey.id ? (
                                      <>
                                        <Check className="h-4 w-4 mr-1" />
                                        Copied!
                                      </>
                                    ) : (
                                      <>
                                        <Link2 className="h-4 w-4 mr-1" />
                                        Share
                                      </>
                                    )}
                                  </Button>
                                  {(responseCounts[survey.id] || 0) > 0 && (
                                    <Button variant="outline" size="sm" onClick={() => handleViewResponses(survey.id)}>
                                      <BarChart3 className="h-4 w-4 mr-1" />
                                      Responses
                                    </Button>
                                  )}
                                  <Button variant="outline" size="sm" onClick={() => handleDeleteSurvey(survey.id)}>
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>

                              {survey.questions.length === 0 ? (
                                <div className="bg-slate-50 rounded-lg p-6 text-center">
                                  <p className="text-sm text-slate-600 mb-3">No questions added yet</p>
                                  <Button variant="outline" size="sm" onClick={() => setEditingSurvey(survey)}>
                                    <Plus className="h-3 w-3 mr-1" />
                                    Add Questions
                                  </Button>
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  {survey.questions.map((question, idx) => (
                                    <div key={question.id} className="bg-slate-50 rounded p-3 text-sm">
                                      <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                          <span className="font-medium text-slate-700">Q{idx + 1}:</span> {question.text}
                                          <div className="text-xs text-slate-500 mt-1">
                                            Type: {question.type}
                                            {question.options && ` • ${question.options.length} options`}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setEditingSurvey(survey)}
                                    className="w-full mt-2"
                                  >
                                    <Plus className="h-3 w-3 mr-1" />
                                    Add More Questions
                                  </Button>
                                </div>
                              )}

                              {showResponses === survey.id && <ResponsesViewer surveyId={survey.id} survey={survey} />}
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              </section>
            </>
          )}
        </div>
      </div>

      {/* Create Survey Modal */}
      {showCreateSurvey && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Create New Survey</h2>
              <button
                onClick={() => {
                  setShowCreateSurvey(false);
                  setNewSurveyTitle("");
                  setNewSurveyDescription("");
                  setNewSurveyAudience("");
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Survey Title *</label>
                <input
                  type="text"
                  value={newSurveyTitle}
                  onChange={(e) => setNewSurveyTitle(e.target.value)}
                  placeholder="e.g., Customer Messaging Research"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Description (Optional)</label>
                <textarea
                  value={newSurveyDescription}
                  onChange={(e) => setNewSurveyDescription(e.target.value)}
                  placeholder="What is the purpose of this survey?"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  rows={2}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Target Audience</label>
                <select
                  value={newSurveyAudience}
                  onChange={(e) => setNewSurveyAudience(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                >
                  <option value="">Select audience...</option>
                  {audiences.map((aud) => (
                    <option key={aud} value={aud}>
                      {aud}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-900">
                  <strong>Note:</strong> After creating the survey, you'll be able to add questions, customize it, and
                  send it to respondents.
                </p>
              </div>

              <div className="flex space-x-3 pt-4">
                <Button
                  onClick={handleCreateSurvey}
                  disabled={isSaving || !newSurveyTitle.trim()}
                  className="flex-1 text-white"
                  style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}
                >
                  {isSaving ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Create Survey
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => {
                    setShowCreateSurvey(false);
                    setNewSurveyTitle("");
                    setNewSurveyDescription("");
                    setNewSurveyAudience("");
                  }}
                  variant="outline"
                  disabled={isSaving}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Edit Survey Modal */}
      {editingSurvey && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <Card className="w-full max-w-3xl p-6 my-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{editingSurvey.title}</h2>
                <p className="text-sm text-slate-600">{editingSurvey.description}</p>
              </div>
              <button
                onClick={() => {
                  setEditingSurvey(null);
                  setShowAddQuestion(false);
                  setNewQuestionText("");
                  setNewQuestionType("text");
                  setNewQuestionOptions(["", ""]);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-6">
              <h3 className="font-semibold text-slate-900 mb-3">Questions ({editingSurvey.questions.length})</h3>

              {editingSurvey.questions.length === 0 ? (
                <div className="bg-slate-50 rounded-lg p-8 text-center">
                  <MessageSquare className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                  <p className="text-slate-600 mb-4">No questions yet. Add your first question below.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {editingSurvey.questions.map((question, idx) => (
                    <div key={question.id} className="bg-slate-50 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <Badge variant="outline" className="text-xs">
                              Q{idx + 1}
                            </Badge>
                            <Badge className="bg-blue-100 text-blue-700 text-xs">{question.type}</Badge>
                          </div>
                          <p className="text-slate-900 font-medium mb-2">{question.text}</p>
                          {question.options && question.options.length > 0 && (
                            <div className="ml-4 space-y-1">
                              {question.options.map((option, optIdx) => (
                                <div key={optIdx} className="text-sm text-slate-600">
                                  • {option}
                                </div>
                              ))}
                            </div>
                          )}
                          {question.type === "scale" && <p className="text-sm text-slate-600 ml-4">Scale: 1-5</p>}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteQuestion(question.id)}
                          disabled={isSaving}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {!showAddQuestion ? (
              <Button
                onClick={() => setShowAddQuestion(true)}
                className="w-full text-white"
                style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Question
              </Button>
            ) : (
              <div className="border-2 border-teal-200 rounded-lg p-4 bg-teal-50">
                <h4 className="font-semibold text-slate-900 mb-4">New Question</h4>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Question Type</label>
                    <select
                      value={newQuestionType}
                      onChange={(e) => setNewQuestionType(e.target.value as "text" | "multiple-choice" | "scale")}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="text">Text Response</option>
                      <option value="multiple-choice">Multiple Choice</option>
                      <option value="scale">Scale (1-5)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Question Text *</label>
                    <textarea
                      value={newQuestionText}
                      onChange={(e) => setNewQuestionText(e.target.value)}
                      placeholder="e.g., What challenges do you face with messaging?"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                      rows={2}
                      autoFocus
                    />
                  </div>

                  {newQuestionType === "multiple-choice" && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Answer Options</label>
                      <div className="space-y-2">
                        {newQuestionOptions.map((option, idx) => (
                          <div key={idx} className="flex items-center space-x-2">
                            <input
                              type="text"
                              value={option}
                              onChange={(e) => {
                                const updated = [...newQuestionOptions];
                                updated[idx] = e.target.value;
                                setNewQuestionOptions(updated);
                              }}
                              placeholder={`Option ${idx + 1}`}
                              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                            />
                            {idx > 1 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setNewQuestionOptions(newQuestionOptions.filter((_, i) => i !== idx))}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setNewQuestionOptions([...newQuestionOptions, ""])}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Add Option
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="flex space-x-2 pt-2">
                    <Button
                      onClick={handleAddQuestion}
                      disabled={isSaving || !newQuestionText.trim()}
                      className="flex-1 text-white"
                      style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}
                    >
                      {isSaving ? "Saving..." : "Save Question"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowAddQuestion(false);
                        setNewQuestionText("");
                        setNewQuestionType("text");
                        setNewQuestionOptions(["", ""]);
                      }}
                      disabled={isSaving}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-6 pt-6 border-t flex justify-between">
              <p className="text-sm text-slate-500">
                {editingSurvey.questions.length} question{editingSurvey.questions.length !== 1 ? "s" : ""} added
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setEditingSurvey(null);
                  setShowAddQuestion(false);
                }}
              >
                Done
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function ExtractBadge({ doc }: { doc: ProjectDocument }) {
  const status = doc.text_status;
  if (!status) return null;

  if (status === "extracted" || status === "truncated") {
    return (
      <Badge className="bg-teal-100 text-teal-700 text-xs mr-1 whitespace-nowrap">
        <FileSearch className="h-3 w-3 mr-1" />
        {(doc.word_count || 0).toLocaleString()} words read
        {status === "truncated" ? " (trimmed)" : ""}
      </Badge>
    );
  }

  const label =
    status === "unsupported" ? "Not readable" : status === "empty" ? "No text found" : "Read failed";

  return (
    <Badge variant="outline" className="text-xs text-slate-500 mr-1 whitespace-nowrap">
      {label}
    </Badge>
  );
}

function SaveStatus({ state }: { state: SaveState }) {
  if (state === "idle") return null;
  const map = {
    saving: { icon: <Cloud className="h-4 w-4 animate-pulse" />, text: "Saving...", cls: "text-slate-500" },
    saved: { icon: <Cloud className="h-4 w-4" />, text: "Saved", cls: "text-teal-600" },
    error: { icon: <CloudOff className="h-4 w-4" />, text: "Save failed", cls: "text-red-600" },
  } as const;
  const s = map[state];
  return (
    <span className={`flex items-center gap-1.5 text-sm font-medium ${s.cls}`}>
      {s.icon}
      {s.text}
    </span>
  );
}
