"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  ArrowLeft,
  Users,
  BarChart3,
  Grid3X3,
  MessageSquare,
  CheckCircle,
  ArrowRight,
  Circle,
  Upload,
  FileText,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ProjectWorkspaceNav } from "@/components/project-workspace-nav";

interface StageState {
  research: boolean;
  analytics: boolean;
  frameworks: boolean;
  copy: boolean;
}

export default function ProjectOverview() {
  const params = useParams();
  const projectId = params?.projectId as string;
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [stages, setStages] = useState<StageState>({
    research: false,
    analytics: false,
    frameworks: false,
    copy: false,
  });

  useEffect(() => {
    async function loadProject() {
      try {
        const {
          getProject,
          getResearchData,
          getStrategyData,
          getMessageFramework,
          getGeneratedCopy,
        } = await import("@/lib/projects");

        const project = await getProject(projectId);
        if (project) {
          setProjectName(project.name);
          setProjectDescription(project.description || "");
        } else {
          setProjectName("Project Not Found");
        }

        // Determine which stages have real saved data
        const [research, strategy, framework, copies] = await Promise.all([
          getResearchData(projectId).catch(() => null),
          getStrategyData(projectId).catch(() => null),
          getMessageFramework(projectId).catch(() => null),
          getGeneratedCopy(projectId).catch(() => []),
        ]);

        setStages({
          research: !!(
            research?.survey_data?.surveys?.length ||
            research?.survey_data?.documents?.length ||
            (research?.survey_data?.brief && research.survey_data.brief.trim())
          ),
          analytics: !!(strategy?.imperatives?.length || strategy?.analytics_summary?.insights?.length),
          frameworks: !!(framework?.frameworks?.length),
          copy: !!(copies && copies.length),
        });
      } catch (error) {
        console.error("Failed to load project:", error);
        setProjectName("Unknown Project");
      } finally {
        setIsLoading(false);
      }
    }
    if (projectId) loadProject();
  }, [projectId]);

  const completedCount = Object.values(stages).filter(Boolean).length;
  const progressPct = Math.round((completedCount / 4) * 100);

  // The single most useful next action, following the upload-first flow
  const next = !stages.research
    ? { label: "Upload your material", href: `/project/${projectId}/research` }
    : !stages.analytics
      ? { label: "Analyse my material", href: `/project/${projectId}/analytics?run=1` }
      : !stages.frameworks
        ? { label: "Build message framework", href: `/project/${projectId}/message-grid` }
        : !stages.copy
          ? { label: "Generate copy", href: `/project/${projectId}/copy-engine` }
          : { label: "Open copy library", href: `/project/${projectId}/copy-engine` };

  const features = [
    {
      key: "research" as const,
      title: "Your material",
      description: "Upload decks, briefs, brand guidelines and research you already have. Surveys are optional.",
      icon: Upload,
      href: `/project/${projectId}/research`,
      color: "#1DD1A1",
      bg: "bg-teal-100",
      text: "text-teal-600",
    },
    {
      key: "analytics" as const,
      title: "Findings & strategy",
      description: "We read your material, surface themes and evidence, and draft imperatives for you to approve.",
      icon: BarChart3,
      href: `/project/${projectId}/analytics`,
      color: "#17A2B8",
      bg: "bg-cyan-100",
      text: "text-cyan-600",
    },
    {
      key: "frameworks" as const,
      title: "Message framework",
      description: "Turn the approved strategy into a multi-audience messaging grid.",
      icon: Grid3X3,
      href: `/project/${projectId}/message-grid`,
      color: "#1E6EEB",
      bg: "bg-blue-100",
      text: "text-blue-600",
    },
    {
      key: "copy" as const,
      title: "Copy & content",
      description: "Generate channel-ready copy from your framework and save it to your library.",
      icon: MessageSquare,
      href: `/project/${projectId}/copy-engine`,
      color: "#2563EB",
      bg: "bg-indigo-100",
      text: "text-indigo-600",
    },
  ];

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
                <p className="text-sm text-slate-600">Project Workspace</p>
              </div>
            </div>
            <Link href="/dashboard/client">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <ProjectWorkspaceNav projectId={projectId} active="overview" />

          {/* Upload-first hero for brand-new projects, progress summary otherwise */}
          {!isLoading && !stages.research ? (
            <Card className="relative overflow-hidden p-6 md:p-10 mb-8 border-teal-200 bg-gradient-to-br from-white via-teal-50/60 to-blue-50">
              <div
                className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-40 blur-3xl"
                style={{ background: "radial-gradient(circle, #1DD1A1 0%, transparent 70%)" }}
              />
              <div className="relative grid md:grid-cols-[1fr_auto] gap-8 items-center">
                <div className="max-w-xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700 mb-3">
                    Step 1 · Start here
                  </p>
                  <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 mb-3">
                    Start with the material you already have
                  </h2>
                  <p className="text-slate-600 text-lg leading-relaxed mb-6">
                    Upload your decks, briefs, brand guidelines or research. We&apos;ll read them and draft findings
                    and strategy for you to approve, then build your framework and copy.
                  </p>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <Link href={`/project/${projectId}/research`}>
                      <Button
                        size="lg"
                        className="text-white shadow-md hover:shadow-lg transition-shadow"
                        style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Upload your material
                      </Button>
                    </Link>
                    <Link
                      href={`/project/${projectId}/research?surveys=1`}
                      className="text-sm font-medium text-slate-600 hover:text-teal-700 transition-colors"
                    >
                      No material yet? Run a short survey instead
                    </Link>
                  </div>
                </div>
                <div className="hidden md:flex flex-col gap-2 w-56" aria-hidden>
                  {["Positioning deck.pdf", "Brand guidelines.pptx", "Customer interviews.docx"].map((name, i) => (
                    <div
                      key={name}
                      className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white/90 px-3 py-2.5 shadow-sm"
                      style={{ transform: `translateX(${i * 14}px) rotate(${i === 1 ? -1.5 : i === 2 ? 1 : 0}deg)` }}
                    >
                      <FileText className="h-4 w-4 text-teal-600 flex-shrink-0" />
                      <span className="text-xs font-medium text-slate-700 truncate">{name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ) : (
            <Card className="p-6 md:p-8 mb-8 bg-gradient-to-br from-teal-50 to-blue-50 border-teal-200">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-slate-900 mb-1">{isLoading ? "Loading..." : projectName}</h2>
                  {projectDescription && <p className="text-slate-600 mb-3">{projectDescription}</p>}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 max-w-xs bg-white/70 rounded-full h-2.5">
                      <div
                        className="h-2.5 rounded-full transition-all duration-500"
                        style={{ width: `${progressPct}%`, background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-slate-700">{completedCount}/4 steps</span>
                  </div>
                </div>
                {!isLoading && (
                  <Link href={next.href}>
                    <Button className="text-white" style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}>
                      {next.label}
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </Link>
                )}
              </div>
            </Card>
          )}

          {/* Step grid */}
          <div className="grid md:grid-cols-2 gap-6">
            {features.map((f, idx) => {
              const Icon = f.icon;
              const done = stages[f.key];
              return (
                <Link key={f.key} href={f.href}>
                  <Card className="p-6 h-full hover:shadow-lg transition-all cursor-pointer border-2 hover:-translate-y-0.5"
                    style={{ borderColor: done ? f.color : "#e2e8f0" }}>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <div className={`relative w-12 h-12 ${f.bg} rounded-lg flex items-center justify-center`}>
                          <Icon className={`h-6 w-6 ${f.text}`} />
                          <span className="absolute -top-1.5 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-600 tabular-nums">
                            {idx + 1}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900">{f.title}</h3>
                      </div>
                      {done ? (
                        <Badge className="bg-green-100 text-green-700 text-xs">
                          <CheckCircle className="h-3 w-3 mr-1" />In progress
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs text-slate-500">
                          <Circle className="h-3 w-3 mr-1" />Not started
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 mb-4">{f.description}</p>
                    <div className="flex items-center text-sm font-medium" style={{ color: f.color }}>
                      Open
                      <ArrowRight className="h-4 w-4 ml-1" />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
