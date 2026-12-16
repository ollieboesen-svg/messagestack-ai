"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  ArrowLeft,
  Grid3X3,
  Target,
  Rocket,
  TrendingUp,
  Layers,
  CheckCircle,
  Plus,
  Trash2,
  Download,
  RefreshCw,
  Cloud,
  CloudOff,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ProjectWorkspaceNav } from "@/components/project-workspace-nav";

interface GridRow {
  id: string;
  audience: string;
  col1: string;
  col2: string;
  col3: string;
}

interface FrameworkType {
  id: string;
  name: string;
  description: string;
  bestFor: string;
  icon: LucideIcon;
  color: string;
  columns: [string, string, string, string];
}

const frameworkTypes: FrameworkType[] = [
  {
    id: "value-led",
    name: "Value-Led Framework",
    description: "Audience-centric messaging focused on value drivers and proof points",
    bestFor: "Sales enablement, solution selling, customer-centric positioning",
    icon: Target,
    color: "#1E6EEB",
    columns: ["Audience", "Value Driver", "Key Message", "Proof Point"],
  },
  {
    id: "gtm-launch",
    name: "GTM Launch Framework",
    description: "Product and brand positioning with differentiation pillars",
    bestFor: "Product launches, brand positioning, go-to-market campaigns",
    icon: Rocket,
    color: "#9333EA",
    columns: ["Audience", "What We Do", "How We're Different", "Value for Customers"],
  },
  {
    id: "competitive",
    name: "Competitive Positioning",
    description: "Market positioning with competitive advantages and unique benefits",
    bestFor: "Competitive differentiation, market positioning, category creation",
    icon: TrendingUp,
    color: "#0E7DB8",
    columns: ["Audience", "Market Need", "Our Approach", "Key Differentiator"],
  },
  {
    id: "pillar-based",
    name: "Message Pillar Framework",
    description: "Thematic pillars with supporting messages and evidence",
    bestFor: "Brand narrative, thought leadership, integrated campaigns",
    icon: Layers,
    color: "#17A2B8",
    columns: ["Message Pillar", "Core Narrative", "Supporting Points", "Proof & Examples"],
  },
];

const rid = () => Math.random().toString(36).slice(2, 10);

const emptyRow = (audience = "New Audience"): GridRow => ({
  id: rid(),
  audience,
  col1: "",
  col2: "",
  col3: "",
});

export default function ProjectMessageGridPage() {
  const params = useParams();
  const projectId = params?.projectId as string;

  const [projectName, setProjectName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [frameworkType, setFrameworkType] = useState<string | null>(null);
  const [rows, setRows] = useState<GridRow[]>([]);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [isGenerating, setIsGenerating] = useState(false);

  const selected = frameworkTypes.find((f) => f.id === frameworkType);
  const generated = !!frameworkType && rows.length > 0;

  useEffect(() => {
    async function load() {
      try {
        const { getProject, getMessageFramework } = await import("@/lib/projects");
        const project = await getProject(projectId);
        if (project) setProjectName(project.name);

        const fw = await getMessageFramework(projectId);
        if (fw) {
          setFrameworkType(fw.framework_type || null);
          setRows(fw.frameworks || []);
        }
      } catch (error) {
        console.error("Failed to load framework:", error);
      } finally {
        setIsLoading(false);
      }
    }
    if (projectId) load();
  }, [projectId]);

  const persist = useCallback(
    async (type: string | null, nextRows: GridRow[]) => {
      if (!type) return;
      setSaveState("saving");
      try {
        const { saveMessageFramework } = await import("@/lib/projects");
        await saveMessageFramework(projectId, {
          framework_type: type,
          audiences: nextRows.map((r) => r.audience),
          frameworks: nextRows,
        });
        setSaveState("saved");
        setTimeout(() => setSaveState("idle"), 2500);
      } catch (error) {
        console.error("Failed to save framework:", error);
        setSaveState("error");
      }
    },
    [projectId]
  );

  const handleGenerate = async () => {
    if (!frameworkType) return;
    setIsGenerating(true);
    await new Promise((r) => setTimeout(r, 900));

    // Seed from strategy positioning if available, otherwise start with blank rows
    let seededRows: GridRow[] = [];
    try {
      const { getStrategyData } = await import("@/lib/projects");
      const strategy = await getStrategyData(projectId);
      const imperatives = strategy?.imperatives || [];
      if (imperatives.length > 0) {
        seededRows = imperatives.slice(0, 4).map((imp: any) => ({
          id: rid(),
          audience: imp.title?.replace(/^Address\s+"?|"$/g, "") || "Audience",
          col1: "",
          col2: imp.description || "",
          col3: imp.rationale || "",
        }));
      }
    } catch {
      /* no strategy yet */
    }

    if (seededRows.length === 0) {
      seededRows = [emptyRow("Primary Audience"), emptyRow("Secondary Audience")];
    }

    setRows(seededRows);
    setIsGenerating(false);
    await persist(frameworkType, seededRows);
  };

  const updateCell = (rowId: string, field: keyof GridRow, value: string) => {
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, [field]: value } : r)));
  };

  const commit = () => persist(frameworkType, rows);

  const addRow = () => {
    const next = [...rows, emptyRow()];
    setRows(next);
    persist(frameworkType, next);
  };

  const deleteRow = (rowId: string) => {
    const next = rows.filter((r) => r.id !== rowId);
    setRows(next);
    persist(frameworkType, next);
  };

  const handleExport = () => {
    if (!selected) return;
    const csv = [
      selected.columns,
      ...rows.map((r) => [r.audience, r.col1, r.col2, r.col3]),
    ]
      .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectName || "message"}-framework.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
                <p className="text-sm text-slate-600">Message Frameworks</p>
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
          <ProjectWorkspaceNav projectId={projectId} active="frameworks" />

          {isLoading ? (
            <Card className="p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4" />
              <p className="text-slate-600">Loading framework...</p>
            </Card>
          ) : !generated ? (
            <>
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Choose Your Framework Type</h2>
                <p className="text-slate-600 mb-6">Different frameworks work better for different goals. Select the approach that fits.</p>
                <div className="grid md:grid-cols-2 gap-6">
                  {frameworkTypes.map((framework) => {
                    const Icon = framework.icon;
                    const isSelected = frameworkType === framework.id;
                    return (
                      <Card
                        key={framework.id}
                        className={`p-6 cursor-pointer transition-all duration-300 ${isSelected ? "shadow-lg scale-[1.02]" : "hover:shadow-md"}`}
                        style={{ border: isSelected ? `2px solid ${framework.color}` : "1px solid #e2e8f0" }}
                        onClick={() => setFrameworkType(framework.id)}
                      >
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ background: framework.color }}>
                              <Icon className="h-6 w-6 text-white" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900">{framework.name}</h3>
                          </div>
                          {isSelected && (
                            <div className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: framework.color }}>
                              <CheckCircle className="h-5 w-5 text-white" />
                            </div>
                          )}
                        </div>
                        <p className="text-slate-700 mb-4">{framework.description}</p>
                        <div className="bg-slate-50 rounded-lg p-3 mb-4">
                          <p className="text-xs font-semibold text-slate-700 mb-1">Best for:</p>
                          <p className="text-sm text-slate-600">{framework.bestFor}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {framework.columns.map((col) => (
                            <Badge key={col} variant="outline" className="text-xs">{col}</Badge>
                          ))}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>

              <Card className="p-8 bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-1">Build Message Framework</h2>
                    <p className="text-slate-600">
                      {selected ? `Start a ${selected.name} for this project` : "Select a framework type above to get started"}
                    </p>
                  </div>
                  <Button
                    size="lg"
                    onClick={handleGenerate}
                    disabled={!frameworkType || isGenerating}
                    style={{ background: "linear-gradient(90deg, #1E6EEB 0%, #9333EA 100%)" }}
                    className="text-white px-8"
                  >
                    {isGenerating ? (
                      <><RefreshCw className="h-5 w-5 mr-2 animate-spin" />Building...</>
                    ) : (
                      <><Sparkles className="h-5 w-5 mr-2" />Build Framework</>
                    )}
                  </Button>
                </div>
              </Card>
            </>
          ) : (
            <>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {selected && (
                    <Badge className="text-white px-4 py-2" style={{ background: selected.color }}>
                      <selected.icon className="h-4 w-4 mr-2" />
                      {selected.name}
                    </Badge>
                  )}
                  <p className="text-sm text-slate-600 hidden md:block">{selected?.bestFor}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleExport}>
                    <Download className="h-4 w-4 mr-2" />Export CSV
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setFrameworkType(null); }}>
                    <RefreshCw className="h-4 w-4 mr-2" />Switch Framework
                  </Button>
                </div>
              </div>

              {/* Editable grid */}
              <Card className="p-0 overflow-hidden mb-6">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] border-collapse">
                    <thead>
                      <tr style={{ background: selected?.color }}>
                        {selected?.columns.map((col) => (
                          <th key={col} className="text-left text-white font-semibold text-sm px-4 py-3">{col}</th>
                        ))}
                        <th className="w-12" style={{ background: selected?.color }} />
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.id} className="border-b border-slate-100 align-top">
                          <td className="px-2 py-2">
                            <textarea value={row.audience} onChange={(e) => updateCell(row.id, "audience", e.target.value)} onBlur={commit}
                              rows={3} className="w-full text-sm font-medium text-slate-900 bg-transparent p-2 rounded focus:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
                          </td>
                          <td className="px-2 py-2">
                            <textarea value={row.col1} onChange={(e) => updateCell(row.id, "col1", e.target.value)} onBlur={commit}
                              rows={3} placeholder="..." className="w-full text-sm text-slate-700 bg-transparent p-2 rounded focus:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
                          </td>
                          <td className="px-2 py-2">
                            <textarea value={row.col2} onChange={(e) => updateCell(row.id, "col2", e.target.value)} onBlur={commit}
                              rows={3} placeholder="..." className="w-full text-sm text-slate-700 bg-transparent p-2 rounded focus:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
                          </td>
                          <td className="px-2 py-2">
                            <textarea value={row.col3} onChange={(e) => updateCell(row.id, "col3", e.target.value)} onBlur={commit}
                              rows={3} placeholder="..." className="w-full text-sm text-slate-700 bg-transparent p-2 rounded focus:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-400 resize-none" />
                          </td>
                          <td className="px-2 py-2 text-center">
                            <Button variant="ghost" size="sm" onClick={() => deleteRow(row.id)} className="text-slate-400 hover:text-red-600">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              <div className="flex items-center justify-between">
                <Button variant="outline" onClick={addRow}>
                  <Plus className="h-4 w-4 mr-2" />Add Row
                </Button>
                <p className="text-xs text-slate-500">Changes save automatically when you click out of a cell.</p>
              </div>

              <Card className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-slate-900 mb-1">Framework ready</h3>
                    <p className="text-sm text-slate-600">{rows.length} row{rows.length !== 1 ? "s" : ""} saved. Generate channel copy next.</p>
                  </div>
                  <Link href={`/project/${projectId}/copy-engine`}>
                    <Button style={{ background: "linear-gradient(90deg, #1E6EEB 0%, #9333EA 100%)" }} className="text-white">
                      <MessageSquare className="h-4 w-4 mr-2" />Generate Copy
                    </Button>
                  </Link>
                </div>
              </Card>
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
