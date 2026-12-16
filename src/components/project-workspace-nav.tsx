"use client";

import React from "react";
import Link from "next/link";
import { Home } from "lucide-react";

export type WorkspaceSection =
  | "overview"
  | "research"
  | "analytics"
  | "frameworks"
  | "copy";

interface WorkspaceNavProps {
  projectId: string;
  active: WorkspaceSection;
}

// Upload-first flow: bring material -> approve strategy -> framework -> copy
const steps = [
  { id: "research", step: 1, name: "Your material", href: "/research", color: "#1DD1A1" },
  { id: "analytics", step: 2, name: "Findings & strategy", href: "/analytics", color: "#17A2B8" },
  { id: "frameworks", step: 3, name: "Message framework", href: "/message-grid", color: "#1E6EEB" },
  { id: "copy", step: 4, name: "Copy & content", href: "/copy-engine", color: "#2563EB" },
] as const;

export function ProjectWorkspaceNav({ projectId, active }: WorkspaceNavProps) {
  const overviewActive = active === "overview";

  return (
    <div className="border-b border-slate-200 mb-8">
      <nav className="flex items-center gap-1 overflow-x-auto -mb-px">
        <Link
          href={`/project/${projectId}`}
          className={`flex items-center gap-2 whitespace-nowrap px-3 py-3 text-sm font-medium transition-all border-b-2 ${
            overviewActive
              ? "text-slate-900"
              : "text-slate-500 border-transparent hover:text-slate-800 hover:border-slate-200"
          }`}
          style={overviewActive ? { borderBottomColor: "#1DD1A1" } : undefined}
          aria-label="Project overview"
        >
          <Home
            className="h-4 w-4"
            style={{ color: overviewActive ? "#1DD1A1" : undefined }}
          />
          <span className="hidden sm:inline">Overview</span>
        </Link>

        <span
          className="mx-1 h-4 w-px bg-slate-200 flex-shrink-0"
          aria-hidden
        />

        {steps.map((step) => {
          const isActive = step.id === active;

          return (
            <Link
              key={step.id}
              href={`/project/${projectId}${step.href}`}
              className={`group flex items-center gap-2 whitespace-nowrap px-3 py-3 text-sm font-medium transition-all border-b-2 ${
                isActive
                  ? "text-slate-900"
                  : "text-slate-500 border-transparent hover:text-slate-800 hover:border-slate-200"
              }`}
              style={isActive ? { borderBottomColor: step.color } : undefined}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums transition-colors ${
                  isActive
                    ? "text-white"
                    : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
                }`}
                style={isActive ? { background: step.color } : undefined}
              >
                {step.step}
              </span>
              {step.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
