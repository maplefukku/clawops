"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Target } from "lucide-react";
import { Skeleton } from "@/components/ui";
import { TodayDecisionCard } from "@/components/founder/TodayDecisionCard";
import { PMBrief } from "@/components/founder/PMBrief";
import { RunningWithoutYou } from "@/components/founder/RunningWithoutYou";
import { useFounderHQ, useFounderBriefing } from "@/hooks/useFounderHQ";
import { StatusPill } from "@/components/badges/StatusPill";
import {
  getActiveGoal,
  goalProgress,
  pickHumanDecision,
  statusTone,
} from "@/lib/product-state";

function HomePageLoading() {
  return (
    <div className="w-full max-w-3xl space-y-7 sm:space-y-8">
      <Skeleton className="h-8 w-full max-w-[320px] rounded" />
      <div className="space-y-3">
        <Skeleton className="h-6 w-full max-w-[480px] rounded" />
        <Skeleton className="h-4 w-full max-w-[260px] rounded" />
        <Skeleton className="h-4 w-full max-w-[200px] rounded" />
        <div className="flex flex-wrap gap-2 pt-1">
          <Skeleton className="h-9 w-32 rounded-md" />
          <Skeleton className="h-9 w-24 rounded-md" />
          <Skeleton className="h-9 w-24 rounded-md" />
        </div>
      </div>
      <Skeleton className="h-px w-full" />
      <div className="space-y-3">
        <Skeleton className="h-4 w-28 rounded" />
        <Skeleton className="h-3.5 w-full rounded" />
        <Skeleton className="h-3.5 w-4/5 rounded" />
        <Skeleton className="h-3.5 w-3/5 rounded" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-4 w-28 rounded" />
        <Skeleton className="h-3.5 w-full rounded" />
        <Skeleton className="h-3.5 w-4/5 rounded" />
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
      <div className="surface rounded-lg px-5 py-5">
        <div className="flex items-start gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-md bg-black/[0.04] text-fg-muted">
            <Target size={17} aria-hidden />
          </div>
          <div className="min-w-0">
            <h1 className="text-[18px] font-semibold text-fg">
              Define a goal to start the PM OS
            </h1>
            <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
              ClawOps starts from intent, constraints, people, permission boundaries, and quality criteria.
            </p>
            <Link
              href="/goals/new"
              className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-brand)] px-3 text-[13px] font-medium text-white hover:bg-neutral-700"
            >
              Create goal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { data, isLoading } = useFounderHQ();
  const briefing = useFounderBriefing();

  const activeGoal = useMemo(() => getActiveGoal(data), [data]);
  const topDecision = useMemo(
    () => (data ? pickHumanDecision(data) : null),
    [data],
  );
  const blockedMission = useMemo(() => {
    if (!data || !topDecision?.mission_id) return undefined;
    return data.missions.find((m) => m.id === topDecision.mission_id);
  }, [data, topDecision]);
  const progress = useMemo(
    () => goalProgress(data, activeGoal?.id),
    [activeGoal?.id, data],
  );

  if (isLoading || !data) return <HomePageLoading />;
  if (!activeGoal) return <HomeNoGoal />;

  return (
    <div className="w-full max-w-4xl space-y-7 sm:space-y-8">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill tone={statusTone(activeGoal.status)} dot>
            {activeGoal.status.replace(/_/g, " ")}
          </StatusPill>
          <span className="text-[12px] text-fg-muted">
            {progress.percent}% complete · {progress.blockedMissions} blocked mission
            {progress.blockedMissions === 1 ? "" : "s"}
          </span>
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="mb-1 text-[12px] font-medium uppercase tracking-wider text-fg-subtle">
              Active goal
            </p>
            <h1 className="text-[21px] font-semibold leading-tight text-fg sm:text-[22px]">
              {activeGoal.title}
            </h1>
            <p className="mt-2 max-w-3xl text-[13px] leading-relaxed text-fg-muted">
              {activeGoal.desired_outcome}
            </p>
          </div>
          <Link
            href={`/goals/${activeGoal.id}`}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-black/[0.04] px-3 text-[13px] font-medium text-fg-muted ring-1 ring-inset ring-black/[0.10] transition-colors hover:bg-black/[0.06] hover:text-fg sm:w-auto"
          >
            Open goal
            <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
      </section>

      <hr className="border-black/[0.08]" />

      <section className="space-y-5">
        <div className="space-y-1">
          <h2 className="text-[18px] font-semibold text-fg">
            Today&apos;s human decision
          </h2>
          <p className="text-[12px] text-fg-muted">
            PM only raises decisions that cross the autonomy envelope or need human judgment.
          </p>
        </div>

        {topDecision ? (
          <TodayDecisionCard item={topDecision} blockedMission={blockedMission} />
        ) : (
          <div className="surface rounded-lg px-4 py-4">
            <p className="text-[14px] font-medium text-fg">
              No human decision is blocking the active goal right now.
            </p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">
              PM is continuing assigned work and will escalate only if a gate, budget, or quality risk changes.
            </p>
          </div>
        )}
      </section>

      <hr className="border-black/[0.08]" />

      <section className="space-y-8">
        <div className="space-y-1">
          <h2 className="text-[18px] font-semibold text-fg">PM brief</h2>
          <p className="text-[12px] text-fg-muted">{briefing.greeting}</p>
        </div>
        <PMBrief briefing={briefing} />
        <RunningWithoutYou items={data.runningWithoutYou} />
      </section>
    </div>
  );
}
