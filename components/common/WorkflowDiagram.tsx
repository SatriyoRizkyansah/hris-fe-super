"use client";

import { useState, type ComponentType } from "react";
import type { LucideProps } from "lucide-react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/Button";

export type WorkflowColor = "sky" | "violet" | "amber" | "indigo" | "emerald";
export type WorkflowIcon = ComponentType<LucideProps>;
export type WorkflowStage = {
  title: string;
  owner: string;
  icon: WorkflowIcon;
  color: WorkflowColor;
  summary: string;
  result: string;
  next: string;
};
export type WorkflowAction = { label: string; onClick?: () => void; href?: string };

const tones = {
  sky: { icon: "bg-sky-100 text-sky-700", selected: "border-sky-300 bg-sky-50", detail: "border-sky-200 bg-sky-50/70", text: "text-sky-800" },
  violet: { icon: "bg-violet-100 text-violet-700", selected: "border-violet-300 bg-violet-50", detail: "border-violet-200 bg-violet-50/70", text: "text-violet-800" },
  amber: { icon: "bg-amber-100 text-amber-800", selected: "border-amber-300 bg-amber-50", detail: "border-amber-200 bg-amber-50/70", text: "text-amber-900" },
  indigo: { icon: "bg-indigo-100 text-indigo-700", selected: "border-indigo-300 bg-indigo-50", detail: "border-indigo-200 bg-indigo-50/70", text: "text-indigo-800" },
  emerald: { icon: "bg-emerald-100 text-emerald-700", selected: "border-emerald-300 bg-emerald-50", detail: "border-emerald-200 bg-emerald-50/70", text: "text-emerald-800" },
} as const;

export function WorkflowDiagram({ title, description, stages, actions, footerNote, compact = false, compactGridClassName, initialActiveStage = 0 }: {
  title: string;
  description: string;
  stages: WorkflowStage[];
  actions: (WorkflowAction | undefined)[];
  footerNote?: string;
  compact?: boolean;
  compactGridClassName?: string;
  initialActiveStage?: number;
}) {
  const selectedInitialStage = Math.min(
    Math.max(initialActiveStage, 0),
    stages.length - 1,
  );
  const [activeStage, setActiveStage] = useState(selectedInitialStage);
  const stage = stages[activeStage];
  const Icon = stage.icon;
  const tone = tones[stage.color];

  return (
    <Card className="overflow-hidden border-slate-200 shadow-none">
      <CardHeader className="gap-1 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-slate-600">{stages.length} tahap</span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <ol
          className={`grid gap-2 ${compact ? (compactGridClassName ?? "grid-cols-2 sm:grid-cols-4 2xl:grid-cols-8") : ""}`}
          style={!compact ? { gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` } : undefined}
          aria-label={title}
        >
          {stages.map((item, index) => {
            const StepIcon = item.icon;
            const stepTone = tones[item.color];
            const selected = activeStage === index;
            const action = actions[index];
            return (
              <li key={item.title} className="relative min-w-0">
                <div className={`flex min-w-0 flex-col rounded-xl border transition-colors ${compact ? "h-[168px] p-2" : "h-[192px] p-2.5"} ${selected ? stepTone.selected : "border-slate-200 bg-white"}`}>
                  <button type="button" aria-pressed={selected} onClick={() => setActiveStage(index)} className="flex min-h-0 w-full flex-1 flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400">
                    <span className="flex w-full items-center justify-between">
                      <span className={`flex items-center justify-center rounded-lg ${compact ? "size-7" : "size-8"} ${stepTone.icon}`}><StepIcon size={compact ? 14 : 16} /></span>
                      <span className={`flex items-center justify-center rounded-full font-semibold ${compact ? "size-5 text-[10px]" : "size-6 text-xs"} ${selected ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500"}`}>{index + 1}</span>
                    </span>
                    <span className={`mt-1 flex min-w-0 items-center truncate font-semibold uppercase tracking-[0.08em] ${compact ? "h-4 text-[9px] leading-3" : "h-5 text-[10px] leading-3 tracking-[0.1em]"} ${stepTone.text}`} title={item.owner}>{item.owner}</span>
                    <span className={`line-clamp-2 font-semibold text-slate-900 ${compact ? "h-8 text-[13px] leading-4" : "h-10 text-sm leading-5"}`}>{item.title}</span>
                    <span className={`mt-1 line-clamp-2 leading-4 text-slate-500 ${compact ? "h-8 text-[11px]" : "h-8 text-xs"}`}>{item.summary}</span>
                  </button>
                  {action && <WorkflowActionButton action={action} compact={compact} />}
                </div>
                {!compact && index < stages.length - 1 && <ArrowRight aria-hidden="true" size={17} className="absolute -right-2.5 top-1/2 z-10 hidden -translate-y-1/2 text-slate-300 2xl:block" />}
              </li>
            );
          })}
        </ol>

        <div className={`grid gap-3 rounded-xl border p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center ${tone.detail}`} aria-live="polite">
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${tone.icon}`}><Icon size={20} /></span>
          <div className="min-w-0 sm:col-start-2 sm:row-start-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-slate-950">Tahap {activeStage + 1}: {stage.title}</p>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">{stage.owner}</span>
            </div>
            <p className="mt-1 text-sm leading-5 text-slate-700">{stage.next}</p>
          </div>
          <div className="max-w-[17rem] rounded-lg border border-white/80 bg-white/80 px-3 py-2 sm:col-start-3 sm:row-start-1 sm:justify-self-end">
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Status / hasil</p>
            <p className="mt-1 break-words text-xs font-semibold text-slate-800">{stage.result}</p>
          </div>
        </div>
        {footerNote && <p className="border-t border-slate-100 pt-3 text-xs leading-5 text-muted-foreground">{footerNote}</p>}
      </CardContent>
    </Card>
  );
}

function WorkflowActionButton({ action, compact = false }: { action: WorkflowAction; compact?: boolean }) {
  const className = `mt-1.5 inline-flex w-full min-w-0 items-center justify-between rounded-md border-t border-slate-200/70 px-1 pt-1.5 text-left transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${compact ? "h-7 text-[11px]" : "h-8 text-xs"}`;
  if (action.href) {
    return <Link href={action.href} className={className}>
      <span className="truncate">{action.label}</span><ArrowRight size={14} className="shrink-0" />
    </Link>;
  }
  return <Button size="sm" variant="ghost" className={className} onClick={action.onClick}>
    <span className="truncate">{action.label}</span><ArrowRight size={14} className="shrink-0" />
  </Button>;
}
