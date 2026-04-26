"use client";

import type { Mission } from "@/lib/mock-pm-state";
import { StatusPill } from "@/components/badges/StatusPill";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

type PlanStep = Mission["plan"][number];
type StepState = PlanStep["state"];

const STEP_TONE: Record<StepState, "muted" | "running" | "warn" | "success"> = {
  pending: "muted",
  running: "running",
  waiting: "warn",
  done: "success",
};

const STATE_TONE: Record<
  Mission["state"],
  "running" | "warn" | "success" | "muted"
> = {
  running: "running",
  blocked: "warn",
  done: "success",
  paused: "muted",
};

const STEP_LABEL: Record<StepState, string> = {
  pending: "未着手",
  running: "実行中",
  waiting: "待機中",
  done: "完了",
};

const STATE_LABEL: Record<Mission["state"], string> = {
  running: "実行中",
  blocked: "ブロック中",
  done: "完了",
  paused: "一時停止",
};

function ownerChip(owner: string): { label: string; accent: boolean } {
  if (owner === "human_founder_001" || owner === "founder") {
    return { label: "人間", accent: true };
  }
  if (owner === "pm") return { label: "PM", accent: false };
  return { label: owner.replace(/^clawops-/, ""), accent: false };
}

function formatDueTime(iso: string): string {
  const d = new Date(iso);
  const diffMs = d.getTime() - Date.now();
  if (diffMs < 0) return "期限超過";
  const min = Math.round(diffMs / 60000);
  if (min < 60) return `${min}分後`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}時間後`;
  return d.toLocaleDateString("ja-JP", { month: "short", day: "numeric" });
}

function stepIndexMap(plan: Mission["plan"]): Record<string, number> {
  const map: Record<string, number> = {};
  plan.forEach((s, i) => {
    map[s.id] = i + 1;
  });
  return map;
}

interface MissionDetailProps {
  mission: Mission;
}

export function MissionDetail({ mission }: MissionDetailProps) {
  const idxMap = stepIndexMap(mission.plan);

  return (
    <Card className="transition-all duration-[200ms] ease-out">
      <div className="px-5 pt-4 pb-1">
        {/* Header */}
        <div className="flex flex-wrap items-start gap-3 mb-1">
          <p className="text-lg font-semibold text-fg leading-snug">
            {mission.title}
          </p>
          <StatusPill tone={STATE_TONE[mission.state]}>
            {STATE_LABEL[mission.state]}
          </StatusPill>
        </div>
        <p className="text-[13px] text-fg-muted italic mb-4">
          {mission.outcome}
        </p>

        {/* Plan steps */}
        <p className="text-[12px] font-medium text-fg-subtle mb-2">
          計画 · {mission.plan.length}ステップ
        </p>

        <ol className="divide-y divide-black/[0.06]">
          {mission.plan.map((step, i) => {
            const chip = ownerChip(step.owner);
            const deps = step.depends_on ?? [];

            return (
              <li key={step.id} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 gap-y-2 py-3 text-[13px] sm:flex sm:items-center sm:gap-3">
                {/* Number */}
                <span className="w-5 shrink-0 text-right text-fg-subtle font-mono text-[11px]">
                  {i + 1}
                </span>

                {/* Title */}
                <span
                  className={cn(
                    "min-w-0 flex-1 text-fg leading-snug",
                    step.state === "done" && "text-fg-muted line-through",
                  )}
                >
                  {step.title}
                </span>

                <div className="col-start-2 flex flex-wrap items-center gap-1.5 sm:contents">
                  {/* Dep hint */}
                  {deps.length > 0 && (
                    <span className="shrink-0 text-[11px] text-fg-subtle">
                      #{deps.map((d) => idxMap[d] ?? "?").join(", #")}の後
                    </span>
                  )}

                  {/* Owner chip */}
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                      chip.accent
                        ? "bg-amber-500/10 text-amber-700 ring-amber-500/25"
                        : "bg-zinc-500/10 text-zinc-700 ring-zinc-500/20",
                    )}
                  >
                    {chip.label}
                  </span>

                  {/* State pill */}
                  <StatusPill tone={STEP_TONE[step.state]} dot={step.state === "running"}>
                    {STEP_LABEL[step.state]}
                  </StatusPill>

                  {/* Due time */}
                  {step.due_at && (
                    <span className="shrink-0 text-[11px] text-fg-muted tabular-nums sm:w-16 sm:text-right">
                      {formatDueTime(step.due_at)}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </Card>
  );
}
