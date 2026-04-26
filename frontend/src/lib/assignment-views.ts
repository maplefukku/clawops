import type {
  AssignmentStatus,
  OperationalAssignment,
  ReviewState,
} from "@/lib/mock-pm-state";

export const ASSIGNMENT_STATUS_LABEL: Record<AssignmentStatus, string> = {
  assigned: "割り当て済み",
  accepted: "受諾済み",
  in_progress: "進行中",
  submitted: "提出済み",
  under_review: "レビュー中",
  needs_revision: "修正依頼中",
  done: "完了",
  blocked: "停止中",
  waiting_on_human: "人間待ち",
  failed: "失敗",
  reassigned: "再割り当て",
};

export const REVIEW_STATE_LABEL: Record<ReviewState, string> = {
  not_submitted: "未提出",
  submitted: "提出済み",
  automated_review: "自動レビュー",
  pm_review: "PMレビュー",
  peer_review: "ピアレビュー",
  human_review: "人間レビュー",
  needs_revision: "修正依頼中",
  accepted: "受諾済み",
  rejected: "却下",
  blocked_by_policy: "ポリシーで停止",
};

export function isAssignmentOverdue(assignment: OperationalAssignment) {
  if (assignment.status === "done" || assignment.status === "reassigned") return false;
  return Date.parse(assignment.due_at) < Date.now();
}

export function isReviewWaiting(assignment: OperationalAssignment) {
  return (
    assignment.review_state === "submitted" ||
    assignment.review_state === "automated_review" ||
    assignment.review_state === "pm_review" ||
    assignment.review_state === "peer_review" ||
    assignment.review_state === "human_review" ||
    assignment.status === "submitted" ||
    assignment.status === "under_review"
  );
}

export function isWaitingOnHuman(assignment: OperationalAssignment) {
  return (
    assignment.status === "waiting_on_human" ||
    assignment.review_state === "human_review" ||
    assignment.blocker?.type === "human_decision"
  );
}

export function assignmentAgeHours(iso: string) {
  return Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 36_000) / 100);
}
