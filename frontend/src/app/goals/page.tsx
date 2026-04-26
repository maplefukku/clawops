"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus, Target } from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import {
  PageActions,
  PageHeader,
  PageSubtitle,
  PageTitle,
  Skeleton,
} from "@/components/ui";
import { useFounderHQ } from "@/hooks/useFounderHQ";
import { pmState } from "@/lib/mock-pm-state";
import { statusLabel } from "@/lib/product-state";

function statusTone(status: string) {
  if (["completed", "done", "verified", "accepted"].includes(status)) return "success";
  if (["active", "in_progress", "under_review", "ready"].includes(status)) return "running";
  if (["at_risk", "blocked", "needs_refinement", "needs_revision"].includes(status)) return "warn";
  if (["failed", "cancelled", "rejected"].includes(status)) return "danger";
  return "muted";
}

function formatDeadline(iso: string | null): string {
  if (!iso) return "期限なし";
  return new Date(iso).toLocaleDateString("ja-JP", {
    month: "numeric",
    day: "numeric",
  });
}

export default function GoalsPage() {
  const router = useRouter();
  const { data, isLoading } = useFounderHQ();
  const state = data ?? pmState;
  const goals = state.domainGoals;
  const activeGoalId = state.activeGoalId;
  const hasActiveGoal = Boolean(
    activeGoalId && goals.some((goal) => goal.goal_id === activeGoalId),
  );

  useEffect(() => {
    if (!isLoading && !hasActiveGoal) router.replace("/goals/new");
  }, [hasActiveGoal, isLoading, router]);

  if (isLoading && goals.length === 0) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-4">
        <Skeleton className="h-8 w-48 rounded" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  if (!hasActiveGoal) {
    return (
      <div className="mx-auto w-full max-w-2xl">
        <div className="surface-2 rounded-lg p-5 ring-1 ring-black/[0.08]">
          <div className="flex items-start gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-md bg-black/[0.04] text-fg-muted">
              <Target size={17} aria-hidden />
            </div>
            <div>
              <h1 className="text-[18px] font-semibold text-fg">最初の目標を定義
              </h1>
              <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">PMに意図、制約、人間、権限、期限、品質基準を渡すところから始めます。
              </p>
              <Link
                href="/goals/new"
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--color-brand)] px-3 text-[13px] font-medium text-white hover:bg-neutral-700"
              >
                <Plus size={14} aria-hidden />新しい目標
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader>
        <div>
          <PageTitle>目標</PageTitle>
          <PageSubtitle>PMは目標の意図、制約、品質ゲート、人間判断が必要な項目から作業します。
          </PageSubtitle>
        </div>
        <PageActions>
          <Link
            href="/goals/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--color-brand)] px-3 text-[13px] font-medium text-white hover:bg-neutral-700"
          >
            <Plus size={14} aria-hidden />新しい目標
          </Link>
        </PageActions>
      </PageHeader>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {goals.map((goal) => {
          const missions = state.goalMissions.filter(
            (mission) => mission.goal_id === goal.goal_id,
          );
          const assignments = state.domainAssignments.filter(
            (assignment) => assignment.goal_id === goal.goal_id,
          );
          const decisions = state.goalInbox.filter(
            (item) => item.goal_id === goal.goal_id && item.status === "pending",
          );
          const doneAssignments = assignments.filter(
            (assignment) => assignment.status === "done",
          ).length;
          const progress =
            assignments.length === 0
              ? 0
              : Math.round((doneAssignments / assignments.length) * 100);

          return (
            <Link
              key={goal.goal_id}
              href={`/goals/${goal.goal_id}`}
              className="surface-2 block rounded-lg p-4 ring-1 ring-black/[0.08] transition-colors hover:bg-black/[0.04] hover:ring-black/[0.14]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <StatusPill tone={statusTone(goal.status)} dot>
                      {statusLabel(goal.status)}
                    </StatusPill>
                    {goal.goal_id === activeGoalId && (
                      <StatusPill tone="info" dot={false}>
                        アクティブ
                      </StatusPill>
                    )}
                    <span className="text-[11px] text-fg-muted">期限 {formatDeadline(goal.target_end_at)}
                    </span>
                  </div>
                  <h2 className="text-[16px] font-semibold leading-snug text-fg">
                    {goal.title}
                  </h2>
                  <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-fg-muted">
                    {goal.desired_outcome}
                  </p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-fg-subtle" aria-hidden />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-[12px]">
                <div>
                  <p className="text-fg-subtle">進捗</p>
                  <p className="mt-0.5 font-medium text-fg">{progress}%</p>
                </div>
                <div>
                  <p className="text-fg-subtle">ミッション</p>
                  <p className="mt-0.5 font-medium text-fg">
                    {missions.length}件 ·{" "}
                    ブロック中 {missions.filter((mission) => mission.status === "blocked").length}件
                  </p>
                </div>
                <div>
                  <p className="text-fg-subtle">判断</p>
                  <p className="mt-0.5 truncate font-medium text-fg">
                    未対応 {decisions.length}件
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
