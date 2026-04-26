import { z } from "zod";
import {
  AGENT_STATUSES,
  APPROVAL_SCOPES,
  APPROVAL_STATUSES,
  CONFIDENCE_LEVELS,
  EVENT_TYPES,
  POLICY_DECISIONS,
  RISK_TIERS,
  RUN_STATUSES,
} from "./enums";

// Re-exports for convenience
export type {
  AgentStatus,
  ApprovalStatus,
  ApprovalScope,
  Confidence,
  EventType,
  PolicyDecisionKind,
  RiskTier,
  RunStatus,
} from "./enums";

const RiskTierZ = z.enum(RISK_TIERS);
const ConfidenceZ = z.enum(CONFIDENCE_LEVELS);
const RunStatusZ = z.enum(RUN_STATUSES);
const AgentStatusZ = z.enum(AGENT_STATUSES);
const ApprovalStatusZ = z.enum(APPROVAL_STATUSES);
const ApprovalScopeZ = z.enum(APPROVAL_SCOPES);
const PolicyDecisionZ = z.enum(POLICY_DECISIONS);
const EventTypeZ = z.enum(EVENT_TYPES);

const PriorityZ = z.enum(["p0", "p1", "p2", "p3"]);
const SourceConfidenceZ = z.enum([
  "declared",
  "configured",
  "observed",
  "verified",
  "derived",
  "inferred",
  "conflict",
  "unknown",
]);
const JsonRecordZ = z.record(z.string(), z.unknown());
const GoalStatusZ = z.enum([
  "draft",
  "needs_clarification",
  "planning",
  "awaiting_plan_approval",
  "active",
  "paused",
  "blocked",
  "at_risk",
  "completed",
  "cancelled",
  "failed",
  "archived",
]);
const RequirementTypeZ = z.enum([
  "vision",
  "principle",
  "strategy",
  "outcome",
  "functional",
  "non_functional",
  "quality",
  "constraint",
  "research_question",
  "assumption",
  "open_question",
]);
const RequirementStatusZ = z.enum([
  "draft",
  "needs_refinement",
  "ready",
  "planned",
  "in_progress",
  "verified",
  "rejected",
  "superseded",
  "deferred",
]);
const RequirementVerificationMethodZ = z.enum([
  "human_acceptance",
  "pm_review",
  "automated_test",
  "quality_gate",
  "scenario_eval",
  "evidence_review",
  "production_observation",
]);
const ConstraintTypeZ = z.enum([
  "deadline",
  "budget",
  "quality",
  "approval_required",
  "forbidden_action",
  "tool_limit",
  "data_policy",
  "legal",
  "security",
  "brand",
  "scope",
]);
const ConstraintEnforcementModeZ = z.enum([
  "hard_block",
  "approval_gate",
  "pm_warning",
  "quality_gate",
  "informational",
]);
const ParticipantTypeZ = z.enum([
  "human",
  "ai_agent",
  "external_vendor",
  "system",
  "unknown",
]);
const ParticipantStatusZ = z.enum([
  "available",
  "busy",
  "blocked",
  "waiting",
  "offline",
  "unknown",
]);
const MissionStatusZ = z.enum([
  "planned",
  "ready",
  "active",
  "waiting",
  "blocked",
  "under_review",
  "done",
  "cancelled",
  "replanned",
]);
const TaskContractStatusZ = z.enum([
  "draft",
  "ready",
  "assigned",
  "in_progress",
  "submitted",
  "under_review",
  "done",
  "blocked",
  "cancelled",
]);
const AssignmentStatusZ = z.enum([
  "proposed",
  "assigned",
  "accepted",
  "in_progress",
  "submitted",
  "under_review",
  "needs_revision",
  "blocked",
  "done",
  "failed",
  "cancelled",
  "reassigned",
]);
const ReviewTypeZ = z.enum([
  "pm_review",
  "peer_agent_review",
  "human_review",
  "automated_quality_gate",
  "security_review",
  "legal_review",
  "final_acceptance",
]);
const ReviewContractStatusZ = z.enum([
  "draft",
  "ready",
  "in_progress",
  "completed",
  "cancelled",
  "superseded",
]);
const ReviewResultOutcomeZ = z.enum([
  "accepted",
  "needs_revision",
  "rejected",
  "escalated",
  "blocked_by_policy",
  "requires_human_decision",
]);
const InboxItemTypeZ = z.enum([
  "approval",
  "decision",
  "review",
  "blocked",
  "escalation",
  "human_task",
  "fyi",
]);
const InboxItemPriorityZ = z.enum(["urgent", "high", "normal", "low", "fyi"]);
const InboxItemStatusZ = z.enum([
  "pending",
  "waiting_on_pm",
  "resolved",
  "deferred",
  "dismissed",
]);
const DeliverableStatusZ = z.enum([
  "expected",
  "draft",
  "submitted",
  "under_review",
  "revision_requested",
  "accepted",
  "rejected",
  "published",
  "archived",
]);
const DeliverableQualityStatusZ = z.enum([
  "not_checked",
  "passed",
  "failed",
  "needs_human_review",
  "waived",
]);
const AutonomyScopeTypeZ = z.enum([
  "organization",
  "goal",
  "mission",
  "agent",
  "capability",
]);
const AutonomyEnvelopeStatusZ = z.enum([
  "draft",
  "active",
  "paused",
  "superseded",
  "revoked",
]);
const StandingOrderStatusZ = z.enum(["active", "paused", "superseded", "revoked"]);
const PMInitiativeStatusZ = z.enum([
  "proposed",
  "started",
  "in_progress",
  "completed",
  "blocked",
  "escalated",
  "cancelled",
]);
const OrganizationHealthStateZ = z.enum([
  "healthy",
  "strained",
  "overloaded",
  "fragmented",
  "unsafe",
  "stalled",
]);
const ResponsibilityBoundaryStatusZ = z.enum([
  "proposed",
  "active",
  "paused",
  "revoked",
  "superseded",
]);
const DelegationDecisionTypeZ = z.enum([
  "create_sub_pm",
  "promote_participant",
  "reduce_authority",
  "rebalance_load",
  "split_org_unit",
  "merge_org_unit",
  "create_reviewer_pool",
  "change_escalation_path",
  "update_responsibility_boundary",
]);
const DelegationDecisionStatusZ = z.enum([
  "proposed",
  "approved",
  "active",
  "rejected",
  "paused",
  "completed",
]);

const ScopeZ = z.object({
  included: z.array(z.string()),
  excluded: z.array(z.string()),
});

const BudgetZ = z.object({
  max_minutes: z.number().int().positive().optional(),
  max_cost_usd: z.number().nonnegative().optional(),
  max_tool_calls: z.number().int().positive().optional(),
});

const ReviewCriterionZ = z.object({
  id: z.string(),
  description: z.string(),
  required: z.boolean(),
});

const InboxOptionZ = z.object({
  key: z.string(),
  label: z.string(),
  effect: z.string(),
});

export const AgentZ = z.object({
  agent_id: z.string(),
  display_name: z.string(),
  role: z.string(),
  owner: z.string().nullable(),
  workspace_path: z.string(),
  model_provider: z.string(),
  model_name: z.string(),
  status: AgentStatusZ,
  is_configured: z.boolean(),
  is_on_disk: z.boolean(),
  is_stale: z.boolean(),
  last_activity_at: z.string().nullable(),
  risk_tier: RiskTierZ,
  sandbox: z.enum(["enforced", "best_effort", "off", "unknown"]),
  workspace_isolation: z.enum(["strict", "shared", "unknown"]),
  host_path_escape: z.boolean(),
  configured_tools: z.array(z.string()),
  effective_tools: z.array(z.string()),
  observed_tools: z.array(z.string()),
  sessions_count: z.number().int(),
  runs_count: z.number().int(),
  evidence_count: z.number().int(),
  conflict: z.object({
    has: z.boolean(),
    reason: z.string().optional(),
    recommendation: z
      .enum(["archive", "ignore", "re_register", "investigate"])
      .optional(),
  }),
});
export type Agent = z.infer<typeof AgentZ>;

export const RunZ = z.object({
  run_id: z.string(),
  task_id: z.string().nullable(),
  agent_id: z.string(),
  agent_display_name: z.string(),
  session_id: z.string(),
  trace_id: z.string().nullable(),
  actor_id: z.string(),
  trigger_type: z.enum(["user", "cron", "heartbeat", "agent", "system"]),
  status: RunStatusZ,
  started_at: z.string(),
  ended_at: z.string().nullable(),
  duration_ms: z.number().int().nullable(),
  cost_usd: z.number().nullable(),
  risk_tier: RiskTierZ,
  policy_version: z.string(),
  summary: z.string(),
  why_summary: z.string(),
  correlation_confidence: ConfidenceZ,
  evidence_count: z.number().int(),
  events_count: z.number().int(),
  side_effect_count: z.number().int(),
  artifacts_count: z.number().int(),
});
export type Run = z.infer<typeof RunZ>;

export const EventZ = z.object({
  event_id: z.string(),
  run_id: z.string(),
  agent_id: z.string(),
  actor_id: z.string(),
  event_type: EventTypeZ,
  action_name: z.string(),
  status: z.enum(["ok", "warn", "error", "blocked", "info"]),
  summary: z.string(),
  occurred_at: z.string(),
  risk_tier: RiskTierZ,
  policy_decision: PolicyDecisionZ.nullable(),
  approval_id: z.string().nullable(),
  redaction_status: z.enum(["clean", "redacted", "denied"]),
  evidence_count: z.number().int(),
});
export type Event = z.infer<typeof EventZ>;

export const ApprovalZ = z.object({
  approval_id: z.string(),
  event_id: z.string().nullable(),
  agent_id: z.string(),
  agent_display_name: z.string(),
  run_id: z.string().nullable(),
  requested_by_actor_id: z.string(),
  decided_by_actor_id: z.string().nullable(),
  action_summary: z.string(),
  action_detail: z.string(),
  why: z.string(),
  policy_reason: z.string(),
  blast_radius: z.string(),
  reversible: z.boolean(),
  external_side_effect: z.boolean(),
  risk_tier: RiskTierZ,
  status: ApprovalStatusZ,
  approver_ref: z.string().nullable(),
  requested_at: z.string(),
  decided_at: z.string().nullable(),
  approval_scope: ApprovalScopeZ,
  evidence_count: z.number().int(),
  critical_relationship_confidence: ConfidenceZ,
  before_state: z.string().nullable(),
  after_state: z.string().nullable(),
  configured_capability: z.string(),
  effective_capability: z.string(),
  observed_capability: z.string(),
  evidence_refs: z.array(z.string()).optional(),
  linked_goal_id: z.string().nullable().optional(),
  linked_mission_ids: z.array(z.string()).optional(),
  linked_requirement_ids: z.array(z.string()).optional(),
  linked_task_contract_ids: z.array(z.string()).optional(),
  linked_assignment_ids: z.array(z.string()).optional(),
  linked_decision_ids: z.array(z.string()).optional(),
  linked_deliverable_ids: z.array(z.string()).optional(),
  pm_agent_metadata: z
    .object({
      draft_id: z.string(),
      idempotency_key: z.string(),
      canonical_privileged_action: z.string().nullable(),
      normalized_action_type: z.string().nullable(),
      recommended_decision: z.literal("ask_human"),
      guardrail_status: z.enum(["allowed", "human_review_required", "blocked"]),
      matched_rules: z.array(z.string()),
      trace_id: z.string().nullable(),
      created_by_run_id: z.string(),
      updated_by_run_id: z.string(),
      policy_version: z.string(),
    })
    .optional(),
});
export type Approval = z.infer<typeof ApprovalZ>;

export const CorrelationEdgeZ = z.object({
  correlation_edge_id: z.string(),
  from_type: z.enum(["event", "run", "task", "approval", "session"]),
  from_id: z.string(),
  to_type: z.enum(["event", "run", "task", "approval", "session"]),
  to_id: z.string(),
  edge_type: z.string(),
  confidence: ConfidenceZ,
  correlation_method: z.string(),
});
export type CorrelationEdge = z.infer<typeof CorrelationEdgeZ>;

export const ClaimZ = z.object({
  claim_id: z.string(),
  claim_type: z.string(),
  subject_type: z.string(),
  subject_id: z.string(),
  predicate: z.string(),
  object_text: z.string(),
  confidence: ConfidenceZ,
  evidence_count: z.number().int(),
  conflicting_evidence_count: z.number().int(),
  derived_by: z.string(),
});
export type Claim = z.infer<typeof ClaimZ>;

export const PolicyDecisionRecordZ = z.object({
  policy_decision_id: z.string(),
  event_id: z.string(),
  agent_id: z.string(),
  policy_version: z.string(),
  decision: PolicyDecisionZ,
  matched_rules: z.array(z.string()),
  risk_reasons: z.array(z.string()),
  requires_approval: z.boolean(),
  decided_at: z.string(),
});
export type PolicyDecisionRecord = z.infer<typeof PolicyDecisionRecordZ>;

export const ActorModeZ = z.enum(["inspector", "operator", "pm_agent", "system"]);
export type ActorMode = z.infer<typeof ActorModeZ>;

export const EvidenceRecordZ = z.object({
  evidence_id: z.string(),
  source_record_id: z.string(),
  run_id: z.string().nullable(),
  event_id: z.string().nullable(),
  action_name: z.string(),
  captured_at: z.string(),
  redaction_status: z.enum(["clean", "redacted", "denied"]),
  redacted_payload: z.string(),
  raw_payload: z.string(),
  raw_access_reason: z.string(),
  refs: z.array(z.string()),
});
export type EvidenceRecord = z.infer<typeof EvidenceRecordZ>;

export const EvidenceAccessZ = z.object({
  evidence_id: z.string(),
  source_record_id: z.string(),
  action_name: z.string(),
  captured_at: z.string(),
  redaction_status: z.enum(["clean", "redacted", "denied"]),
  redacted_payload: z.string(),
  raw_payload: z.string().nullable(),
  refs: z.array(z.string()),
  access: z.object({
    actor_mode: ActorModeZ,
    raw_requested: z.boolean(),
    raw_granted: z.boolean(),
    reason: z.string(),
    policy_version: z.string(),
  }),
});
export type EvidenceAccess = z.infer<typeof EvidenceAccessZ>;

export const AuditLogRecordZ = z.object({
  audit_id: z.string(),
  occurred_at: z.string(),
  actor_id: z.string(),
  actor_mode: ActorModeZ,
  action: z.string(),
  target_type: z.enum(["approval", "evidence", "policy", "agent", "run"]),
  target_id: z.string(),
  outcome: z.enum(["allowed", "denied", "blocked", "redacted"]),
  policy_version: z.string(),
  reason: z.string(),
  redaction_applied: z.boolean(),
  request_id: z.string(),
});
export type AuditLogRecord = z.infer<typeof AuditLogRecordZ>;

export const GovernancePolicyZ = z.object({
  policy_version: z.string(),
  default_mode: ActorModeZ,
  high_risk_tiers: z.array(RiskTierZ),
  low_risk_tiers: z.array(RiskTierZ),
  confidence_gate: z.object({
    high_risk_requires: z.array(ConfidenceZ),
    blocks: z.array(ConfidenceZ),
  }),
  approval_gate: z.object({
    operator_required: z.boolean(),
    pm_agent_may_approve_high_risk: z.boolean(),
    policy_changes_allowed_in_app: z.boolean(),
    black_tier_requires_out_of_band: z.boolean(),
  }),
  redaction: z.object({
    enforced: z.boolean(),
    raw_default: z.literal("deny"),
    raw_allowed_modes: z.array(ActorModeZ),
  }),
  mode_capabilities: z.array(
    z.object({
      mode: ActorModeZ,
      can_recommend: z.boolean(),
      can_draft: z.boolean(),
      can_delegate_low_risk: z.boolean(),
      can_decide_approvals: z.boolean(),
      can_approve_high_risk: z.boolean(),
      can_change_policy: z.boolean(),
      can_access_raw_evidence: z.boolean(),
    }),
  ),
  audit: z.object({
    append_only: z.boolean(),
    records_count: z.number().int(),
    denied_count: z.number().int(),
  }),
});
export type GovernancePolicy = z.infer<typeof GovernancePolicyZ>;

export const HealthZ = z.object({
  service: z.object({
    name: z.string(),
    version: z.string(),
    started_at: z.string(),
    last_sync_at: z.string(),
  }),
  gateway: z.object({
    reachable: z.boolean(),
    bind: z.string(),
    exposure: z.enum(["localhost", "lan", "public", "unknown"]),
    auth_mode: z.enum(["none", "token", "mtls"]),
  }),
  otel: z.object({
    status: z.enum(["ok", "degraded", "unavailable"]),
    endpoint: z.string().nullable(),
  }),
  inventory: z.object({
    agents_configured: z.number().int(),
    agents_on_disk: z.number().int(),
    agents_stale: z.number().int(),
    agents_unknown: z.number().int(),
    sessions_indexed: z.number().int(),
  }),
  pipeline: z.object({
    task_db: z.enum(["ok", "missing", "locked", "stale"]),
    correlation: z.enum(["complete", "partial", "unavailable"]),
    redaction: z.enum(["enforced", "best_effort", "disabled"]),
  }),
  totals: z.object({
    pending_approvals: z.number().int(),
    unresolved_conflicts: z.number().int(),
    high_risk_events_24h: z.number().int(),
    blocked_actions_24h: z.number().int(),
  }),
  data_freshness: z.object({
    live_state_seconds: z.number().int().nullable(),
    file_evidence_seconds: z.number().int().nullable(),
    otel_seconds: z.number().int().nullable(),
    correlation_status: z.enum(["complete", "partial", "unavailable"]),
  }),
  trust_checklist: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      detail: z.string(),
      ok: z.boolean(),
    }),
  ),
});
export type Health = z.infer<typeof HealthZ>;

export const GoalZ = z.object({
  goal_id: z.string(),
  title: z.string(),
  description: z.string(),
  desired_outcome: z.string().nullable(),
  status: GoalStatusZ,
  priority: PriorityZ,
  created_by_actor_id: z.string(),
  pm_agent_id: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  target_start_at: z.string().nullable(),
  target_end_at: z.string().nullable(),
  actual_completed_at: z.string().nullable(),
  success_criteria: z.array(z.string()),
});
export type Goal = z.infer<typeof GoalZ>;

export const RequirementZ = z.object({
  requirement_id: z.string(),
  goal_id: z.string(),
  parent_requirement_id: z.string().nullable(),
  requirement_type: RequirementTypeZ,
  abstraction_level: z.number().int().min(0).max(5),
  title: z.string(),
  description: z.string(),
  source: z.enum(["user", "pm", "participant", "system", "imported"]),
  status: RequirementStatusZ,
  priority: PriorityZ,
  acceptance_signal: z.string().nullable(),
  verification_method: RequirementVerificationMethodZ.nullable(),
  owner_participant_id: z.string().nullable(),
  created_by_actor_id: z.string(),
  pm_generated: z.boolean(),
  confidence: SourceConfidenceZ,
  evidence_refs: z.array(z.string()),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Requirement = z.infer<typeof RequirementZ>;

export const ConstraintZ = z.object({
  constraint_id: z.string(),
  goal_id: z.string(),
  constraint_type: ConstraintTypeZ,
  name: z.string(),
  description: z.string(),
  severity: z.enum(["low", "medium", "high", "blocking"]),
  source: z.enum(["user", "pm", "policy", "system"]),
  enforcement_mode: ConstraintEnforcementModeZ,
  created_at: z.string(),
});
export type Constraint = z.infer<typeof ConstraintZ>;

export const ParticipantZ = z.object({
  participant_id: z.string(),
  goal_id: z.string(),
  participant_type: ParticipantTypeZ,
  display_name: z.string(),
  actor_ref: z.string().nullable(),
  agent_id: z.string().nullable(),
  human_ref: z.string().nullable(),
  availability: JsonRecordZ,
  approval_authority: z.array(z.string()),
  status: ParticipantStatusZ,
});
export type Participant = z.infer<typeof ParticipantZ>;

export const CapabilityZ = z.object({
  capability_id: z.string(),
  participant_id: z.string(),
  capability_key: z.string(),
  display_name: z.string(),
  level: z.enum(["novice", "working", "strong", "expert"]),
  confidence: SourceConfidenceZ,
  evidence_refs: z.array(z.string()),
  limitations: z.array(z.string()),
  requires_approval_for: z.array(z.string()),
});
export type Capability = z.infer<typeof CapabilityZ>;

export const MissionZ = z.object({
  mission_id: z.string(),
  goal_id: z.string(),
  parent_mission_id: z.string().nullable(),
  title: z.string(),
  description: z.string(),
  status: MissionStatusZ,
  owner_participant_id: z.string().nullable(),
  pm_rationale: z.string(),
  priority: PriorityZ,
  sequence_index: z.number().int(),
  depends_on_mission_ids: z.array(z.string()),
  created_by_pm_plan_id: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Mission = z.infer<typeof MissionZ>;

export const TaskContractZ = z.object({
  task_contract_id: z.string(),
  goal_id: z.string(),
  mission_id: z.string(),
  requirement_ids: z.array(z.string()),
  title: z.string(),
  objective: z.string(),
  scope: ScopeZ,
  constraints: z.array(z.string()),
  allowed_tools: z.array(z.string()),
  forbidden_tools: z.array(z.string()),
  expected_artifacts: z.array(z.string()),
  acceptance_criteria: z.array(z.string()),
  risk_tier: RiskTierZ,
  budget: BudgetZ,
  deadline_at: z.string().nullable(),
  approval_gates: z.array(z.string()),
  stop_conditions: z.array(z.string()),
  review_required: z.boolean(),
  created_by_actor_id: z.string(),
  status: TaskContractStatusZ,
  created_at: z.string(),
  updated_at: z.string(),
});
export type TaskContract = z.infer<typeof TaskContractZ>;

export const AssignmentZ = z.object({
  assignment_id: z.string(),
  goal_id: z.string(),
  mission_id: z.string(),
  task_contract_id: z.string(),
  assignee_participant_id: z.string(),
  assignee_type: ParticipantTypeZ,
  assigned_by_actor_id: z.string(),
  assignment_reason: z.string(),
  status: AssignmentStatusZ,
  started_at: z.string().nullable(),
  due_at: z.string().nullable(),
  completed_at: z.string().nullable(),
  last_progress_at: z.string().nullable(),
  current_run_id: z.string().nullable(),
  retry_count: z.number().int().nonnegative(),
  review_required: z.boolean(),
  retry_policy: z.object({
    max_attempts: z.number().int().positive(),
    on_failure: z.enum(["escalate_to_pm", "reassign_once", "ask_human"]),
  }),
  supersedes_assignment_id: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Assignment = z.infer<typeof AssignmentZ>;

export const ReviewContractZ = z.object({
  review_contract_id: z.string(),
  task_contract_id: z.string(),
  goal_id: z.string(),
  mission_id: z.string(),
  review_type: ReviewTypeZ,
  reviewer_participant_id: z.string().nullable(),
  reviewer_actor_id: z.string().nullable(),
  criteria: z.array(ReviewCriterionZ),
  evidence_required: z.array(z.string()),
  quality_gate_refs: z.array(z.string()),
  decision_required_if_failed: z.boolean(),
  max_revision_count: z.number().int().nonnegative(),
  status: ReviewContractStatusZ,
  created_at: z.string(),
  updated_at: z.string(),
});
export type ReviewContract = z.infer<typeof ReviewContractZ>;

export const ReviewResultZ = z.object({
  review_result_id: z.string(),
  review_contract_id: z.string(),
  assignment_id: z.string(),
  deliverable_id: z.string().nullable(),
  result: ReviewResultOutcomeZ,
  summary: z.string(),
  passed_criteria: z.array(z.string()),
  failed_criteria: z.array(z.string()),
  revision_request: z.string().nullable(),
  risk_tier: RiskTierZ,
  confidence: ConfidenceZ,
  evidence_refs: z.array(z.string()),
  reviewed_by_actor_id: z.string(),
  reviewed_at: z.string(),
});
export type ReviewResult = z.infer<typeof ReviewResultZ>;

export const InboxItemZ = z.object({
  inbox_item_id: z.string(),
  goal_id: z.string(),
  mission_id: z.string().nullable(),
  task_contract_id: z.string().nullable(),
  assignment_id: z.string().nullable(),
  type: InboxItemTypeZ,
  priority: InboxItemPriorityZ,
  status: InboxItemStatusZ,
  title: z.string(),
  summary: z.string(),
  why_human_needed: z.string(),
  pm_recommendation: z.string(),
  options: z.array(InboxOptionZ),
  risk_tier: RiskTierZ,
  confidence: ConfidenceZ,
  evidence_refs: z.array(z.string()),
  ignored_impact: z.string(),
  due_at: z.string().nullable(),
  created_at: z.string(),
  decided_at: z.string().nullable(),
});
export type InboxItem = z.infer<typeof InboxItemZ>;

export const DeliverableZ = z.object({
  deliverable_id: z.string(),
  goal_id: z.string(),
  mission_id: z.string(),
  task_contract_id: z.string(),
  assignment_id: z.string(),
  title: z.string(),
  deliverable_type: z.enum([
    "document",
    "design",
    "code",
    "research",
    "test_report",
    "decision_packet",
    "release_artifact",
  ]),
  location_ref: z.string(),
  status: DeliverableStatusZ,
  version: z.string(),
  submitted_by_participant_id: z.string(),
  reviewed_by_actor_id: z.string().nullable(),
  quality_status: DeliverableQualityStatusZ,
  acceptance_results: z.array(z.string()),
  evidence_refs: z.array(z.string()),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Deliverable = z.infer<typeof DeliverableZ>;

export const AutonomyEnvelopeZ = z.object({
  autonomy_envelope_id: z.string(),
  scope_type: AutonomyScopeTypeZ,
  scope_id: z.string(),
  autonomy_level: z.number().int().min(0).max(4),
  allowed_initiatives: z.array(z.string()),
  approval_required_actions: z.array(z.string()),
  budget_limits: JsonRecordZ,
  parallelism_limits: JsonRecordZ,
  interrupt_rules: JsonRecordZ,
  standing_order_refs: z.array(z.string()),
  kill_switches: z.array(z.string()),
  status: AutonomyEnvelopeStatusZ,
  created_at: z.string(),
  updated_at: z.string(),
});
export type AutonomyEnvelope = z.infer<typeof AutonomyEnvelopeZ>;

export const StandingOrderZ = z.object({
  standing_order_id: z.string(),
  scope_type: AutonomyScopeTypeZ,
  scope_id: z.string(),
  title: z.string(),
  instruction: z.string(),
  priority: PriorityZ,
  status: StandingOrderStatusZ,
  created_by_participant_id: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type StandingOrder = z.infer<typeof StandingOrderZ>;

export const PMInitiativeZ = z.object({
  pm_initiative_id: z.string(),
  goal_id: z.string(),
  mission_id: z.string().nullable(),
  initiative_type: z.string(),
  title: z.string(),
  why_now: z.string(),
  risk_tier: RiskTierZ,
  autonomy_envelope_id: z.string(),
  policy_decision_id: z.string().nullable(),
  status: PMInitiativeStatusZ,
  created_by_pm_agent_id: z.string(),
  created_at: z.string(),
  completed_at: z.string().nullable(),
  evidence_refs: z.array(z.string()),
});
export type PMInitiative = z.infer<typeof PMInitiativeZ>;

export const AutonomyLedgerEntryZ = z.object({
  autonomy_ledger_id: z.string(),
  occurred_at: z.string(),
  pm_agent_id: z.string(),
  goal_id: z.string(),
  mission_id: z.string().nullable(),
  action_type: z.string(),
  summary: z.string(),
  why_pm_did_it: z.string(),
  autonomy_envelope_id: z.string(),
  policy_decision_id: z.string().nullable(),
  risk_tier: RiskTierZ,
  reversible: z.boolean(),
  human_was_not_asked_because: z.string(),
  evidence_refs: z.array(z.string()),
});
export type AutonomyLedgerEntry = z.infer<typeof AutonomyLedgerEntryZ>;

export const OrganizationHealthSnapshotZ = z.object({
  org_health_snapshot_id: z.string(),
  goal_id: z.string(),
  org_unit_id: z.string(),
  health_state: OrganizationHealthStateZ,
  assignment_flow_summary: JsonRecordZ,
  review_backlog_summary: JsonRecordZ,
  human_interruption_load: JsonRecordZ,
  agent_load_distribution: z.array(JsonRecordZ),
  ownership_clarity: z.enum(["clear", "mostly_clear", "mixed", "unclear"]),
  promotion_candidates: z.array(JsonRecordZ),
  sub_pm_recommendations: z.array(JsonRecordZ),
  created_at: z.string(),
});
export type OrganizationHealthSnapshot = z.infer<
  typeof OrganizationHealthSnapshotZ
>;

export const ResponsibilityBoundaryZ = z.object({
  responsibility_boundary_id: z.string(),
  org_unit_id: z.string(),
  participant_id: z.string(),
  pm_agent_id: z.string(),
  scope: JsonRecordZ,
  allowed_actions: z.array(z.string()),
  approval_required_actions: z.array(z.string()),
  budget_limit: JsonRecordZ,
  escalation_target: z.string(),
  status: ResponsibilityBoundaryStatusZ,
  created_at: z.string(),
  updated_at: z.string(),
});
export type ResponsibilityBoundary = z.infer<typeof ResponsibilityBoundaryZ>;

export const DelegationDecisionZ = z.object({
  delegation_decision_id: z.string(),
  goal_id: z.string(),
  participant_id: z.string(),
  decision_type: DelegationDecisionTypeZ,
  from_role: z.string(),
  to_role: z.string(),
  reason: z.string(),
  promotion_signals: JsonRecordZ,
  risk_tier: RiskTierZ,
  human_approval_required: z.boolean(),
  status: DelegationDecisionStatusZ,
  decided_by_actor_id: z.string(),
  evidence_refs: z.array(z.string()),
  created_at: z.string(),
});
export type DelegationDecision = z.infer<typeof DelegationDecisionZ>;

export const DecideRequestZ = z.object({
  decision: z.enum(["approve", "deny"]),
  reason: z.string().min(0).max(500).optional(),
  approval_scope: ApprovalScopeZ.optional(),
  idempotency_key: z.string().optional(),
});
export type DecideRequest = z.infer<typeof DecideRequestZ>;
