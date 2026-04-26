import type {
  AssignmentStatus,
  OperationalAssignment,
  ReviewState,
} from "@/lib/mock-pm-state";

export const ASSIGNMENT_STATUS_LABEL: Record<AssignmentStatus, string> = {
  assigned: "Assigned",
  accepted: "Accepted",
  in_progress: "In progress",
  submitted: "Submitted",
  under_review: "Under review",
  needs_revision: "Needs revision",
  done: "Done",
  blocked: "Blocked",
  waiting_on_human: "Waiting on human",
  failed: "Failed",
  reassigned: "Reassigned",
};

export const REVIEW_STATE_LABEL: Record<ReviewState, string> = {
  not_submitted: "Not submitted",
  submitted: "Submitted",
  automated_review: "Automated review",
  pm_review: "PM review",
  peer_review: "Peer review",
  human_review: "Human review",
  needs_revision: "Needs revision",
  accepted: "Accepted",
  rejected: "Rejected",
  blocked_by_policy: "Blocked by policy",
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
