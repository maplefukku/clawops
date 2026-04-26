"use client";

import Link from "next/link";
import { Suspense, type ReactNode, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, GitBranch, ShieldAlert, Target } from "lucide-react";
import { StatusPill, type StatusTone } from "@/components/badges/StatusPill";
import {
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  EmptyState,
  PageActions,
  PageHeader,
  PageSubtitle,
  PageTitle,
  RelativeTime,
  Skeleton,
} from "@/components/ui";
import {
  ASSIGNMENT_STATUS_LABEL,
  REVIEW_STATE_LABEL,
  isAssignmentOverdue,
  isReviewWaiting,
  isWaitingOnHuman,
} from "@/lib/assignment-views";
import {
  pmState,
  type Goal,
  type Mission,
  type OperationalAssignment,
  type TaskContract,
} from "@/lib/mock-pm-state";
import { cn } from "@/lib/utils";
import { useFounderHQ } from "@/hooks/useFounderHQ";

const GOAL_TONE: Record<Goal["status"], StatusTone> = {
  active: "running",
  at_risk: "warn",
  blocked: "danger",
  completed: "success",
  paused: "muted",
};

const MISSION_TONE: Record<Mission["state"], StatusTone> = {
  running: "running",
  blocked: "danger",
  done: "success",
  paused: "muted",
};

const STATUS_TONE: Record<OperationalAssignment["status"], StatusTone> = {
  assigned: "info",
  accepted: "info",
  in_progress: "running",
  submitted: "info",
  under_review: "warn",
  needs_revision: "danger",
  done: "success",
  blocked: "danger",
  waiting_on_human: "warn",
  failed: "danger",
  reassigned: "muted",
};

const REVIEW_TONE: Record<OperationalAssignment["review_state"], StatusTone> = {
  not_submitted: "muted",
  submitted: "info",
  automated_review: "running",
  pm_review: "running",
  peer_review: "running",
  human_review: "warn",
  needs_revision: "danger",
  accepted: "success",
  rejected: "danger",
  blocked_by_policy: "danger",
};

const RISK_TONE = {
  green: "success",
  yellow: "warn",
  orange: "warn",
  red: "danger",
} satisfies Record<string, StatusTone>;

type WorkView = "all" | "blocked" | "review" | "overdue" | "human";

export default function WorkPage() {
  return (
    <Suspense fallback={<WorkPageLoading />}>
      <WorkPageInner />
    </Suspense>
  );
}

function WorkPageLoading() {
  return (
    <div className="mx-auto w-full max-w-[1380px] space-y-5">
      <Skeleton className="h-8 w-52 rounded" />
      <Skeleton className="h-20 w-full rounded-lg" />
      <Skeleton className="h-[420px] w-full rounded-lg" />
    </div>
  );
}

function WorkPageInner() {
  const searchParams = useSearchParams();
  const { data } = useFounderHQ();
  const goals = data?.goals ?? pmState.goals;
  const missions = data?.missions ?? pmState.missions;
  const taskContracts = data?.taskContracts ?? pmState.taskContracts;
  const assignments = data?.assignments ?? pmState.assignments;

  const goalFilter = searchParams.get("goal");
  const missionFilter = searchParams.get("mission") ?? searchParams.get("id");
  const view = (searchParams.get("view") as WorkView | null) ?? "all";

  const grouped = useMemo(() => {
    const missionById = new Map(missions.map((mission) => [mission.id, mission]));
    const tasksByMission = new Map<string, TaskContract[]>();
    for (const task of taskContracts) {
      const current = tasksByMission.get(task.mission_id) ?? [];
      current.push(task);
      tasksByMission.set(task.mission_id, current);
    }
    const assignmentByTask = new Map(
      assignments.map((assignment) => [assignment.task_contract_id, assignment]),
    );

    return goals
      .filter((goal) => !goalFilter || goal.id === goalFilter)
      .map((goal) => {
        const goalMissions = missions
          .filter((mission) => taskContracts.some((task) => task.goal_id === goal.id && task.mission_id === mission.id))
          .filter((mission) => !missionFilter || mission.id === missionFilter)
          .map((mission) => {
            const rows = (tasksByMission.get(mission.id) ?? [])
              .filter((task) => task.goal_id === goal.id)
              .map((task) => ({
                task,
                mission: missionById.get(task.mission_id) ?? mission,
                assignment: assignmentByTask.get(task.id),
              }))
              .filter(({ assignment }) => {
                if (!assignment) return view === "all";
                if (view === "blocked") return assignment.status === "blocked" || Boolean(assignment.blocker);
                if (view === "review") return isReviewWaiting(assignment) || assignment.review_state === "needs_revision";
                if (view === "overdue") return isAssignmentOverdue(assignment);
                if (view === "human") return isWaitingOnHuman(assignment);
                return true;
              });
            return { mission, rows };
          })
          .filter((missionGroup) => missionGroup.rows.length > 0);

        return { goal, missions: goalMissions };
      })
      .filter((goalGroup) => goalGroup.missions.length > 0);
  }, [assignments, goalFilter, goals, missionFilter, missions, taskContracts, view]);

  const counts = useMemo(
    () => ({
      blocked: assignments.filter((assignment) => assignment.status === "blocked" || assignment.blocker).length,
      review: assignments.filter((assignment) => isReviewWaiting(assignment)).length,
      overdue: assignments.filter(isAssignmentOverdue).length,
      human: assignments.filter(isWaitingOnHuman).length,
    }),
    [assignments],
  );

  return (
    <div className="mx-auto w-full max-w-[1380px] space-y-5">
      <PageHeader>
        <div>
          <PageTitle>Work</PageTitle>
          <PageSubtitle>
            Goal-first progress from Mission to Task Contract to Assignment.
          </PageSubtitle>
        </div>
        <PageActions>
          <LinkButton href="/work" active={view === "all"}>
            All
          </LinkButton>
          <LinkButton href="/work?view=blocked" active={view === "blocked"}>
            Blocked {counts.blocked}
          </LinkButton>
          <LinkButton href="/work?view=review" active={view === "review"}>
            Review {counts.review}
          </LinkButton>
          <LinkButton href="/work?view=overdue" active={view === "overdue"}>
            Overdue {counts.overdue}
          </LinkButton>
          <LinkButton href="/work?view=human" active={view === "human"}>
            Human {counts.human}
          </LinkButton>
        </PageActions>
      </PageHeader>

      <Card>
        <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <WorkStat label="Blocked assignments" value={counts.blocked} tone={counts.blocked > 0 ? "danger" : "success"} />
          <WorkStat label="Submitted / under review" value={counts.review} tone={counts.review > 0 ? "warn" : "success"} />
          <WorkStat label="Overdue" value={counts.overdue} tone={counts.overdue > 0 ? "warn" : "success"} />
          <WorkStat label="Waiting on human" value={counts.human} tone={counts.human > 0 ? "warn" : "success"} />
        </CardBody>
      </Card>

      {grouped.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No work matches this view"
          description="Change the filter to see the current PM plan and assignment flow."
          className="surface py-14"
        />
      ) : (
        <div className="space-y-5">
          {grouped.map(({ goal, missions: goalMissions }) => (
            <GoalWorkCard key={goal.id} goal={goal} missions={goalMissions} />
          ))}
        </div>
      )}
    </div>
  );
}

function GoalWorkCard({
  goal,
  missions,
}: {
  goal: Goal;
  missions: {
    mission: Mission;
    rows: {
      task: TaskContract;
      mission: Mission;
      assignment?: OperationalAssignment;
    }[];
  }[];
}) {
  return (
    <Card id={goal.id} className="overflow-hidden">
      <CardHeader>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <GitBranch className="size-4 text-brand-fg" aria-hidden />
            <CardTitle className="text-fg">{goal.title}</CardTitle>
            <StatusPill tone={GOAL_TONE[goal.status]}>
              {goal.status.replace(/_/g, " ")}
            </StatusPill>
          </div>
          <p className="mt-2 max-w-4xl text-[13px] leading-relaxed text-fg-muted">
            {goal.desired_outcome}
          </p>
        </div>
        <div className="shrink-0 text-left sm:text-right">
          <p className="text-[10.5px] uppercase tracking-wider text-fg-subtle">
            Deadline
          </p>
          <p className="mt-1 text-[13px] tabular-nums text-fg-muted">
            <RelativeTime iso={goal.target_end_at} fallback="—" />
          </p>
        </div>
      </CardHeader>

      <div className="divide-y divide-black/[0.08]">
        {missions.map(({ mission, rows }) => (
          <MissionWorkGroup key={mission.id} mission={mission} rows={rows} />
        ))}
      </div>
    </Card>
  );
}

function MissionWorkGroup({
  mission,
  rows,
}: {
  mission: Mission;
  rows: {
    task: TaskContract;
    mission: Mission;
    assignment?: OperationalAssignment;
  }[];
}) {
  return (
    <section id={mission.id} className="px-4 py-4 sm:px-6">
      <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[14px] font-semibold text-fg">{mission.title}</p>
            <StatusPill tone={MISSION_TONE[mission.state]}>
              {mission.state === "done" ? "done" : mission.state}
            </StatusPill>
          </div>
          <p className="mt-1.5 max-w-3xl text-[12.5px] leading-relaxed text-fg-muted">
            {mission.outcome}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] text-fg-muted md:justify-end">
          <span>Owner {mission.owner}</span>
          <span>
            Checkpoint{" "}
            <RelativeTime iso={mission.next_checkpoint_at} fallback="—" />
          </span>
          {mission.blocker && (
            <span className="text-amber-700">Mission blocker: {mission.blocker.summary}</span>
          )}
        </div>
      </div>

      <div className="scrollbar-none overflow-x-auto rounded-lg border border-black/[0.08]">
        <table className="w-full min-w-[1060px] text-[12.5px]">
          <thead>
            <tr className="border-b border-black/[0.08] bg-black/[0.02] text-left text-[10.5px] uppercase tracking-wider text-fg-subtle">
              <th className="px-4 py-2.5 font-medium">Task Contract {"->"} Assignment</th>
              <th className="px-4 py-2.5 font-medium">Owners</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Blocker</th>
              <th className="px-4 py-2.5 font-medium">Next checkpoint</th>
              <th className="px-4 py-2.5 font-medium">Review state</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ task, assignment }, index) => {
              const isLast = index === rows.length - 1;
              return (
                <tr
                  key={task.id}
                  className={!isLast ? "border-b border-black/[0.05]" : undefined}
                >
                  <td className="max-w-[330px] px-4 py-3 align-top">
                    <div className="text-[11px] text-fg-subtle">Task Contract</div>
                    <p className="mt-0.5 font-medium leading-snug text-fg">{task.title}</p>
                    {assignment && (
                      <Link
                        href={`/assignments/${assignment.id}`}
                        className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-brand-fg hover:text-fg"
                      >
                        Assignment {assignment.id}
                        <ArrowUpRight className="size-3" aria-hidden />
                      </Link>
                    )}
                  </td>
                  <td className="max-w-[230px] px-4 py-3 align-top text-fg-muted">
                    <div>Mission: {mission.owner}</div>
                    <div>Contract: {task.owner}</div>
                    <div>
                      Assignment: {assignment ? assignment.assignee.name : "Not assigned"}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="flex flex-wrap gap-1.5">
                      {assignment ? (
                        <StatusPill tone={STATUS_TONE[assignment.status]}>
                          {ASSIGNMENT_STATUS_LABEL[assignment.status]}
                        </StatusPill>
                      ) : (
                        <StatusPill tone="muted">No assignment</StatusPill>
                      )}
                      <StatusPill tone={RISK_TONE[task.risk_tier]} dot={false}>
                        {task.risk_tier}
                      </StatusPill>
                    </div>
                    {assignment && (
                      <p className="mt-2 text-[11px] text-fg-subtle">
                        Progress {assignment.progress_percent}%
                      </p>
                    )}
                  </td>
                  <td className="max-w-[260px] px-4 py-3 align-top">
                    {assignment?.blocker ? (
                      <div className="flex gap-2 text-amber-700">
                        <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                        <span className="leading-relaxed">
                          {assignment.blocker.summary}
                        </span>
                      </div>
                    ) : mission.blocker ? (
                      <span className="leading-relaxed text-amber-700">
                        {mission.blocker.summary}
                      </span>
                    ) : (
                      <span className="text-fg-subtle">No blocker</span>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top tabular-nums text-fg-muted">
                    {assignment ? (
                      <RelativeTime
                        iso={assignment.next_checkpoint_at}
                        fallback="—"
                      />
                    ) : (
                      "Not set"
                    )}
                    {assignment && isAssignmentOverdue(assignment) && (
                      <div className="mt-1 text-[11px] text-amber-700">
                        due <RelativeTime iso={assignment.due_at} fallback="—" />
                      </div>
                    )}
                  </td>
                  <td className="max-w-[260px] px-4 py-3 align-top">
                    {assignment ? (
                      <>
                        <StatusPill tone={REVIEW_TONE[assignment.review_state]}>
                          {REVIEW_STATE_LABEL[assignment.review_state]}
                        </StatusPill>
                        {assignment.review_state !== "accepted" && (
                          <p className="mt-2 text-[11px] leading-relaxed text-fg-subtle">
                            Not done until review accepts the result.
                          </p>
                        )}
                      </>
                    ) : (
                      <StatusPill tone="muted">No review</StatusPill>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function WorkStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: StatusTone;
}) {
  return (
    <div className="rounded-lg bg-black/[0.03] px-3 py-3">
      <p className="text-[11px] uppercase tracking-wider text-fg-subtle">{label}</p>
      <div className="mt-2 flex items-center gap-2">
        <span className="text-[22px] font-semibold tabular-nums text-fg">{value}</span>
        <StatusPill tone={tone} dot={value > 0}>
          {value > 0 ? "attention" : "clear"}
        </StatusPill>
      </div>
    </div>
  );
}

function LinkButton({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-8 items-center rounded-md px-2.5 text-[12px] font-medium transition-colors",
        active
          ? "bg-black/[0.06] text-fg"
          : "text-fg-muted hover:bg-black/[0.04] hover:text-fg",
      )}
    >
      {children}
    </Link>
  );
}
