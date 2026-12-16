"use client";

import React from "react";
import Link from "next/link";
import { Users, BarChart3, Grid3X3, MessageSquare, Home } from "lucide-react";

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

const sections = [
  { id: "overview", name: "Overview", icon: Home, href: "", color: "#1DD1A1" },
  { id: "research", name: "Research", icon: Users, href: "/research", color: "#1DD1A1" },
  { id: "analytics", name: "Analytics & Strategy", icon: BarChart3, href: "/analytics", color: "#17A2B8" },
  { id: "frameworks", name: "Message Frameworks", icon: Grid3X3, href: "/message-grid", color: "#1E6EEB" },
  { id: "copy", name: "Copy & Content", icon: MessageSquare, href: "/copy-engine", color: "#2563EB" },
] as const;

export function ProjectWorkspaceNav({ projectId, active }: WorkspaceNavProps) {
  return (
    <div className="border-b border-slate-200 mb-8">
      <nav className="flex items-center gap-1 overflow-x-auto -mb-px">
        {sections.map((section) => {
          const isActive = section.id === active;
          const Icon = section.icon;
          return (
            <Link
              key={section.id}
              href={`/project/${projectId}${section.href}`}
              className={`flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-medium transition-all border-b-2 ${
                isActive
                  ? "text-slate-900"
                  : "text-slate-500 border-transparent hover:text-slate-800 hover:border-slate-200"
              }`}
              style={isActive ? { borderBottomColor: section.color } : undefined}
            >
              <Icon
                className="h-4 w-4"
                style={{ color: isActive ? section.color : undefined }}
              />
              {section.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
