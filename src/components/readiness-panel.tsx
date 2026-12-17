"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2, Circle, ShieldCheck, Sparkles } from "lucide-react";
import type { Completeness, CompletenessStep } from "@/lib/research";

interface Props {
  completeness: Completeness;
  /** Analytics URL that auto-runs the first analysis. */
  analyseHref: string;
  /** Analytics URL without auto-run, used once an analysis already exists. */
  viewHref: string;
  hasExistingAnalysis: boolean;
  onGoTo?: (id: CompletenessStep["id"]) => void;
  /** Flush any pending edits (e.g. the brief autosave) before leaving the page. */
  onBeforeNavigate?: () => Promise<void>;
}

const LEVEL_LABEL: Record<CompletenessStep["level"], string> = {
  core: "Start here",
  recommended: "Recommended",
  optional: "Optional",
};

const NEXT_STEPS = ["Findings", "Strategy & positioning", "Message framework", "Copy"];

export function ReadinessPanel({
  completeness,
  analyseHref,
  viewHref,
  hasExistingAnalysis,
  onGoTo,
  onBeforeNavigate,
}: Props) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const { steps, percent, readyForAnalysis, headline, nextNudge } = completeness;
  const ctaHref = hasExistingAnalysis ? viewHref : analyseHref;

  const go = async () => {
    setLeaving(true);
    try {
      await onBeforeNavigate?.();
    } catch (err) {
      console.error("Couldn't save before continuing:", err);
    }
    router.push(ctaHref);
  };

  return (
    <Card className="p-5 border-slate-200 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 mb-2">Readiness</p>
      <h3 className="font-bold text-slate-900 leading-snug mb-3">{headline}</h3>

      {/* Signal meter */}
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-slate-500">Signal strength</span>
        <span className="font-semibold text-slate-700 tabular-nums">{percent}%</span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden mb-5">
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{ width: `${Math.max(percent, 3)}%`, background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}
        />
      </div>

      {/* Inputs */}
      <div className="space-y-1.5 mb-5">
        {steps.map((step) => (
          <button
            key={step.id}
            type="button"
            onClick={() => onGoTo?.(step.id)}
            className="w-full flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-50"
          >
            {step.done ? (
              <CheckCircle2 className="h-4 w-4 text-teal-600 mt-0.5 flex-shrink-0" />
            ) : (
              <Circle
                className={`h-4 w-4 mt-0.5 flex-shrink-0 ${step.level === "optional" ? "text-slate-200" : "text-slate-300"}`}
              />
            )}
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className={`text-sm font-medium truncate ${step.done ? "text-slate-900" : "text-slate-700"}`}>
                  {step.label}
                </span>
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wide flex-shrink-0 ${
                    step.level === "core"
                      ? "text-teal-700"
                      : step.level === "recommended"
                        ? "text-slate-500"
                        : "text-slate-400"
                  }`}
                >
                  {LEVEL_LABEL[step.level]}
                </span>
              </span>
              <span className="block text-xs text-slate-500 truncate">{step.detail}</span>
            </span>
          </button>
        ))}
      </div>

      {nextNudge && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <Sparkles className="h-3.5 w-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
          <span>{nextNudge}</span>
        </div>
      )}

      {/* Primary action */}
      {readyForAnalysis ? (
        <Button
          size="lg"
          onClick={go}
          disabled={leaving}
          className="w-full text-white shadow-md hover:shadow-lg transition-shadow"
          style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}
        >
          {leaving ? "Saving..." : hasExistingAnalysis ? "View findings & strategy" : "Analyse my material"}
          {!leaving && <ArrowRight className="h-4 w-4 ml-2" />}
        </Button>
      ) : (
        <Button size="lg" className="w-full" variant="outline" disabled>
          Add material to continue
        </Button>
      )}
      {hasExistingAnalysis && readyForAnalysis && (
        <p className="mt-2 text-center text-xs text-slate-500">
          Added something new? Use <span className="font-medium text-slate-700">Re-run analysis</span> on the next
          page.
        </p>
      )}

      {/* What happens next */}
      <div className="mt-5 pt-4 border-t border-slate-100">
        <p className="text-xs font-semibold text-slate-500 mb-2.5">What happens next</p>
        <ol className="space-y-1.5">
          {NEXT_STEPS.map((label, i) => (
            <li key={label} className="flex items-center gap-2.5 text-xs text-slate-600">
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-200 text-[10px] font-semibold text-slate-500 tabular-nums">
                {i + 1}
              </span>
              {label}
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
        <ShieldCheck className="h-3.5 w-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
        <span>Text is read in your browser. Files are stored privately in this project.</span>
      </div>
    </Card>
  );
}
