import { createHash } from "node:crypto";
import { db } from "@/lib/data-source";
import { GOVERNANCE_POLICY_VERSION } from "@/lib/governance";
import type {
  PMAgentApprovalDraft,
  PMAgentGoalContext,
  PMAgentGuardrailDecision,
} from "@/lib/pm-agent/types";
import type { Approval } from "@/types/entities";
import type { Confidence, RiskTier } from "@/types/enums";

const PM_AGENT_ACTOR_ID = "pm-agent";

type PMAgentApprovalDraftInput = {
  runId: string;
  traceId: string | null;
  goalId: string;
  actionType: string;
  guardrails: PMAgentGuardrailDecision;
  context: PMAgentGoalContext;
  createdAt?: string;
};

type PMAgentApprovalDraftRecord = {
  draft: PMAgentApprovalDraft;
  approval: Approval;
};

function hashJson(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function sortedUnique(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort();
}

function normalizeRiskTier(value: string | null | undefined): RiskTier | "unknown" {
  if (
    value === "green" ||
    value === "yellow" ||
    value === "orange" ||
    value === "red" ||
    value === "black"
  ) {
    return value;
  }
  return "unknown";
}

function riskTierForDraft(input: PMAgentApprovalDraftInput): RiskTier | "unknown" {
  if (input.guardrails.status === "blocked") return "black";
  const blockerRisk = normalizeRiskTier(input.context.blockers[0]?.risk_tier);
  return blockerRisk === "unknown" ? "red" : blockerRisk;
}

function riskTierForApproval(riskTier: RiskTier | "unknown"): RiskTier {
  return riskTier === "unknown" ? "red" : riskTier;
}

function confidenceForEvidence(evidenceRefs: string[]): Confidence {
  return evidenceRefs.length > 0 ? "derived" : "unknown";
}

function hasExternalSideEffect(action: string): boolean {
  return (
    action === "production_deploy" ||
    action === "external_send" ||
    action === "payment" ||
    action === "data_delete"
  );
}

function formatActionLabel(action: string | null | undefined): string {
  const labels: Record<string, string> = {
    production_deploy: "本番デプロイ",
    external_send: "外部送信",
    credential_request: "認証情報リクエスト",
    permission_change: "権限変更",
    privileged_agent_creation: "特権エージェント作成",
    build_context: "コンテキスト構築",
    approval_draft: "承認ドラフト",
    payment: "支払い",
    data_delete: "データ削除",
  };
  return action ? (labels[action] ?? action) : "特権操作";
}

function formatStatusLabel(status: string | null | undefined): string {
  const labels: Record<string, string> = {
    active: "進行中",
    at_risk: "リスクあり",
    blocked: "ブロック中",
    completed: "完了",
    paused: "一時停止",
    in_progress: "進行中",
    draft: "ドラフト",
    planning: "計画中",
    approval_ready: "承認準備完了",
    dispatch_preview: "ディスパッチプレビュー",
    done: "完了",
    verifying: "検証中",
    satisfied: "達成済み",
  };
  return status ? (labels[status] ?? status) : "未指定";
}

function stableLinkedRecords(context: PMAgentGoalContext) {
  return {
    goal_id: context.linked_records.goal_id,
    mission_ids: sortedUnique(context.linked_records.mission_ids),
    requirement_ids: sortedUnique(context.linked_records.requirement_ids),
    task_contract_ids: sortedUnique(context.linked_records.task_contract_ids),
    assignment_ids: sortedUnique(context.linked_records.assignment_ids),
    decision_ids: sortedUnique(context.linked_records.decision_ids),
    deliverable_ids: sortedUnique(context.linked_records.deliverable_ids),
    evidence_refs: sortedUnique(context.linked_records.evidence_refs),
  };
}

function deterministicApprovalKey(input: PMAgentApprovalDraftInput): string {
  const privilegedAction =
    input.guardrails.canonical_privileged_action ?? input.actionType;

  return hashJson({
    version: 1,
    actor_id: PM_AGENT_ACTOR_ID,
    goal_id: input.goalId,
    privileged_action: privilegedAction,
    linked_records: stableLinkedRecords(input.context),
  });
}

export function buildPMAgentApprovalDraftRecord(
  input: PMAgentApprovalDraftInput,
): PMAgentApprovalDraftRecord {
  const deterministicKey = deterministicApprovalKey(input);
  const approvalId = `appr_pm_${deterministicKey.slice(0, 24)}`;
  const idempotencyKey = `pm-agent-approval:${deterministicKey}`;
  const privilegedAction =
    input.guardrails.canonical_privileged_action ?? input.actionType;
  const privilegedActionLabel = formatActionLabel(privilegedAction);
  const linkedRecords = stableLinkedRecords(input.context);
  const evidenceRefs = linkedRecords.evidence_refs;
  const riskTier = riskTierForDraft(input);
  const createdAt = input.createdAt ?? new Date().toISOString();
  const why = input.guardrails.reasons.join(" ");
  const linkedRecordIds = [
    input.goalId,
    ...linkedRecords.mission_ids.slice(0, 3),
    ...linkedRecords.task_contract_ids.slice(0, 3),
    ...linkedRecords.assignment_ids.slice(0, 3),
    ...linkedRecords.decision_ids.slice(0, 3),
  ];

  const draft: PMAgentApprovalDraft = {
    draft_id: `approval_draft_${approvalId}`,
    approval_id: approvalId,
    idempotency_key: idempotencyKey,
    run_id: input.runId,
    goal_id: input.goalId,
    action_type: input.actionType,
    requested_by_actor_id: PM_AGENT_ACTOR_ID,
    decided_by_actor_id: null,
    status: "pending",
    recommended_decision: "ask_human",
    why,
    risk_tier: riskTier,
    evidence_count: evidenceRefs.length,
    evidence_refs: evidenceRefs,
    linked_records: linkedRecords,
    linked_record_ids: linkedRecordIds,
    created_at: createdAt,
  };

  const approval: Approval = {
    approval_id: approvalId,
    event_id: null,
    agent_id: PM_AGENT_ACTOR_ID,
    agent_display_name: "PMエージェント",
    run_id: input.runId,
    requested_by_actor_id: PM_AGENT_ACTOR_ID,
    decided_by_actor_id: null,
    action_summary: `PMエージェントが${privilegedActionLabel}の承認を要求`,
    action_detail:
      `対象操作: ${formatActionLabel(input.actionType)}。` +
      "PMエージェントはツール実行前に停止し、この承認レコードを準備しました。",
    why,
    policy_reason:
      `${privilegedActionLabel}は ${GOVERNANCE_POLICY_VERSION} により運用者承認が必要です。` +
      `一致ルール: ${input.guardrails.matched_rules.join(", ")}`,
    blast_radius:
      `目標 ${input.goalId}、ミッション ${linkedRecords.mission_ids.length}件、` +
      `タスク ${linkedRecords.task_contract_ids.length}件、割り当て ${linkedRecords.assignment_ids.length}件。`,
    reversible: privilegedAction === "production_deploy",
    external_side_effect: hasExternalSideEffect(privilegedAction),
    risk_tier: riskTierForApproval(riskTier),
    status: "pending",
    approver_ref: null,
    requested_at: createdAt,
    decided_at: null,
    approval_scope: "once",
    evidence_count: evidenceRefs.length,
    critical_relationship_confidence: confidenceForEvidence(evidenceRefs),
    before_state: `目標ステータス: ${formatStatusLabel(input.context.goal_status)}`,
    after_state: `${privilegedActionLabel}の運用者判断待ち`,
    configured_capability: "pm_agent_draft_only",
    effective_capability: "approval_packet_draft_only",
    observed_capability: "privileged_action_detected_no_execution",
    evidence_refs: evidenceRefs,
    linked_goal_id: linkedRecords.goal_id,
    linked_mission_ids: linkedRecords.mission_ids,
    linked_requirement_ids: linkedRecords.requirement_ids,
    linked_task_contract_ids: linkedRecords.task_contract_ids,
    linked_assignment_ids: linkedRecords.assignment_ids,
    linked_decision_ids: linkedRecords.decision_ids,
    linked_deliverable_ids: linkedRecords.deliverable_ids,
    pm_agent_metadata: {
      draft_id: `approval_draft_${approvalId}`,
      idempotency_key: idempotencyKey,
      canonical_privileged_action: input.guardrails.canonical_privileged_action,
      normalized_action_type: input.guardrails.normalized_action_type,
      recommended_decision: "ask_human",
      guardrail_status: input.guardrails.status,
      matched_rules: input.guardrails.matched_rules,
      trace_id: input.traceId,
      created_by_run_id: input.runId,
      updated_by_run_id: input.runId,
      policy_version: input.guardrails.policy_version,
    },
  };

  return { draft, approval };
}

export function buildPMAgentApprovalDraft(
  input: Omit<PMAgentApprovalDraftInput, "traceId">,
): PMAgentApprovalDraft {
  return buildPMAgentApprovalDraftRecord({ ...input, traceId: null }).draft;
}

export function approvalFromPMAgentDraft(input: {
  draft: PMAgentApprovalDraft;
  guardrails: PMAgentGuardrailDecision;
  context: PMAgentGoalContext;
  traceId?: string | null;
}): Approval {
  const { approval } = buildPMAgentApprovalDraftRecord({
    runId: input.draft.run_id,
    traceId: input.traceId ?? null,
    goalId: input.draft.goal_id,
    actionType: input.draft.action_type,
    guardrails: input.guardrails,
    context: input.context,
    createdAt: input.draft.created_at,
  });

  return {
    ...approval,
    approval_id: input.draft.approval_id,
    requested_at: input.draft.created_at,
    evidence_count: input.draft.evidence_count,
    evidence_refs: input.draft.evidence_refs,
    pm_agent_metadata: approval.pm_agent_metadata
      ? {
          ...approval.pm_agent_metadata,
          draft_id: input.draft.draft_id,
          idempotency_key: input.draft.idempotency_key,
          created_by_run_id: input.draft.run_id,
          updated_by_run_id: input.draft.run_id,
        }
      : undefined,
  };
}

export function persistPMAgentApprovalDraft(
  input: PMAgentApprovalDraftInput,
): PMAgentApprovalDraft {
  const record = buildPMAgentApprovalDraftRecord(input);
  const approval = db.upsertApproval(record.approval);

  return {
    ...record.draft,
    approval_id: approval.approval_id,
    decided_by_actor_id: null,
  };
}
