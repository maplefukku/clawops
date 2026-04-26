"use client";

import Link from "next/link";
import { type ElementType, useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileCheck2,
  Hourglass,
  ListChecks,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { StatusPill, type StatusTone } from "@/components/badges/StatusPill";
import { ReviewQueue } from "@/components/assignments/ReviewQueue";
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
} from "@/components/ui";
import {
  ASSIGNMENT_STATUS_LABEL,
  REVIEW_STATE_LABEL,
  isAssignmentOverdue,
  isReviewWaiting,
  isWaitingOnHuman,
} from "@/lib/assignment-views";
import { pmState, type OperationalAssignment } from "@/lib/mock-pm-state";
import { formatRelativeTime } from "@/lib/utils";
import { useFounderHQ } from "@/hooks/useFounderHQ";
import { RISK_LABEL } from "@/lib/risk";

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

function ownerLabel(id: string) {
  if (id === "founder" || id === "human_founder_001") return "人間";
  if (id === "pm") return "PM";
  return id.replace(/^clawops-/, "");
}

function assigneeTypeLabel(type: OperationalAssignment["assignee"]["type"]) {
  if (type === "human") return "人間";
  if (type === "ai_agent") return "AIエージェント";
  if (type === "system") return "システム";
  return type;
}

function sortByDue(a: OperationalAssignment, b: OperationalAssignment) {
  return Date.parse(a.due_at) - Date.parse(b.due_at);
}

export default function AssignmentsPage() {
  const { data } = useFounderHQ();
  const goals = data?.goals ?? pmState.goals;
  const missions = data?.missions ?? pmState.missions;
  const taskContracts = data?.taskContracts ?? pmState.taskContracts;
  const assignments = data?.assignments ?? pmState.assignments;
  const reviewContracts = data?.reviewContracts ?? pmState.reviewContracts;
  const reviewResults = data?.reviewResults ?? pmState.reviewResults;

  const taskById = useMemo(
    () => new Map(taskContracts.map((task) => [task.id, task])),
    [taskContracts],
  );
  const missionById = useMemo(
    () => new Map(missions.map((mission) => [mission.id, mission])),
    [missions],
  );
  const goalById = useMemo(
    () => new Map(goals.map((goal) => [goal.id, goal])),
    [goals],
  );

  const sections = useMemo(() => {
    const active = assignments
      .filter((assignment) =>
        ["assigned", "accepted", "in_progress"].includes(assignment.status),
      )
      .sort(sortByDue);
    const blocked = assignments
      .filter((assignment) => assignment.status === "blocked" || assignment.blocker)
      .sort(sortByDue);
    const submitted = assignments
      .filter((assignment) => isReviewWaiting(assignment))
      .sort(
        (a, b) =>
          Date.parse(a.submitted_at ?? a.last_progress_at) -
          Date.parse(b.submitted_at ?? b.last_progress_at),
      );
    const needsRevision = assignments
      .filter(
        (assignment) =>
          assignment.status === "needs_revision" ||
          assignment.review_state === "needs_revision",
      )
      .sort(sortByDue);
    const overdue = assignments.filter(isAssignmentOverdue).sort(sortByDue);
    const waitingHuman = assignments.filter(isWaitingOnHuman).sort(sortByDue);
    const completed = assignments
      .filter((assignment) => assignment.status === "done")
      .sort(
        (a, b) =>
          Date.parse(b.completed_at ?? b.last_progress_at) -
          Date.parse(a.completed_at ?? a.last_progress_at),
      )
      .slice(0, 5);

    return {
      active,
      blocked,
      submitted,
      needsRevision,
      overdue,
      waitingHuman,
      completed,
    };
  }, [assignments]);

  return (
    <div className="mx-auto w-full max-w-[1380px] space-y-5">
      <PageHeader>
        <div>
          <PageTitle>割り当て</PageTitle>
          <PageSubtitle>タスク契約、所有者、レビューゲート、例外ごとの運用フロー。
          </PageSubtitle>
        </div>
        <PageActions>
          <StatusPill tone={sections.blocked.length > 0 ? "danger" : "success"}>
            ブロック中 {sections.blocked.length}件
          </StatusPill>
          <StatusPill tone={sections.overdue.length > 0 ? "warn" : "success"}>
            期限超過 {sections.overdue.length}件
          </StatusPill>
          <StatusPill tone={sections.submitted.length > 0 ? "warn" : "success"}>
            {sections.submitted.length}件レビュー中
          </StatusPill>
        </PageActions>
      </PageHeader>

      <ReviewQueue
        assignments={assignments}
        taskContracts={taskContracts}
        reviewContracts={reviewContracts}
        reviewResults={reviewResults}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <AssignmentSection
          title="進行中の割り当て"
          description="まだレビュー提出されていない承認済みまたは進行中の作業。"
          icon={ListChecks}
          assignments={sections.active}
          taskById={taskById}
          missionById={missionById}
          goalById={goalById}
        />
        <AssignmentSection
          title="ブロック中の割り当て"
          description="依存関係、ポリシー、根拠不足、キャパシティで停止している作業。"
          icon={AlertTriangle}
          assignments={sections.blocked}
          taskById={taskById}
          missionById={missionById}
          goalById={goalById}
        />
        <AssignmentSection
          title="提出済み / レビュー中"
          description="提出済み作業はレビュー契約が受け入れるまで完了ではありません。"
          icon={FileCheck2}
          assignments={sections.submitted}
          taskById={taskById}
          missionById={missionById}
          goalById={goalById}
        />
        <AssignmentSection
          title="修正が必要"
          description="レビューで修正可能な不備が見つかり、PMが次の修正依頼を出しています。"
          icon={RefreshCw}
          assignments={sections.needsRevision}
          taskById={taskById}
          missionById={missionById}
          goalById={goalById}
        />
        <AssignmentSection
          title="期限超過"
          description="PM対応、レビュー、人間入力がまだ必要な期限超過の割り当て。"
          icon={Clock3}
          assignments={sections.overdue}
          taskById={taskById}
          missionById={missionById}
          goalById={goalById}
        />
        <AssignmentSection
          title="人間待ち"
          description="人間の判断なしではPMが先へ進められない割り当て。"
          icon={UserRound}
          assignments={sections.waitingHuman}
          taskById={taskById}
          missionById={missionById}
          goalById={goalById}
        />
        <div className="xl:col-span-2">
          <AssignmentSection
            title="最近完了"
            description="単なる提出ではなく、レビューで受け入れ済みです。"
            icon={CheckCircle2}
            assignments={sections.completed}
            taskById={taskById}
            missionById={missionById}
            goalById={goalById}
            compact
          />
        </div>
      </div>
    </div>
  );
}

type AssignmentSectionProps = {
  title: string;
  description: string;
  icon: ElementType;
  assignments: OperationalAssignment[];
  taskById: Map<string, (typeof pmState.taskContracts)[number]>;
  missionById: Map<string, (typeof pmState.missions)[number]>;
  goalById: Map<string, (typeof pmState.goals)[number]>;
  compact?: boolean;
};

function AssignmentSection({
  title,
  description,
  icon: Icon,
  assignments,
  taskById,
  missionById,
  goalById,
  compact = false,
}: AssignmentSectionProps) {
  return (
    <Card className="h-full overflow-hidden">
      <CardHeader>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Icon className="size-4 shrink-0 text-brand-fg" aria-hidden />
            <CardTitle>{title}</CardTitle>
          </div>
          <p className="mt-1.5 text-[12px] leading-relaxed text-fg-muted">
            {description}
          </p>
        </div>
        <StatusPill tone={assignments.length > 0 ? "info" : "muted"} dot={false}>
          {assignments.length}件
        </StatusPill>
      </CardHeader>
      <CardBody className="p-0">
        {assignments.length === 0 ? (
          <EmptyState
            icon={Hourglass}
            title="このセクションに項目はありません"
            description="注意が必要になると、PMが該当する割り当てをここに表示します。"
            className="py-9"
          />
        ) : (
          <div className="scrollbar-none overflow-x-auto">
            <table className="w-full min-w-[880px] text-[12.5px]">
              <thead>
                <tr className="border-b border-black/[0.08] bg-black/[0.02] text-left text-[10.5px] uppercase tracking-wider text-fg-subtle">
                  <th className="px-4 py-2.5 font-medium">目標 / ミッション</th>
                  <th className="px-4 py-2.5 font-medium">タスク契約</th>
                  <th className="px-4 py-2.5 font-medium">担当</th>
                  <th className="px-4 py-2.5 font-medium">ステータス</th>
                  <th className="px-4 py-2.5 font-medium">期限</th>
                  <th className="px-4 py-2.5 font-medium">レビュー</th>
                  <th className="px-4 py-2.5 font-medium">ブロッカー / PMの次アクション</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((assignment, index) => {
                  const task = taskById.get(assignment.task_contract_id);
                  const mission = task ? missionById.get(task.mission_id) : undefined;
                  const goal = task ? goalById.get(task.goal_id) : undefined;
                  const isLast = index === assignments.length - 1;

                  return (
                    <tr
                      key={assignment.id}
                      className={!isLast ? "border-b border-black/[0.05]" : undefined}
                    >
                      <td className="max-w-[230px] px-4 py-3 align-top">
                        <div className="truncate text-[11px] text-fg-subtle">
                          {goal?.title ?? "不明な目標"}
                        </div>
                        <div className="mt-1 font-medium leading-snug text-fg">
                          {mission?.title ?? "不明なミッション"}
                        </div>
                      </td>
                      <td className="max-w-[240px] px-4 py-3 align-top">
                        <Link
                          href={`/assignments/${assignment.id}`}
                          className="font-medium leading-snug text-brand-fg hover:text-fg"
                        >
                          {task?.title ?? assignment.task_contract_id}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {task && (
                            <StatusPill tone={RISK_TONE[task.risk_tier]} dot={false}>
                              {RISK_LABEL[task.risk_tier]}
                            </StatusPill>
                          )}
                          <span className="text-[11px] text-fg-subtle">
                            {assignment.id}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="font-medium text-fg">
                          {assignment.assignee.name}
                        </div>
                        <div className="text-[11px] text-fg-subtle">
                          {assigneeTypeLabel(assignment.assignee.type)}
                        </div>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <StatusPill tone={STATUS_TONE[assignment.status]}>
                          {ASSIGNMENT_STATUS_LABEL[assignment.status]}
                        </StatusPill>
                        {!compact && (
                          <div className="mt-2 text-[11px] text-fg-subtle">進捗 {assignment.progress_percent}%
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top tabular-nums text-fg-muted">
                        {formatRelativeTime(assignment.due_at)}
                        {isAssignmentOverdue(assignment) && (
                          <div className="mt-1 text-[11px] text-amber-700">
                            期限超過
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <StatusPill tone={REVIEW_TONE[assignment.review_state]}>
                          {REVIEW_STATE_LABEL[assignment.review_state]}
                        </StatusPill>
                      </td>
                      <td className="max-w-[300px] px-4 py-3 align-top leading-relaxed text-fg-muted">
                        {assignment.blocker ? (
                          <span className="text-amber-700">
                            {ownerLabel(assignment.blocker.owner)}:{" "}
                            {assignment.blocker.summary}
                          </span>
                        ) : (
                          assignment.pm_next_action
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
