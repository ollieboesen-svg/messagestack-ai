"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  ArrowLeft,
  Target,
  RefreshCw,
  Copy,
  Save,
  Download,
  Trash2,
  BookOpen,
  Zap,
  MessageSquare,
  Lightbulb,
  CloudOff,
  CheckCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ProjectWorkspaceNav } from "@/components/project-workspace-nav";
import {
  channels,
  tones,
  audiences,
  lengths,
  keyMessagesByAudience,
  generateNaturalCopy,
  calculateCopyQuality,
  type CopyQualityScore,
} from "@/lib/copy-generator";

interface SavedCopy {
  id: string;
  channel: string;
  tone: string;
  audience: string;
  content: string;
  quality_score: any;
  created_at: string;
}

export default function ProjectCopyEnginePage() {
  const params = useParams();
  const projectId = params?.projectId as string;

  const [projectName, setProjectName] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [selectedChannel, setSelectedChannel] = useState("");
  const [selectedTone, setSelectedTone] = useState("");
  const [selectedAudience, setSelectedAudience] = useState("");
  const [selectedLength, setSelectedLength] = useState("");
  const [customWordCount, setCustomWordCount] = useState(250);
  const [selectedKeyMessages, setSelectedKeyMessages] = useState<string[]>([]);
  const [customPrompt, setCustomPrompt] = useState("");

  const [generatedCopy, setGeneratedCopy] = useState("");
  const [qualityScore, setQualityScore] = useState<CopyQualityScore | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const [library, setLibrary] = useState<SavedCopy[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const availableKeyMessages = selectedAudience ? keyMessagesByAudience[selectedAudience] || [] : [];
  const wordCount = generatedCopy ? generatedCopy.trim().split(/\s+/).filter(Boolean).length : 0;

  useEffect(() => {
    async function load() {
      try {
        const { getProject, getGeneratedCopy } = await import("@/lib/projects");
        const project = await getProject(projectId);
        if (project) setProjectName(project.name);
        const copies = await getGeneratedCopy(projectId);
        setLibrary(copies || []);
      } catch (error) {
        console.error("Failed to load copy library:", error);
      } finally {
        setIsLoading(false);
      }
    }
    if (projectId) load();
  }, [projectId]);

  // Reset key messages when audience changes
  useEffect(() => {
    setSelectedKeyMessages([]);
  }, [selectedAudience]);

  const toggleKeyMessage = (m: string) =>
    setSelectedKeyMessages((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));

  const handleGenerate = async () => {
    setIsGenerating(true);
    await new Promise((r) => setTimeout(r, 1200));

    let target = 150;
    if (selectedLength === "short") target = 75;
    else if (selectedLength === "medium") target = 175;
    else if (selectedLength === "long") target = 400;
    else if (selectedLength === "custom" && customWordCount > 0) target = customWordCount;

    const copy = generateNaturalCopy({
      channel: selectedChannel,
      tone: selectedTone,
      audience: selectedAudience,
      keyMessages: selectedKeyMessages,
      customPrompt,
      brandContext: "",
      targetWordCount: target,
    });
    setGeneratedCopy(copy);
    setQualityScore(calculateCopyQuality(copy, selectedChannel, selectedTone));
    setIsGenerating(false);
  };

  const handleSave = useCallback(async () => {
    if (!generatedCopy) return;
    setSaveState("saving");
    try {
      const { saveGeneratedCopy } = await import("@/lib/projects");
      const saved = await saveGeneratedCopy(projectId, {
        channel: selectedChannel,
        tone: selectedTone,
        audience: selectedAudience,
        content: generatedCopy,
        quality_score: qualityScore || {},
      });
      setLibrary((prev) => [saved, ...prev]);
      setSaveState("saved");
      setTimeout(() => setSaveState("idle"), 2500);
    } catch (error) {
      console.error("Failed to save copy:", error);
      setSaveState("error");
    }
  }, [generatedCopy, projectId, selectedChannel, selectedTone, selectedAudience, qualityScore]);

  const handleDelete = async (id: string) => {
    try {
      const { deleteGeneratedCopy } = await import("@/lib/projects");
      await deleteGeneratedCopy(id);
      setLibrary((prev) => prev.filter((c) => c.id !== id));
    } catch (error) {
      console.error("Failed to delete copy:", error);
      alert("Failed to delete. Please try again.");
    }
  };

  const handleExport = () => {
    const blob = new Blob([generatedCopy], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `copy-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canGenerate = selectedAudience && selectedChannel && selectedTone && !isGenerating;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50">
      <header className="border-b bg-white/95 backdrop-blur sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <div className="flex items-center cursor-pointer group">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg"
                    style={{ background: "linear-gradient(135deg, #1DD1A1 0%, #1BC4B2 100%)" }}>
                    <Sparkles className="h-5 w-5 text-white group-hover:rotate-12 transition-transform duration-300" />
                  </div>
                </div>
              </Link>
              <div>
                <h1 className="text-xl font-bold text-slate-900">{isLoading ? "Loading..." : projectName}</h1>
                <p className="text-sm text-slate-600">Copy and Content</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <SaveStatus state={saveState} />
              <Button variant="outline" size="sm" onClick={() => setShowLibrary((s) => !s)}>
                <BookOpen className="h-4 w-4 mr-2" />Library ({library.length})
              </Button>
              <Link href={`/project/${projectId}`}>
                <Button variant="outline" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />Back
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <ProjectWorkspaceNav projectId={projectId} active="copy" />

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Brief builder */}
            <div className="lg:col-span-1">
              <Card className="p-6 sticky top-24">
                <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
                  <Target className="h-5 w-5 mr-2 text-teal-600" />Copy Brief
                </h2>
                <div className="space-y-4">
                  <Field label="Target Audience *">
                    <select value={selectedAudience} onChange={(e) => setSelectedAudience(e.target.value)} className={selectCls}>
                      <option value="">Select audience</option>
                      {audiences.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                    </select>
                  </Field>
                  <Field label="Channel *">
                    <select value={selectedChannel} onChange={(e) => setSelectedChannel(e.target.value)} className={selectCls}>
                      <option value="">Select channel</option>
                      {channels.map((c) => <option key={c.value} value={c.value}>{c.icon} {c.label}</option>)}
                    </select>
                  </Field>
                  <Field label="Tone of Voice *">
                    <select value={selectedTone} onChange={(e) => setSelectedTone(e.target.value)} className={selectCls}>
                      <option value="">Select tone</option>
                      {tones.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </Field>
                  <Field label="Length">
                    <select value={selectedLength} onChange={(e) => setSelectedLength(e.target.value)} className={selectCls}>
                      <option value="">Select length</option>
                      {lengths.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                    </select>
                    {selectedLength === "custom" && (
                      <input type="number" min={50} max={2000} value={customWordCount}
                        onChange={(e) => setCustomWordCount(Number(e.target.value))}
                        className={`${selectCls} mt-2`} placeholder="Target words" />
                    )}
                  </Field>
                  <Field label="Key Messages">
                    {!selectedAudience ? (
                      <p className="text-sm text-slate-500 italic">Select an audience to see key messages</p>
                    ) : (
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {availableKeyMessages.map((m, i) => (
                          <label key={i} className="flex items-start space-x-2 p-2 rounded hover:bg-slate-50 cursor-pointer">
                            <input type="checkbox" checked={selectedKeyMessages.includes(m)} onChange={() => toggleKeyMessage(m)}
                              className="mt-1 rounded border-slate-300 text-teal-600 focus:ring-teal-500" />
                            <span className="text-sm text-slate-700">{m}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </Field>
                  <Field label="Additional Instructions">
                    <textarea value={customPrompt} onChange={(e) => setCustomPrompt(e.target.value)} rows={3}
                      placeholder="E.g., 'Focus on cost savings for enterprise buyers'" className={selectCls} />
                  </Field>
                  <Button onClick={handleGenerate} disabled={!canGenerate} className="w-full text-white"
                    style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}>
                    {isGenerating ? (
                      <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />Generating...</>
                    ) : (
                      <><Sparkles className="h-4 w-4 mr-2" />Generate Copy</>
                    )}
                  </Button>
                </div>
              </Card>
            </div>

            {/* Output */}
            <div className="lg:col-span-2 space-y-6">
              {showLibrary ? (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold text-slate-900">Copy Library</h2>
                    <Badge className="bg-teal-100 text-teal-700">{library.length} saved</Badge>
                  </div>
                  {library.length === 0 ? (
                    <Card className="p-10 text-center">
                      <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                      <p className="text-slate-600">No saved copy yet. Generate and save your first piece.</p>
                    </Card>
                  ) : (
                    <div className="space-y-4">
                      {library.map((item) => (
                        <Card key={item.id} className="p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">{channels.find((c) => c.value === item.channel)?.label || item.channel}</Badge>
                              <Badge variant="outline" className="text-xs">{item.tone}</Badge>
                              <span className="text-xs text-slate-500">{new Date(item.created_at).toLocaleDateString()}</span>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)}>
                              <Trash2 className="h-4 w-4 text-slate-400" />
                            </Button>
                          </div>
                          <p className="text-sm text-slate-700 whitespace-pre-wrap line-clamp-4">{item.content}</p>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              ) : !generatedCopy ? (
                <Card className="p-12 text-center">
                  <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Sparkles className="h-8 w-8 text-teal-600" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">Ready to generate copy?</h3>
                  <p className="text-slate-600 max-w-md mx-auto">
                    Fill out the copy brief and click "Generate Copy" to create channel-optimized messaging for this project.
                    Save your favorites to build a reusable library.
                  </p>
                </Card>
              ) : (
                <>
                  <Card className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">Generated Copy</h2>
                        <p className="text-sm text-slate-600"><span className="font-bold text-teal-600">{wordCount}</span> words</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={handleSave} disabled={saveState === "saving"}>
                          <Save className="h-4 w-4 mr-2" />Save
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => navigator.clipboard?.writeText(generatedCopy)}>
                          <Copy className="h-4 w-4 mr-2" />Copy
                        </Button>
                        <Button variant="outline" size="sm" onClick={handleExport}>
                          <Download className="h-4 w-4 mr-2" />Export
                        </Button>
                      </div>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-4">
                      <textarea value={generatedCopy} onChange={(e) => setGeneratedCopy(e.target.value)} rows={12}
                        className="w-full bg-transparent border-none focus:outline-none text-slate-900 resize-none text-sm" />
                    </div>
                    <div className="flex items-center gap-2 mt-4 pt-4 border-t">
                      <Badge variant="outline">{channels.find((c) => c.value === selectedChannel)?.label}</Badge>
                      <Badge variant="outline">{selectedTone}</Badge>
                      <Badge variant="outline">{audiences.find((a) => a.value === selectedAudience)?.label}</Badge>
                    </div>
                  </Card>

                  {qualityScore && (
                    <Card className="p-6 bg-gradient-to-br from-blue-50 to-purple-50">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h2 className="text-lg font-bold text-slate-900">Copy Quality Score</h2>
                          <p className="text-sm text-slate-600">Automated analysis of effectiveness</p>
                        </div>
                        <div className="text-center">
                          <div className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold text-white"
                            style={{ background: qualityScore.overall >= 80 ? "linear-gradient(135deg,#10b981,#059669)" : qualityScore.overall >= 60 ? "linear-gradient(135deg,#3b82f6,#2563eb)" : "linear-gradient(135deg,#f59e0b,#d97706)" }}>
                            {qualityScore.overall}
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        <ScoreTile label="Readability" value={qualityScore.readability.score} sub={qualityScore.readability.label} icon={<BookOpen className="h-4 w-4 text-blue-600" />} bar="bg-blue-600" />
                        <ScoreTile label="Engagement" value={qualityScore.engagement.score} sub={qualityScore.engagement.estimatedOpen ? `~${qualityScore.engagement.estimatedOpen}% open` : "—"} icon={<Zap className="h-4 w-4 text-purple-600" />} bar="bg-purple-600" />
                        <ScoreTile label="Structure" value={qualityScore.structure.score} sub={`${[qualityScore.structure.hasHook && "Hook", qualityScore.structure.hasValue && "Value", qualityScore.structure.hasCTA && "CTA"].filter(Boolean).length}/3`} icon={<Target className="h-4 w-4 text-teal-600" />} bar="bg-teal-600" />
                        <ScoreTile label="Tone" value={qualityScore.tone.score} sub={qualityScore.tone.consistency >= 80 ? "Consistent" : "Review"} icon={<MessageSquare className="h-4 w-4 text-orange-600" />} bar="bg-orange-600" />
                      </div>
                      <div className="bg-white rounded-lg p-4 border border-slate-200">
                        <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center">
                          <Lightbulb className="h-4 w-4 mr-2 text-yellow-600" />Recommendations
                        </h3>
                        <ul className="space-y-1">
                          {qualityScore.recommendations.map((rec, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                              <span className="text-yellow-600 mt-0.5">•</span><span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </Card>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const selectCls = "w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-2">{label}</label>
      {children}
    </div>
  );
}

function ScoreTile({ label, value, sub, icon, bar }: { label: string; value: number; sub: string; icon: React.ReactNode; bar: string }) {
  return (
    <div className="bg-white rounded-lg p-3 border border-slate-200">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-slate-700">{label}</span>
        {icon}
      </div>
      <div className="text-xl font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mb-1 truncate">{sub}</div>
      <div className="bg-slate-200 rounded-full h-1.5">
        <div className={`${bar} h-1.5 rounded-full`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function SaveStatus({ state }: { state: "idle" | "saving" | "saved" | "error" }) {
  if (state === "idle") return null;
  const map = {
    saving: { icon: <RefreshCw className="h-4 w-4 animate-spin" />, text: "Saving...", cls: "text-slate-500" },
    saved: { icon: <CheckCircle className="h-4 w-4" />, text: "Saved to library", cls: "text-teal-600" },
    error: { icon: <CloudOff className="h-4 w-4" />, text: "Save failed", cls: "text-red-600" },
  } as const;
  const s = map[state];
  return <span className={`flex items-center gap-1.5 text-sm font-medium ${s.cls}`}>{s.icon}{s.text}</span>;
}
