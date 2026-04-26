"use client";

import Link from "next/link";
import { Suspense, type ElementType, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileCheck2,
  Map as MapIcon,
  UserRound,
} from "lucide-react";
import {
  useAssignments,
  useMissions,
  useTaskContracts,
} from "@/hooks/useFounderHQ";
import { PageHeader, PageTitle, PageSubtitle } from "@/components/ui/Heading";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { MissionDetail } from "@/components/founder/MissionDetail";
import {
  isAssignmentOverdue,
  isReviewWaiting,
  isWaitingOnHuman,
} from "@/lib/assignment-views";
import type {
  Mission,
  OperationalAssignment,
  TaskContract,
} from "@/lib/mock-pm-state";
import { cn, formatRelativeTime } from "@/lib/utils";

type WorkIssueKind = "blocked" | "human" | "review" | "overdue";

type WorkIssue = {
  kind: WorkIssueKind;
  summary: string;
  assignmentId?: string;
};

type WorkItem = {
  mission: Mission;
  issues: WorkIssue[];
};

const ISSUE_ORDER = ["blocked", "human", "review", "overdue"] as const;

const ISSUE_PRIORITY: Record<WorkIssueKind, number> = {
  blocked: 0,
  human: 1,
  overdue: 2,
  review: 3,
};

const PRIORITY_WEIGHT: Record<Mission["priority"], number> = {
  p0: 0,
  p1: 1,
  p2: 2,
};

const ISSUE_STYLE: Record<
  WorkIssueKind,
  {
    label: string;
    Icon: ElementType;
    dot: string;
    soft: string;
    active: string;
    muted: string;
    rail: string;
  }
> = {
  blocked: {
    label: "停止",
    Icon: AlertTriangle,
    dot: "bg-red-500",
    soft: "bg-red-50 text-red-700 ring-red-200",
    active: "bg-red-50 text-red-700 ring-red-200",
    muted: "bg-white text-fg-subtle ring-black/[0.08]",
    rail: "bg-red-400",
  },
  human: {
    label: "人間待ち",
    Icon: UserRound,
    dot: "bg-amber-500",
    soft: "bg-amber-50 text-amber-700 ring-amber-200",
    active: "bg-amber-50 text-amber-700 ring-amber-200",
    muted: "bg-white text-fg-subtle ring-black/[0.08]",
    rail: "bg-amber-400",
  },
  review: {
    label: "レビュー",
    Icon: FileCheck2,
    dot: "bg-sky-500",
    soft: "bg-sky-50 text-sky-700 ring-sky-200",
    active: "bg-sky-50 text-sky-700 ring-sky-200",
    muted: "bg-white text-fg-subtle ring-black/[0.08]",
    rail: "bg-sky-400",
  },
  overdue: {
    label: "期限超過",
    Icon: Clock3,
    dot: "bg-violet-500",
    soft: "bg-violet-50 text-violet-700 ring-violet-200",
    active: "bg-violet-50 text-violet-700 ring-violet-200",
    muted: "bg-white text-fg-subtle ring-black/[0.08]",
    rail: "bg-violet-400",
  },
};

const STEP_RAIL: Record<Mission["plan"][number]["state"], string> = {
  done: "bg-emerald-400",
  running: "bg-sky-400",
  waiting: "bg-amber-400",
  pending: "bg-black/[0.16]",
};

export default function WorkPage() {
  return (
    <Suspense fallback={<WorkPageLoading />}>
      <WorkPageInner />
    </Suspense>
  );
}

function WorkPageLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <Skeleton className="h-8 w-56 rounded" />
      <Skeleton className="h-28 w-full rounded-xl" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[330px_1fr]">
        <div className="space-y-2">
          <Skeleton className="h-4 w-20 rounded" />
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-[420px] rounded-xl" />
      </div>
    </div>
  );
}

function WorkPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("id");
  const missions = useMissions();
  const taskContracts = useTaskContracts();
  const assignments = useAssignments();

  const activeMissions = useMemo(
    () => missions.filter((m) => m.state !== "done"),
    [missions],
  );

  const exceptionItems = useMemo(
    () =>
      buildWorkItems(activeMissions, taskContracts, assignments).sort(
        sortWorkItems,
      ),
    [activeMissions, assignments, taskContracts],
  );

  const effectiveSelectedId =
    selectedId && exceptionItems.some((item) => item.mission.id === selectedId)
      ? selectedId
      : exceptionItems[0]?.mission.id ?? null;

  const selectedItem = useMemo(
    () =>
      effectiveSelectedId
        ? exceptionItems.find((item) => item.mission.id === effectiveSelectedId) ??
          null
        : null,
    [effectiveSelectedId, exceptionItems],
  );
  const selectedMission = selectedItem?.mission ?? null;
  const primaryAssignmentId =
    selectedItem?.issues.find((issue) => issue.assignmentId)?.assignmentId ??
    null;

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <PageHeader>
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
              exceptionItems.length > 0
                ? "bg-red-50 text-red-700 ring-red-200"
                : "bg-emerald-50 text-emerald-700 ring-emerald-200",
            )}
            aria-hidden
          >
            {exceptionItems.length > 0 ? (
              <AlertTriangle className="size-5" />
            ) : (
              <CheckCircle2 className="size-5" />
            )}
          </span>
          <div>
            <PageTitle>何か止まっている？</PageTitle>
            <PageSubtitle>
              {exceptionItems.length > 0
                ? "止まり・待ち・レビューだけを表示しています。"
                : "今は例外だけの地図に何も出ていません。"}
            </PageSubtitle>
          </div>
        </div>
      </PageHeader>

      <ExceptionStatusMap items={exceptionItems} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[330px_1fr]">
        <div className="flex flex-col gap-2">
          <p className="text-[12px] font-medium text-fg-subtle px-1">
            例外だけ
          </p>
          <div className="flex flex-col gap-1.5">
            {exceptionItems.length > 0 ? (
              exceptionItems.map((item) => (
                <ExceptionMissionButton
                  key={item.mission.id}
                  item={item}
                  isSelected={item.mission.id === effectiveSelectedId}
                  onSelect={() => router.replace(`/work?id=${item.mission.id}`)}
                />
              ))
            ) : (
              <div className="surface-2 px-4 py-8">
                <EmptyState
                  icon={CheckCircle2}
                  title="止まっている作業はありません。"
                  className="py-2"
                />
              </div>
            )}
          </div>
        </div>

        <div className="overflow-y-auto lg:sticky lg:top-4 lg:max-h-[calc(100vh-8rem)] lg:self-start">
          {selectedItem && selectedMission ? (
            <div className="space-y-3">
              <SelectedExceptionMap item={selectedItem} />
              <MissionDetail mission={selectedMission} />
              <div className="flex flex-wrap items-center gap-2 px-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    router.push(
                      `/pm?prompt=${encodeURIComponent(
                        `「${selectedMission.title}」の止まりを解消する最小アクションを1つに絞って。`,
                      )}`,
                    )
                  }
                >
                  <ArrowRight className="size-3.5" />
                  PMに再計画させる
                </Button>
                {primaryAssignmentId && (
                  <Link
                    href={`/assignments/${primaryAssignmentId}`}
                    className="inline-flex h-7 max-w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[12px] font-medium text-fg-muted transition-all duration-[180ms] ease-out hover:bg-black/[0.04] hover:text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]"
                  >
                    詳細を見る
                    <ExternalLink className="size-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={MapIcon}
              title="例外を選ぶと計画が表示されます。"
              className="py-12"
            />
          )}
        </div>
      </div>
    </div>
  );
}

function buildWorkItems(
  activeMissions: Mission[],
  taskContracts: TaskContract[],
  assignments: OperationalAssignment[],
): WorkItem[] {
  const taskById = new Map(taskContracts.map((task) => [task.id, task]));
  const assignmentsByMission = new Map<string, OperationalAssignment[]>();

  assignments.forEach((assignment) => {
    const task = taskById.get(assignment.task_contract_id);
    if (!task) return;
    const current = assignmentsByMission.get(task.mission_id) ?? [];
    current.push(assignment);
    assignmentsByMission.set(task.mission_id, current);
  });

  return activeMissions
    .map((mission) => {
      const missionAssignments = assignmentsByMission.get(mission.id) ?? [];
      return {
        mission,
        issues: buildMissionIssues(mission, missionAssignments),
      };
    })
    .filter((item) => item.issues.length > 0);
}

function buildMissionIssues(
  mission: Mission,
  assignments: OperationalAssignment[],
): WorkIssue[] {
  const blockedAssignment = assignments.find(
    (assignment) => assignment.status === "blocked" || assignment.blocker,
  );
  const humanAssignment = assignments.find(isWaitingOnHuman);
  const reviewAssignment = assignments.find(isReviewException);
  const overdueAssignment = assignments.find(isAssignmentOverdue);
  const humanStep = mission.plan.find(
    (step) => step.state === "waiting" && isHumanOwner(step.owner),
  );
  const overdueStep = mission.plan.find(isStepOverdue);

  const issues: WorkIssue[] = [];

  if (mission.state === "blocked" || mission.blocker || blockedAssignment) {
    issues.push({
      kind: "blocked",
      summary:
        mission.blocker?.summary ??
        blockedAssignment?.blocker?.summary ??
        "依存関係で作業が止まっています。",
      assignmentId: blockedAssignment?.id,
    });
  }

  if (humanAssignment || humanStep) {
    issues.push({
      kind: "human",
      summary:
        humanAssignment?.blocker?.summary ??
        humanAssignment?.pm_next_action ??
        (humanStep ? `${humanStep.title}で人間判断待ちです。` : "人間判断待ちです。"),
      assignmentId: humanAssignment?.id,
    });
  }

  if (reviewAssignment) {
    issues.push({
      kind: "review",
      summary: reviewAssignment.pm_next_action,
      assignmentId: reviewAssignment.id,
    });
  }

  if (overdueAssignment || overdueStep) {
    issues.push({
      kind: "overdue",
      summary: overdueAssignment
        ? `${formatRelativeTime(overdueAssignment.due_at)}から期限超過しています。`
        : `${overdueStep?.title ?? "ステップ"}が期限超過しています。`,
      assignmentId: overdueAssignment?.id,
    });
  }

  return ISSUE_ORDER.flatMap((kind) =>
    issues.filter((issue) => issue.kind === kind),
  );
}

function isHumanOwner(owner: string) {
  return owner === "founder" || owner === "human_founder_001";
}

function isStepOverdue(step: Mission["plan"][number]) {
  return Boolean(
    step.due_at && step.state !== "done" && Date.parse(step.due_at) < Date.now(),
  );
}

function isReviewException(assignment: OperationalAssignment) {
  return (
    isReviewWaiting(assignment) ||
    assignment.status === "needs_revision" ||
    assignment.review_state === "needs_revision" ||
    assignment.review_state === "rejected" ||
    assignment.review_state === "blocked_by_policy"
  );
}

function sortWorkItems(a: WorkItem, b: WorkItem) {
  const severityA = Math.min(
    ...a.issues.map((issue) => ISSUE_PRIORITY[issue.kind]),
  );
  const severityB = Math.min(
    ...b.issues.map((issue) => ISSUE_PRIORITY[issue.kind]),
  );

  if (severityA !== severityB) return severityA - severityB;
  return PRIORITY_WEIGHT[a.mission.priority] - PRIORITY_WEIGHT[b.mission.priority];
}

function hasIssue(item: WorkItem, kind: WorkIssueKind) {
  return item.issues.some((issue) => issue.kind === kind);
}

function ExceptionStatusMap({ items }: { items: WorkItem[] }) {
  return (
    <div className="surface overflow-hidden">
      <div className="grid grid-cols-1 divide-y divide-black/[0.06] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        {ISSUE_ORDER.map((kind) => (
          <SignalRail
            key={kind}
            kind={kind}
            items={items.filter((item) => hasIssue(item, kind))}
          />
        ))}
      </div>
    </div>
  );
}

function SignalRail({ kind, items }: { kind: WorkIssueKind; items: WorkItem[] }) {
  const style = ISSUE_STYLE[kind];
  const Icon = style.Icon;
  const active = items.length > 0;

  return (
    <div
      className={cn("min-h-[112px] p-4", active ? style.soft : "bg-white")}
      aria-label={`${style.label}: ${
        active ? items.map((item) => item.mission.title).join("、") : "なし"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
              active ? style.active : style.muted,
            )}
          >
            <Icon className="size-4" />
          </span>
          <span className="truncate text-[12px] font-medium">{style.label}</span>
        </div>
        {active ? (
          <span className={cn("size-2.5 shrink-0 rounded-full", style.dot)} />
        ) : (
          <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
        )}
      </div>
      <div className="mt-4 flex h-2 items-center gap-1 rounded-full bg-black/[0.05] p-[2px]">
        {active ? (
          items.slice(0, 8).map((item) => (
            <span
              key={item.mission.id}
              className={cn("h-full min-w-4 flex-1 rounded-full", style.rail)}
              title={item.mission.title}
            />
          ))
        ) : (
          <span className="h-full flex-1 rounded-full bg-emerald-400/70" />
        )}
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        {active ? (
          items.slice(0, 5).map((item) => (
            <span
              key={item.mission.id}
              className={cn("size-2 rounded-full", style.dot)}
              title={item.mission.title}
            />
          ))
        ) : (
          <span className="text-[11px] font-medium text-emerald-700">
            クリア
          </span>
        )}
      </div>
    </div>
  );
}

function ExceptionMissionButton({
  item,
  isSelected,
  onSelect,
}: {
  item: WorkItem;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const primaryIssue = item.issues[0];
  if (!primaryIssue) return null;

  const style = ISSUE_STYLE[primaryIssue.kind];
  const Icon = style.Icon;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "w-full rounded-lg surface-2 px-3 py-3 text-left transition-all duration-150",
        isSelected
          ? "ring-2 ring-[var(--color-brand)]/45"
          : "ring-1 ring-transparent hover:ring-black/[0.12]",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
            style.active,
          )}
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="min-w-0 text-[13px] font-medium leading-snug text-fg">
              {item.mission.title}
            </p>
            <ArrowRight
              className={cn(
                "mt-0.5 size-3.5 shrink-0 transition-transform",
                isSelected ? "translate-x-0.5 text-fg" : "text-fg-subtle",
              )}
              aria-hidden
            />
          </div>
          <IssueDots issues={item.issues} className="mt-2" />
        </div>
      </div>

      <MissionStepRail mission={item.mission} />

      <p className="mt-2 truncate text-[12px] text-fg-muted" title={primaryIssue.summary}>
        {primaryIssue.summary}
      </p>
    </button>
  );
}

function IssueDots({
  issues,
  className,
}: {
  issues: WorkIssue[];
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      {ISSUE_ORDER.map((kind) => {
        const active = issues.some((issue) => issue.kind === kind);
        const style = ISSUE_STYLE[kind];

        return (
          <span
            key={kind}
            className={cn(
              "size-2.5 rounded-full ring-1 ring-inset",
              active
                ? `${style.dot} ring-transparent`
                : "bg-white ring-black/[0.10]",
            )}
            title={style.label}
          />
        );
      })}
    </div>
  );
}

function MissionStepRail({ mission }: { mission: Mission }) {
  return (
    <div
      className="mt-3 grid gap-1"
      style={{
        gridTemplateColumns: `repeat(${Math.max(
          mission.plan.length,
          1,
        )}, minmax(0, 1fr))`,
      }}
      aria-label={`${mission.title}の状態レール`}
    >
      {mission.plan.map((step) => (
        <span
          key={step.id}
          className={cn("h-1.5 rounded-full", STEP_RAIL[step.state])}
          title={step.title}
        />
      ))}
    </div>
  );
}

function SelectedExceptionMap({ item }: { item: WorkItem }) {
  return (
    <div className="surface-2 overflow-hidden">
      <div className="grid grid-cols-2 divide-x divide-y divide-black/[0.06] sm:grid-cols-4 sm:divide-y-0">
        {ISSUE_ORDER.map((kind) => {
          const issue = item.issues.find((candidate) => candidate.kind === kind);
          const style = ISSUE_STYLE[kind];
          const Icon = style.Icon;

          return (
            <div
              key={kind}
              className={cn(
                "min-h-[92px] p-3",
                issue ? style.soft : "bg-white/70 text-fg-subtle",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-lg ring-1 ring-inset",
                    issue ? style.active : style.muted,
                  )}
                >
                  <Icon className="size-4" />
                </span>
                {issue ? (
                  <span className={cn("size-2 rounded-full", style.dot)} />
                ) : (
                  <CheckCircle2 className="size-4 text-emerald-500" />
                )}
              </div>
              <p className="mt-3 text-[12px] font-medium">{style.label}</p>
            </div>
          );
        })}
      </div>

      <div className="space-y-2 border-t border-black/[0.06] bg-white/60 px-4 py-3">
        {item.issues.map((issue) => {
          const style = ISSUE_STYLE[issue.kind];
          const Icon = style.Icon;

          return (
            <div key={issue.kind} className="flex items-start gap-2 text-[12px]">
              <span
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded ring-1 ring-inset",
                  style.active,
                )}
              >
                <Icon className="size-3" />
              </span>
              <p className="min-w-0 leading-relaxed text-fg-muted">
                {issue.summary}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
