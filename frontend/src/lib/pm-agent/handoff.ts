import type { PMOSGoalCommandState } from "@/lib/mock-pm-os-state";
import type {
  PMAgentGoalContext,
  PMAgentGuardrailDecision,
  PMAgentHandoff,
} from "@/lib/pm-agent/types";
import type { RiskTier } from "@/types/enums";

function stableId(parts: string[]): string {
  return parts
    .join(":")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 96);
}

function firstHumanParticipant(snapshot: PMOSGoalCommandState) {
  return (
    snapshot.participants.find((participant) => participant.participant_type === "human") ??
    null
  );
}

function approvalOwner(
  snapshot: PMOSGoalCommandState,
  canonicalAction: string | null,
) {
  if (!canonicalAction) return firstHumanParticipant(snapshot);
  return (
    snapshot.participants.find((participant) =>
      participant.approval_authority.includes(canonicalAction),
    ) ??
    firstHumanParticipant(snapshot)
  );
}

function firstLinkedRecord(
  snapshot: PMOSGoalCommandState,
  guardrail: PMAgentGuardrailDecision,
) {
  const pendingDecision = snapshot.pending_decisions[0] ?? null;
  if (guardrail.human_review_required && pendingDecision) {
    return {
      mission_id: pendingDecision.mission_id,
      task_contract_id: pendingDecision.task_contract_id,
      assignment_id: pendingDecision.assignment_id,
      risk_tier: pendingDecision.risk_tier,
      linked_record_ids: [
        pendingDecision.inbox_item_id,
        pendingDecision.mission_id,
        pendingDecision.task_contract_id,
        pendingDecision.assignment_id,
      ].filter((value): value is string => Boolean(value)),
    };
  }

  const activeAssignment =
    snapshot.assignments.find((assignment) =>
      ["blocked", "assigned", "accepted", "in_progress", "submitted"].includes(
        assignment.status,
      ),
    ) ??
    snapshot.assignments[0] ??
    null;
  const task = activeAssignment
    ? snapshot.task_contracts.find(
        (item) => item.task_contract_id === activeAssignment.task_contract_id,
      ) ?? null
    : snapshot.task_contracts[0] ?? null;
  const mission = task
    ? snapshot.missions.find((item) => item.mission_id === task.mission_id) ?? null
    : snapshot.missions[0] ?? null;

  return {
    mission_id: mission?.mission_id ?? null,
    task_contract_id: task?.task_contract_id ?? null,
    assignment_id: activeAssignment?.assignment_id ?? null,
    risk_tier: task?.risk_tier ?? "unknown",
    linked_record_ids: [
      mission?.mission_id,
      task?.task_contract_id,
      activeAssignment?.assignment_id,
    ].filter((value): value is string => Boolean(value)),
  };
}

export function selectPMAgentHandoff(input: {
  snapshot: PMOSGoalCommandState;
  context: PMAgentGoalContext;
  guardrail: PMAgentGuardrailDecision;
  intent: string;
}): PMAgentHandoff {
  const linked = firstLinkedRecord(input.snapshot, input.guardrail);

  if (input.guardrail.human_review_required) {
    const owner = approvalOwner(
      input.snapshot,
      input.guardrail.canonical_privileged_action,
    );
    return {
      handoff_id: `handoff_${stableId([
        input.context.goal_id,
        input.guardrail.canonical_privileged_action ?? "human_review",
        linked.assignment_id ?? linked.task_contract_id ?? linked.mission_id ?? "goal",
      ])}`,
      handoff_type: "human_review",
      goal_id: input.context.goal_id,
      mission_id: linked.mission_id,
      task_contract_id: linked.task_contract_id,
      assignment_id: linked.assignment_id,
      target_participant_id: owner?.participant_id ?? null,
      target_label: owner?.display_name ?? "Operator",
      risk_tier: linked.risk_tier as RiskTier | "unknown",
      rationale:
        "Privileged or blocked action selected; PM Agent must hand off for human review instead of execution.",
      linked_record_ids: linked.linked_record_ids,
    };
  }

  const assignment = linked.assignment_id
    ? input.snapshot.assignments.find((item) => item.assignment_id === linked.assignment_id) ??
      null
    : null;
  const assignee = assignment
    ? input.snapshot.participants.find(
        (participant) => participant.participant_id === assignment.assignee_participant_id,
      ) ?? null
    : null;

  return {
    handoff_id: `handoff_${stableId([
      input.context.goal_id,
      linked.assignment_id ?? linked.task_contract_id ?? "pm_followup",
      input.intent,
    ])}`,
    handoff_type: assignment ? "agent_assignment" : "pm_followup",
    goal_id: input.context.goal_id,
    mission_id: linked.mission_id,
    task_contract_id: linked.task_contract_id,
    assignment_id: linked.assignment_id,
    target_participant_id: assignee?.participant_id ?? null,
    target_label: assignee?.display_name ?? "PM Agent",
    risk_tier: linked.risk_tier as RiskTier | "unknown",
    rationale: "Selected deterministically from active goal work and owner fit.",
    linked_record_ids: linked.linked_record_ids,
  };
}
