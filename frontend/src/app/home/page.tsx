"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Target } from "lucide-react";
import { RelativeTime, Skeleton } from "@/components/ui";
import { TodayDecisionCard } from "@/components/founder/TodayDecisionCard";
import { RunningWithoutYou } from "@/components/founder/RunningWithoutYou";
import { useDecideFounderInboxItem, useFounderHQ } from "@/hooks/useFounderHQ";
import {
  getActiveGoal,
  goalProgress,
  pickHumanDecision,
} from "@/lib/product-state";
import type { InboxDecisionAction } from "@/lib/mock-pm-state";

function HomePageLoading() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <div className="space-y-3">
        <Skeleton className="h-5 w-40 rounded" />
        <Skeleton className="h-8 w-full max-w-[520px] rounded" />
        <Skeleton className="h-24 w-full rounded-lg" />
      </div>
      <Skeleton className="h-[260px] w-full rounded-lg" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-32 rounded" />
        <Skeleton className="h-4 w-full rounded" />
        <Skeleton className="h-4 w-4/5 rounded" />
      </div>
    </div>
  );
}

function HomeNoGoal() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/goals/new");
  }, [router]);

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="rounded-lg border border-black/[0.08] bg-white px-5 py-5">
        <div className="flex items-start gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-md bg-black/[0.04] text-fg-muted">
            <Target size={17} aria-hidden />
          </div>
          <div className="min-w-0">
            <h1 className="text-[18px] font-semibold text-fg">まず目標を定義</h1>
            <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
              PMに望む成果を伝えると、作業に分解します。
            </p>
            <Link
              href="/goals/new"
              className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-brand)] px-3 text-[13px] font-medium text-white hover:bg-neutral-700"
            >
              目標を作成
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { data, isLoading } = useFounderHQ();
  const decideInboxItem = useDecideFounderInboxItem();
  const [hiddenDecisionIds, setHiddenDecisionIds] = useState<string[]>([]);

  const activeGoal = useMemo(() => getActiveGoal(data), [data]);
  const visibleState = useMemo(() => {
    if (!data) return null;
    return {
      ...data,
      inbox: data.inbox.filter((item) => !hiddenDecisionIds.includes(item.id)),
    };
  }, [data, hiddenDecisionIds]);
  const topDecision = useMemo(
    () => pickHumanDecision(visibleState),
    [visibleState],
  );
  const blockedMission = useMemo(() => {
    if (!data || !topDecision?.mission_id) return undefined;
    return data.missions.find((mission) => mission.id === topDecision.mission_id);
  }, [data, topDecision]);
  const progress = useMemo(
    () => goalProgress(data, activeGoal?.id),
    [activeGoal?.id, data],
  );

  if (isLoading || !data) return <HomePageLoading />;
  if (!activeGoal) return <HomeNoGoal />;

  async function handleDecision(selectedOptionId: InboxDecisionAction | null) {
    if (!topDecision) return;
    const id = topDecision.id;
    setHiddenDecisionIds((current) => [...current, id]);
    try {
      await decideInboxItem.mutateAsync({ id, selectedOptionId });
    } catch {
      setHiddenDecisionIds((current) => current.filter((itemId) => itemId !== id));
    }
  }

  function handleLater() {
    if (!topDecision) return;
    setHiddenDecisionIds((current) =>
      current.includes(topDecision.id) ? current : [...current, topDecision.id],
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-10">
      <section className="space-y-4">
        <div className="space-y-2">
          <p className="text-[12px] font-medium text-fg-subtle">現在の目標</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-[24px] font-semibold leading-tight text-fg sm:text-[28px]">
                {activeGoal.title}
              </h1>
              <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-fg-muted">
                {activeGoal.desired_outcome}
              </p>
            </div>
            <Link
              href={`/goals/${activeGoal.id}`}
              className="inline-flex h-8 items-center gap-1.5 text-[12px] font-medium text-fg-muted transition-colors hover:text-fg"
            >
              目標を開く
              <ArrowRight size={13} aria-hidden />
            </Link>
          </div>
        </div>

        <GoalProgressVisual
          percent={progress.percent}
          targetEndAt={activeGoal.target_end_at}
        />
      </section>

      {topDecision ? (
        <TodayDecisionCard
          item={topDecision}
          blockedMission={blockedMission}
          pending={decideInboxItem.isPending}
          onDecide={handleDecision}
          onLater={handleLater}
        />
      ) : (
        <section className="rounded-lg border border-black/[0.08] bg-white px-4 py-5 sm:px-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-emerald-50 ring-1 ring-emerald-100">
              <span className="size-3 rounded-full bg-emerald-600" aria-hidden />
            </span>
            <div>
              <p className="text-[12px] font-medium text-fg-subtle">今日</p>
              <h2 className="mt-1 text-[20px] font-semibold leading-tight text-fg">
                今すぐ対応が必要なものはありません。
              </h2>
            </div>
          </div>
          <p className="mt-4 max-w-xl text-[13px] leading-relaxed text-fg-muted">
            成果に影響する人間判断が必要なときだけ、PMがここに作業を戻します。
          </p>
        </section>
      )}

      <RunningWithoutYou items={data.runningWithoutYou} />
    </div>
  );
}

function GoalProgressVisual({
  percent,
  targetEndAt,
}: {
  percent: number;
  targetEndAt: string;
}) {
  const clamped = Math.min(100, Math.max(0, percent));
  const markers = [0, 25, 50, 75, 100];

  return (
    <div className="rounded-lg border border-black/[0.06] bg-white px-4 py-4">
      <div className="relative h-3 overflow-hidden rounded-full bg-black/[0.06]">
        <div
          className="h-full rounded-full bg-[var(--color-brand)] transition-[width]"
          style={{ width: `${clamped}%` }}
        />
        <span className="sr-only">{clamped}% 完了</span>
      </div>

      <div className="mt-3 flex items-center justify-between" aria-hidden>
        {markers.map((marker) => {
          const reached = clamped >= marker;
          return (
            <span
              key={marker}
              className={
                reached
                  ? "size-2.5 rounded-full bg-[var(--color-brand)]"
                  : "size-2.5 rounded-full bg-black/[0.10]"
              }
            />
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 text-[12px] text-fg-muted">
        <span className="inline-flex items-center gap-2">
          <span className="size-2 rounded-full bg-[var(--color-brand)]" aria-hidden />
          進行中
        </span>
        <span>
          期限 <RelativeTime iso={targetEndAt} fallback="-" />
        </span>
      </div>
    </div>
  );
}
