"use client";

import { useRouter } from "next/navigation";
import type { Mission } from "@/lib/mock-pm-state";
import { StatusPill } from "@/components/badges/StatusPill";
import { cn } from "@/lib/utils";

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

interface MissionListItemProps {
  mission: Mission;
  isSelected: boolean;
}

export function MissionListItem({ mission, isSelected }: MissionListItemProps) {
  const router = useRouter();
  const priority = PRIORITY_PILL[mission.priority];

  const humanStepCount = mission.plan.filter(
    (s) => s.owner === "human_founder_001" || s.owner === "founder",
  ).length;

  return (
    <button
      onClick={() => router.replace(`/work?id=${mission.id}`)}
      className={cn(
        "surface w-full rounded-lg px-3 py-3 text-left transition-colors duration-150",
        isSelected
          ? "border-[var(--color-border-strong)] bg-black/[0.04]"
          : "hover:border-[var(--color-border-strong)] hover:bg-black/[0.02]",
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <p className="text-[13px] font-medium text-fg leading-snug">
          {mission.title}
        </p>
        <StatusPill tone={priority.tone} dot={false} className="shrink-0">
          {priority.label}
        </StatusPill>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <StatusPill tone={STATE_TONE[mission.state]}>
          {STATE_LABEL[mission.state]}
        </StatusPill>
        {humanStepCount > 0 && (
          <span className="text-[11px] text-amber-700">
            人間判断 {humanStepCount}件
          </span>
        )}
      </div>
    </button>
  );
}
