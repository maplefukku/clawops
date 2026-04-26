import Link from "next/link";
import { ArrowUpRight, ClipboardCheck } from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  REVIEW_STATE_LABEL,
  assignmentAgeHours,
  isReviewWaiting,
} from "@/lib/assignment-views";
import { formatRelativeTime } from "@/lib/utils";
import type {
  OperationalAssignment,
  ReviewContract,
  ReviewResult,
  TaskContract,
} from "@/lib/mock-pm-state";

const REVIEW_TONE: Record<
  OperationalAssignment["review_state"],
  "neutral" | "info" | "success" | "warn" | "danger" | "running" | "muted"
> = {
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

const REVIEW_TYPE_LABEL: Record<ReviewContract["review_type"], string> = {
  automated: "自動レビュー",
  pm_review: "PMレビュー",
  peer_review: "ピアレビュー",
  human_review: "人間レビュー",
};

type ReviewQueueProps = {
  assignments: OperationalAssignment[];
  taskContracts: TaskContract[];
  reviewContracts: ReviewContract[];
  reviewResults: ReviewResult[];
  limit?: number;
};

export function ReviewQueue({
  assignments,
  taskContracts,
  reviewContracts,
  reviewResults,
  limit,
}: ReviewQueueProps) {
  const taskById = new Map(taskContracts.map((task) => [task.id, task]));
  const reviewContractByTaskId = new Map(
    reviewContracts.map((contract) => [contract.task_contract_id, contract]),
  );
  const reviewResultByAssignmentId = new Map(
    reviewResults.map((result) => [result.assignment_id, result]),
  );

  const rows = assignments
    .filter((assignment) => isReviewWaiting(assignment) || assignment.review_state === "needs_revision")
    .sort((a, b) => {
      const aSubmitted = Date.parse(a.submitted_at ?? a.last_progress_at);
      const bSubmitted = Date.parse(b.submitted_at ?? b.last_progress_at);
      return aSubmitted - bSubmitted;
    })
    .slice(0, limit);

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>レビューキュー</CardTitle>
          <p className="mt-1.5 text-[12px] text-fg-muted">提出済み作業はレビュー契約が受け入れるまで未完了のままです。
          </p>
        </div>
        <StatusPill tone={rows.length > 0 ? "warn" : "success"} dot={rows.length > 0}>
          {rows.length}件待ち
        </StatusPill>
      </CardHeader>
      <CardBody className="p-0">
        {rows.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="レビュー待ちはありません"
            description="レビューが必要な提出済み割り当てがここに表示されます。"
            className="py-10"
          />
        ) : (
          <div className="scrollbar-none overflow-x-auto">
            <table className="w-full min-w-[900px] text-[12.5px]">
              <thead>
                <tr className="border-b border-black/[0.08] bg-black/[0.02] text-left text-[10.5px] uppercase tracking-wider text-fg-subtle">
                  <th className="px-4 py-2.5 font-medium">成果物</th>
                  <th className="px-4 py-2.5 font-medium">割り当て</th>
                  <th className="px-4 py-2.5 font-medium">レビュー契約</th>
                  <th className="px-4 py-2.5 font-medium">レビュワー</th>
                  <th className="px-4 py-2.5 font-medium">経過時間</th>
                  <th className="px-4 py-2.5 font-medium">未達基準</th>
                  <th className="px-4 py-2.5 font-medium">次のアクション</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((assignment, index) => {
                  const task = taskById.get(assignment.task_contract_id);
                  const reviewContract = reviewContractByTaskId.get(assignment.task_contract_id);
                  const reviewResult = reviewResultByAssignmentId.get(assignment.id);
                  const submittedAt = assignment.submitted_at ?? assignment.last_progress_at;
                  const isLast = index === rows.length - 1;

                  return (
                    <tr
                      key={assignment.id}
                      className={!isLast ? "border-b border-black/[0.05]" : undefined}
                    >
                      <td className="max-w-[260px] px-4 py-3 align-top">
                        <div className="font-medium leading-snug text-fg">
                          {task?.expected_artifacts[0] ?? task?.title ?? assignment.id}
                        </div>
                        <StatusPill
                          tone={REVIEW_TONE[assignment.review_state]}
                          className="mt-1.5"
                        >
                          {REVIEW_STATE_LABEL[assignment.review_state]}
                        </StatusPill>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <Link
                          href={`/assignments/${assignment.id}`}
                          className="inline-flex items-center gap-1.5 font-medium text-brand-fg hover:text-fg"
                        >
                          {assignment.id}
                          <ArrowUpRight className="size-3" aria-hidden />
                        </Link>
                        <div className="mt-1 text-fg-muted">{task?.title}</div>
                      </td>
                      <td className="px-4 py-3 align-top text-fg-muted">
                        {reviewContract?.id ?? "未作成"}
                        {reviewContract && (
                          <div className="mt-1 text-fg-subtle">
                            {REVIEW_TYPE_LABEL[reviewContract.review_type]}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top text-fg">
                        {reviewContract?.reviewer.name ?? "PM"}
                      </td>
                      <td className="px-4 py-3 align-top tabular-nums text-fg-muted">
                        <span suppressHydrationWarning>
                          {assignmentAgeHours(submittedAt)}時間
                        </span>
                        <div className="mt-1 text-fg-subtle" suppressHydrationWarning>
                          {formatRelativeTime(submittedAt)}
                        </div>
                      </td>
                      <td className="max-w-[180px] px-4 py-3 align-top text-fg-muted">
                        {reviewResult?.failed_criteria.length
                          ? reviewResult.failed_criteria.join(", ")
                          : "まだありません"}
                      </td>
                      <td className="max-w-[260px] px-4 py-3 align-top leading-relaxed text-fg-muted">
                        {assignment.pm_next_action}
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
