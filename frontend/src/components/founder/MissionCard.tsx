"use client";

import { useRouter } from "next/navigation";
import type { Mission } from "@/lib/mock-pm-state";
import { StatusPill } from "@/components/badges/StatusPill";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn, formatRelativeTime } from "@/lib/utils";

function formatFutureRelative(iso: string): string {
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs <= 0) return formatRelativeTime(iso);
  const min = Math.round(diffMs / 60000);
  if (min < 60) return `${min}分後`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}時間後`;
  const day = Math.round(hr / 24);
  return `${day}日後`;
}

const PRIORITY_PILL: Record<
  Mission["priority"],
  { label: string; tone: "danger" | "warn" | "muted" }
> = {
  p0: { label: "P0", tone: "danger" },
  p1: { label: "P1", tone: "warn" },
  p2: { label: "P2", tone: "muted" },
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

const STATE_LABEL: Record<Mission["state"], string> = {
  running: "実行中",
  blocked: "ブロック中",
  done: "完了",
  paused: "一時停止",
};

function ownerLabel(owner: string): string {
  if (owner === "human_founder_001" || owner === "founder") return "人間";
  if (owner === "pm") return "PM";
  return owner.replace(/^clawops-/, "");
}

function agentLabel(agentId: string): string {
  return agentId.replace(/^clawops-/, "");
}

interface MissionCardProps {
  mission: Mission;
  isSelected: boolean;
}

export function MissionCard({ mission, isSelected }: MissionCardProps) {
  const router = useRouter();

  const humanStepCount = mission.plan.filter(
    (s) => s.owner === "human_founder_001" || s.owner === "founder",
  ).length;

  const priority = PRIORITY_PILL[mission.priority];

  const agentLabels = mission.agents
    .map(agentLabel)
    .join(", ");

  function handleOpenMission() {
    if (isSelected) {
      router.replace("/work");
    } else {
      router.replace(`/work?id=${mission.id}`);
    }
  }

  function handleAskPM() {
    router.push(`/pm?focus=${mission.id}`);
  }

  return (
    <Card
      className={cn(
        "transition-all duration-[200ms] ease-out border border-transparent",
        isSelected && "border-black/[0.12]",
      )}
    >
      <div className="px-5 pt-4 pb-4 space-y-2.5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-4">
          <p className="text-base font-semibold text-fg leading-snug">
            {mission.title}
          </p>
          <StatusPill tone={priority.tone} dot={false} className="shrink-0 mt-0.5">
            {priority.label}
          </StatusPill>
        </div>

        {/* Outcome */}
        <p className="text-[13px] text-fg-muted italic leading-snug">
          <span className="not-italic font-medium text-fg-subtle">成果: </span>
          {mission.outcome}
        </p>

        {/* Owner/agents chip strip */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-fg-muted">
          <span>
            <span className="text-fg-subtle">担当:</span>{" "}
            {ownerLabel(mission.owner)}
          </span>
          {mission.agents.length > 0 && (
            <>
              <span className="text-fg-subtle/40">·</span>
              <span>
                <span className="text-fg-subtle">エージェント:</span> {agentLabels}
              </span>
            </>
          )}
          {humanStepCount > 0 && (
            <>
              <span className="text-fg-subtle/40">·</span>
              <span className="text-amber-700">
                人間判断: {humanStepCount}件待ち
              </span>
            </>
          )}
        </div>

        {/* State row */}
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <StatusPill tone={STATE_TONE[mission.state]}>
            {STATE_LABEL[mission.state]}
          </StatusPill>
          {mission.blocker && (
            <span className="text-fg-muted">
              理由:{" "}
              <span className="text-amber-700">{mission.blocker.summary}</span>
            </span>
          )}
        </div>

        {/* Next checkpoint */}
        <p className="text-[12px] text-fg-muted">
          <span className="text-fg-subtle">次の確認:</span>{" "}
          {formatFutureRelative(mission.next_checkpoint_at)}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <Button variant="primary" size="sm" onClick={handleOpenMission}>
            {isSelected ? "閉じる" : "ミッションを開く"}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleAskPM}>
            PMに再計画させる
          </Button>
        </div>
      </div>
    </Card>
  );
}
