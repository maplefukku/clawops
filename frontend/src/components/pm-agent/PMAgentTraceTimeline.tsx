"use client";

import { Clock3 } from "lucide-react";
import { StatusPill, type StatusTone } from "@/components/badges/StatusPill";
import {
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  EmptyState,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import type {
  PMAgentLoopStep,
  PMAgentStepStatus,
  PMAgentTrace,
} from "@/lib/pm-agent/types";

const STEP_DOT: Record<PMAgentStepStatus, string> = {
  ok: "bg-emerald-500",
  warn: "bg-amber-500",
  blocked: "bg-red-500",
  error: "bg-red-600",
};

function stepTone(status: PMAgentStepStatus): StatusTone {
  if (status === "ok") return "success";
  if (status === "warn") return "warn";
  return "danger";
}

function formatTime(iso: string | null): string {
  if (!iso) return "実行中";
  return new Date(iso).toLocaleTimeString("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatTraceStatus(status: string): string {
  const labels: Record<string, string> = {
    running: "実行中",
    execute_allowed_step: "許可済みステップ実行",
    human_review_required: "人間レビューが必要",
    blocked: "ブロック済み",
  };
  return labels[status] ?? status;
}

function formatStepStatus(status: PMAgentStepStatus): string {
  const labels: Record<PMAgentStepStatus, string> = {
    ok: "正常",
    warn: "警告",
    blocked: "ブロック済み",
    error: "エラー",
  };
  return labels[status];
}

function formatStepName(step: string): string {
  const labels: Record<string, string> = {
    understand_goal: "目標確認",
    build_context: "コンテキスト構築",
    evaluate_guardrails: "ガードレール評価",
    select_handoff: "引き継ぎ先選択",
    plan_next_action: "次アクション計画",
    human_review_required: "人間レビュー境界",
    execute_allowed_step: "許可済みステップ実行",
    produce_report: "レポート作成",
  };
  return labels[step] ?? step;
}

function JsonOutput({ value }: { value: unknown }) {
  if (value === undefined || value === null) return null;
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-[11px] font-medium text-fg-subtle">
        出力
      </summary>
      <pre className="mt-2 max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-md bg-black/[0.035] p-2 font-mono text-[10.5px] leading-relaxed text-fg-muted">
        {JSON.stringify(value, null, 2)}
      </pre>
    </details>
  );
}

export function PMAgentTraceTimeline({
  trace,
  fallbackSteps,
  loading,
}: {
  trace?: PMAgentTrace | null;
  fallbackSteps?: PMAgentLoopStep[];
  loading?: boolean;
}) {
  const steps = trace?.steps ?? fallbackSteps ?? [];

  return (
    <Card>
      <CardHeader className="items-start">
        <div className="min-w-0">
          <CardTitle>トレースタイムライン</CardTitle>
          <p className="mt-1.5 break-all font-mono text-[11px] text-fg-subtle">
            {trace?.trace_id ?? "最新実行ステップ"}
          </p>
        </div>
        {trace ? (
          <StatusPill
            tone={trace.status === "running" ? "running" : "neutral"}
            className="max-w-full break-all whitespace-normal"
          >
            {formatTraceStatus(trace.status)}
          </StatusPill>
        ) : null}
      </CardHeader>
      <CardBody>
        {steps.length === 0 ? (
          <EmptyState
            icon={Clock3}
            title={loading ? "トレースを読み込み中" : "トレースイベントはありません"}
            description="PMエージェントを実行するとタイムラインが表示されます。"
            className="py-10"
          />
        ) : (
          <div className="relative">
            <div
              className="absolute bottom-4 left-[15px] top-4 w-px bg-black/[0.07]"
              aria-hidden
            />
            <div className="space-y-3">
              {steps.map((step, index) => (
                <div
                  key={`${step.step}-${step.started_at}-${index}`}
                  className="flex gap-4"
                >
                  <div className="relative flex w-8 shrink-0 flex-col items-center">
                    <span
                      className={cn(
                        "z-10 mt-3.5 size-2 rounded-full ring-2 ring-[var(--color-bg)]",
                        STEP_DOT[step.status],
                      )}
                    />
                  </div>
                  <div className="min-w-0 flex-1 pb-3">
                    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <StatusPill tone={stepTone(step.status)} dot={false}>
                          {formatStepStatus(step.status)}
                        </StatusPill>
                        <span className="break-all font-mono text-[11.5px] text-fg">
                          {formatStepName(step.step)}
                        </span>
                        <span className="ml-auto shrink-0 whitespace-nowrap font-mono text-[11px] text-fg-subtle">
                          {formatTime(step.ended_at)}
                        </span>
                      </div>
                      <p className="text-[12.5px] leading-relaxed text-fg-muted">
                        {step.summary}
                      </p>
                      <JsonOutput value={step.output} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
