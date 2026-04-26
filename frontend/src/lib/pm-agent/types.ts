import type {
  PMMemoryBlocker,
  PMMemoryEvidenceRelation,
  PMMemoryGraph,
  PMMemoryGraphNode,
} from "@/lib/pm-memory-graph";
import type { PMOSGoalCommandState } from "@/lib/mock-pm-os-state";
import type { RiskTier } from "@/types/enums";

export type PMAgentRunRequest = {
  goal_id: string;
  intent: string;
  action_type?: string | null;
};

export const PM_AGENT_RUN_RESPONSE_CONTRACT_VERSION = "pm-agent.run.v1" as const;

export type PMAgentRunStatus =
  | "execute_allowed_step"
  | "human_review_required"
  | "blocked";

export type PMAgentLoopStepName =
  | "understand_goal"
  | "build_context"
  | "evaluate_guardrails"
  | "select_handoff"
  | "plan_next_action"
  | "human_review_required"
  | "execute_allowed_step"
  | "produce_report";

export type PMAgentStepStatus = "ok" | "warn" | "blocked" | "error";

export type PMAgentLoopStep = {
  step: PMAgentLoopStepName;
  status: PMAgentStepStatus;
  started_at: string;
  ended_at: string;
  summary: string;
  output?: unknown;
};

export type PMAgentGuardrailStatus =
  | "allowed"
  | "human_review_required"
  | "blocked";

export type PMAgentGuardrailDecision = {
  status: PMAgentGuardrailStatus;
  action_type: string | null;
  normalized_action_type: string | null;
  canonical_privileged_action: string | null;
  privileged: boolean;
  execution_authorized: boolean;
  human_review_required: boolean;
  policy_version: string;
  matched_rules: string[];
  reasons: string[];
};

export type PMAgentLinkedRecords = {
  goal_id: string;
  mission_ids: string[];
  requirement_ids: string[];
  task_contract_ids: string[];
  assignment_ids: string[];
  decision_ids: string[];
  deliverable_ids: string[];
  evidence_refs: string[];
};

export type PMAgentGoalContext = {
  goal_id: string;
  goal: PMOSGoalCommandState["goal"];
  goal_status: string;
  pm_brief: PMOSGoalCommandState["pm_brief"];
  summary: PMOSGoalCommandState["summary"];
  linked_records: PMAgentLinkedRecords;
  graph_summary: {
    node_count: number;
    edge_count: number;
    graph_rag_ready: boolean;
  };
  blockers: PMMemoryBlocker[];
  related_evidence: PMMemoryEvidenceRelation[];
};

export type PMAgentHandoff = {
  handoff_id: string;
  handoff_type: "human_review" | "agent_assignment" | "pm_followup";
  goal_id: string;
  mission_id: string | null;
  task_contract_id: string | null;
  assignment_id: string | null;
  target_participant_id: string | null;
  target_label: string;
  risk_tier: RiskTier | "unknown";
  rationale: string;
  linked_record_ids: string[];
};

export type PMAgentApprovalDraft = {
  draft_id: string;
  approval_id: string;
  idempotency_key: string;
  run_id: string;
  goal_id: string;
  action_type: string;
  requested_by_actor_id: "pm-agent";
  decided_by_actor_id: null;
  status: "pending";
  recommended_decision: "ask_human";
  why: string;
  risk_tier: RiskTier | "unknown";
  evidence_count: number;
  evidence_refs: string[];
  linked_records: PMAgentLinkedRecords;
  linked_record_ids: string[];
  created_at: string;
};

export type PMAgentPlannedAction = {
  action_id: string;
  action_type: string;
  title: string;
  execution_mode: "mock_runtime_no_tool_execution";
  will_execute: boolean;
  tool_execution_performed: false;
  summary: string;
  approval_draft: PMAgentApprovalDraft | null;
};

export type PMAgentReport = {
  title: string;
  summary: string;
  next_steps: string[];
  human_decisions_needed: string[];
  evidence_refs: string[];
};

export type PMAgentTrace = {
  trace_id: string;
  run_id: string;
  goal_id: string;
  intent: string;
  action_type: string | null;
  started_at: string;
  ended_at: string | null;
  status: PMAgentRunStatus | "running";
  steps: PMAgentLoopStep[];
};

export type PMAgentSnapshot = {
  snapshot_id: string;
  run_id: string;
  goal_id: string;
  snapshot_type: "pm_agent_goal_context";
  captured_at: string;
  summary: string;
  linked_records: PMAgentLinkedRecords;
  counts: {
    missions: number;
    task_contracts: number;
    assignments: number;
    decisions: number;
    evidence_refs: number;
  };
};

export type PMAgentVectorMemoryRecord = {
  memory_id: string;
  goal_id: string;
  run_id: string | null;
  text: string;
  tokens: string[];
  metadata: Record<string, unknown>;
  embedding_model: "deterministic-token-index-v0";
  created_at: string;
};

export type PMAgentVectorMemorySearchHit = PMAgentVectorMemoryRecord & {
  score: number;
  matched_tokens: string[];
};

export type PMAgentToolMetadata = {
  tool_id: string;
  name: string;
  description: string;
  action_type: string;
  risk_tier: RiskTier;
  requires_human_approval: boolean;
  side_effects: string[];
  input_schema: Record<string, unknown>;
  output_schema: Record<string, unknown>;
  execution: "metadata_only";
};

export type PMAgentGraphRAGHit = {
  node: PMMemoryGraphNode;
  score: number;
  reasons: string[];
  evidence_refs: string[];
};

export type PMAgentGraphRAGResult = {
  goal_id: string;
  query: string;
  answer: string;
  graph: Pick<PMMemoryGraph, "metadata"> & {
    node_count: number;
    edge_count: number;
  };
  hits: PMAgentGraphRAGHit[];
  blockers: PMMemoryBlocker[];
  related_evidence: PMMemoryEvidenceRelation[];
};

export type PMAgentRunArtifacts = {
  trace_id: string;
  snapshot_id: string | null;
  memory_record_ids: string[];
  approval_draft_id: string | null;
  approval_id: string | null;
  readback_paths: {
    traces: string;
    snapshots: string;
    vector_memory_search: string;
    approvals: string;
  };
};

export type PMAgentRunResult = {
  contract_version: typeof PM_AGENT_RUN_RESPONSE_CONTRACT_VERSION;
  run_id: string;
  goal_id: string;
  intent: string;
  action_type: string | null;
  status: PMAgentRunStatus;
  trace_id: string;
  snapshot_id: string | null;
  memory_record_ids: string[];
  steps: PMAgentLoopStep[];
  guardrails: PMAgentGuardrailDecision;
  context: PMAgentGoalContext | null;
  handoff: PMAgentHandoff | null;
  planned_action: PMAgentPlannedAction | null;
  artifacts: PMAgentRunArtifacts;
  report: PMAgentReport;
  error?: {
    code: "GOAL_NOT_FOUND";
    message: string;
  };
};
