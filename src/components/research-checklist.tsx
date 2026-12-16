"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Circle, ArrowRight, Sparkles } from "lucide-react";
import type { Completeness } from "@/lib/research";

interface Props {
  completeness: Completeness;
  /** Jump the user straight to the input they're missing. */
  onGoTo?: (id: "documents" | "surveys" | "brief") => void;
  /** Optional CTA shown once there's enough material to analyse. */
  analyseHref?: string;
}

export function ResearchChecklist({ completeness, onGoTo, analyseHref }: Props) {
  const { steps, completed, total, percent, headline, readyForAnalysis } = completeness;

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <Card className="p-5 mb-6 border-slate-200">
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        {/* Progress ring */}
        <div className="relative w-[68px] h-[68px] flex-shrink-0">
          <svg className="w-[68px] h-[68px] -rotate-90" viewBox="0 0 68 68">
            <circle cx="34" cy="34" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="6" />
            <circle
              cx="34"
              cy="34"
              r={radius}
              fill="none"
              stroke="url(#checklistGradient)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 600ms ease" }}
            />
            <defs>
              <linearGradient id="checklistGradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1DD1A1" />
                <stop offset="100%" stopColor="#2563EB" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-bold text-slate-900">
              {completed}/{total}
            </span>
          </div>
        </div>

        {/* Headline + steps */}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-slate-900 mb-0.5">Research completeness</h3>
          <p className="text-sm text-slate-600 mb-3">{headline}</p>

          <div className="grid sm:grid-cols-3 gap-2">
            {steps.map((step) => (
              <button
                key={step.id}
                type="button"
                onClick={() => onGoTo?.(step.id)}
                className={`text-left rounded-lg border px-3 py-2 transition-colors ${
                  step.done
                    ? "border-teal-200 bg-teal-50/60 hover:bg-teal-50"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4 text-teal-600 flex-shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-300 flex-shrink-0" />
                  )}
                  <span
                    className={`text-sm font-semibold truncate ${
                      step.done ? "text-slate-900" : "text-slate-600"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                <p className="text-xs text-slate-500 pl-[22px] truncate">{step.detail}</p>
              </button>
            ))}
          </div>

          {/* Nudge for the first missing input */}
          {completed < total && (
            <div className="mt-3 flex items-start gap-2 text-xs text-slate-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              <Sparkles className="h-3.5 w-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
              <span>
                <strong className="text-amber-900">Next: </strong>
                {steps.find((s) => !s.done)?.nudge}
              </span>
            </div>
          )}

          {completed === total && analyseHref && (
            <div className="mt-3">
              <a href={analyseHref}>
                <Button
                  size="sm"
                  className="text-white"
                  style={{ background: "linear-gradient(90deg, #1DD1A1 0%, #2563EB 100%)" }}
                >
                  Analyse this research
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              </a>
            </div>
          )}

          {completed < total && readyForAnalysis && analyseHref && (
            <p className="mt-2 text-xs text-slate-500">
              You already have enough to run an analysis —{" "}
              <a href={analyseHref} className="text-teal-600 font-medium hover:underline">
                go to Analytics
              </a>
              .
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
