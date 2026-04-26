import type {
  Assignment,
  AutonomyEnvelope,
  AutonomyLedgerEntry,
  Capability,
  Constraint,
  DelegationDecision,
  Deliverable,
  Goal,
  InboxItem,
  Mission,
  OrganizationHealthSnapshot,
  Participant,
  PMInitiative,
  Requirement,
  ResponsibilityBoundary,
  StandingOrder,
  TaskContract,
} from "@/types/entities";
import { localizeMockData } from "@/lib/mock-japanese";

const BASE_TIME = Date.now();
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

type IdempotencyRecord = {
  key: string;
  action: string;
  target_id: string;
  response: unknown;
  created_at: string;
};

export type PMOSState = {
  goals: Goal[];
  requirements: Requirement[];
  constraints: Constraint[];
  participants: Participant[];
  capabilities: Capability[];
  missions: Mission[];
  task_contracts: TaskContract[];
  assignments: Assignment[];
  inbox_items: InboxItem[];
  deliverables: Deliverable[];
  autonomy_envelopes: AutonomyEnvelope[];
  standing_orders: StandingOrder[];
  pm_initiatives: PMInitiative[];
  autonomy_ledger: AutonomyLedgerEntry[];
  org_health_snapshots: OrganizationHealthSnapshot[];
  responsibility_boundaries: ResponsibilityBoundary[];
  delegation_decisions: DelegationDecision[];
  idempotency_records: IdempotencyRecord[];
};

export type PMOSGoalSummary = Goal & {
  progress_percent: number;
  blocked_assignment_count: number;
  pending_decision_count: number;
  next_checkpoint_at: string | null;
  pm_recommendation: string;
};

export type PMOSGoalCommandState = {
  goal: Goal;
  summary: {
    progress_percent: number;
    pm_confidence: "exact" | "derived" | "inferred" | "conflict" | "unknown";
    next_human_action: string | null;
    next_checkpoint_at: string | null;
    blocked_assignment_count: number;
    active_assignment_count: number;
  };
  pm_brief: {
    summary: string;
    recommendation: string;
    next_actions: string[];
  };
  requirements: Requirement[];
  constraints: Constraint[];
  participants: Participant[];
  capabilities: Capability[];
  missions: Mission[];
  task_contracts: TaskContract[];
  assignments: Assignment[];
  pending_decisions: InboxItem[];
  risks: {
    id: string;
    risk_tier: "green" | "yellow" | "orange" | "red" | "black";
    summary: string;
    mitigation: string;
  }[];
  deliverables: Deliverable[];
  quality_gates: {
    id: string;
    title: string;
    status: "not_started" | "running" | "passed" | "failed" | "blocked";
    owner_participant_id: string;
  }[];
  recent_pm_actions: AutonomyLedgerEntry[];
  advanced_links: {
    evidence: string;
    runs: string;
    governance: string;
  };
};

export type PMOSAssignmentDetail = {
  assignment: Assignment;
  goal: Pick<Goal, "goal_id" | "title" | "status" | "target_end_at"> | null;
  mission: Pick<Mission, "mission_id" | "title" | "status" | "priority"> | null;
  task_contract: TaskContract | null;
  assignee: Participant | null;
  review_state:
    | "not_submitted"
    | "submitted"
    | "pm_review"
    | "peer_review"
    | "human_review"
    | "accepted"
    | "needs_revision"
    | "blocked_by_policy";
  progress_percent: number;
  last_progress_summary: string;
  blocker: {
    type: "human_decision" | "dependency" | "policy" | "capacity";
    summary: string;
    inbox_item_id?: string;
  } | null;
  evidence_summary: {
    title: string;
    summary: string;
    evidence_refs: string[];
  }[];
  pm_next_action: string;
};

export type PMOSAssignmentFilters = {
  goalId?: string;
  status?: string;
  assigneeParticipantId?: string;
};

export type PMOSAssignmentDashboard = {
  summary: {
    total: number;
    active: number;
    blocked: number;
    under_review: number;
    overdue: number;
    done: number;
  };
  lanes: {
    active: PMOSAssignmentDetail[];
    blocked: PMOSAssignmentDetail[];
    submitted_under_review: PMOSAssignmentDetail[];
    needs_revision: PMOSAssignmentDetail[];
    overdue: PMOSAssignmentDetail[];
    recently_completed: PMOSAssignmentDetail[];
  };
  load_by_participant: {
    participant_id: string;
    display_name: string;
    active_assignments: number;
    blocked_assignments: number;
    load: "idle" | "low" | "medium" | "high";
  }[];
  bottlenecks: {
    id: string;
    summary: string;
    impact: string;
    pm_recommendation: string;
  }[];
};

export type PMOSGoalAutonomyState = {
  envelope: AutonomyEnvelope;
  standing_orders: StandingOrder[];
  initiatives: PMInitiative[];
  budget_usage: {
    ai_cost_usd: number;
    parallel_assignments: number;
    replans_without_human: number;
  };
  recommended_adjustments: {
    id: string;
    summary: string;
    reason: string;
    requires_human_approval: boolean;
  }[];
};

export type PMOSGoalCreateInput = {
  goal_id?: string;
  title: string;
  description?: string;
  desired_outcome?: string | null;
  priority?: Goal["priority"];
  target_start_at?: string | null;
  target_end_at?: string | null;
  success_criteria?: string[];
  created_by_actor_id?: string;
  idempotencyKey?: string;
};

export type PMOSGoalPatchInput = Partial<
  Pick<
    Goal,
    | "title"
    | "description"
    | "desired_outcome"
    | "status"
    | "priority"
    | "target_start_at"
    | "target_end_at"
    | "actual_completed_at"
    | "success_criteria"
  >
>;

export type PMOSRefineRequirementsInput = {
  focus?: string;
  idempotencyKey?: string;
};

export type PMOSPlanInput = {
  planning_mode?: "draft" | "approval_ready" | "dispatch_preview";
  idempotencyKey?: string;
};

export type PMOSAutonomyPatchInput = Partial<
  Pick<
    AutonomyEnvelope,
    | "autonomy_level"
    | "allowed_initiatives"
    | "approval_required_actions"
    | "budget_limits"
    | "parallelism_limits"
    | "interrupt_rules"
    | "kill_switches"
    | "status"
  >
>;

type MutationResult<T> = {
  state: PMOSState;
  data: T | null;
};

function iso(offsetMs = 0): string {
  return new Date(BASE_TIME + offsetMs).toISOString();
}

function nowIso(): string {
  return new Date().toISOString();
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 48) || "goal"
  );
}

function progressForAssignments(assignments: Assignment[]): number {
  if (assignments.length === 0) return 0;
  const score = assignments.reduce((sum, assignment) => {
    if (assignment.status === "done") return sum + 100;
    if (assignment.status === "under_review" || assignment.status === "submitted") return sum + 80;
    if (assignment.status === "in_progress") return sum + 45;
    if (assignment.status === "blocked" || assignment.status === "needs_revision") return sum + 25;
    if (assignment.status === "assigned" || assignment.status === "accepted") return sum + 15;
    return sum;
  }, 0);
  return Math.round(score / assignments.length);
}

function idempotencyLookup<T>(
  state: PMOSState,
  action: string,
  targetId: string,
  key?: string,
): T | null {
  if (!key) return null;
  const record = state.idempotency_records.find(
    (item) => item.action === action && item.target_id === targetId && item.key === key,
  );
  if (!record) return null;
  if (typeof record.response === "object" && record.response !== null) {
    return { ...(record.response as object), idempotent_replay: true } as T;
  }
  return record.response as T;
}

function rememberIdempotency(
  state: PMOSState,
  action: string,
  targetId: string,
  key: string | undefined,
  response: unknown,
) {
  if (!key) return;
  state.idempotency_records.push({
    key,
    action,
    target_id: targetId,
    response,
    created_at: nowIso(),
  });
}

function goalScoped<T extends { goal_id: string }>(items: T[], goalId: string): T[] {
  return items.filter((item) => item.goal_id === goalId);
}

function participantName(participant: Participant | null): string {
  return participant?.display_name ?? "Unassigned";
}

export function createInitialPMOSState(): PMOSState {
  const goalId = "goal-paid-beta-launch";

  const goals: Goal[] = [
    {
      goal_id: goalId,
      title: "Launch the paid beta without lowering the quality bar",
      description:
        "Coordinate pricing, billing, launch copy, QA, and release controls so the first paid beta can launch with clear human approval boundaries.",
      desired_outcome:
        "Acquire the first 10 paid beta users through a reviewed pricing, billing, and release flow.",
      status: "at_risk",
      priority: "p0",
      created_by_actor_id: "founder",
      pm_agent_id: "pm-root",
      created_at: iso(-2 * DAY),
      updated_at: iso(-15 * 60 * 1000),
      target_start_at: iso(-DAY),
      target_end_at: iso(7 * DAY),
      actual_completed_at: null,
      success_criteria: [
        "Pricing direction is explicitly approved by the founder",
        "Billing smoke tests pass before any release action",
        "Customer-facing copy is reviewed before launch",
        "PM escalates only human-required decisions",
      ],
    },
  ];

  const requirements: Requirement[] = [
    {
      requirement_id: "req-paid-beta-outcome",
      goal_id: goalId,
      parent_requirement_id: null,
      requirement_type: "outcome",
      abstraction_level: 3,
      title: "First 10 paid beta users can complete a safe purchase path",
      description:
        "The launch is not just a release event; the PM must verify that a real beta customer can understand the offer and pay without hidden operational risk.",
      source: "user",
      status: "in_progress",
      priority: "p0",
      acceptance_signal: "Paid beta flow is ready for founder launch approval",
      verification_method: "evidence_review",
      owner_participant_id: "part-root-pm",
      created_by_actor_id: "founder",
      pm_generated: false,
      confidence: "declared",
      evidence_refs: [],
      created_at: iso(-2 * DAY),
      updated_at: iso(-15 * 60 * 1000),
    },
    {
      requirement_id: "req-pricing-package",
      goal_id: goalId,
      parent_requirement_id: "req-paid-beta-outcome",
      requirement_type: "functional",
      abstraction_level: 5,
      title: "Pricing package is decided before dependent copy and Stripe work proceed",
      description:
        "The PM should keep dependent work prepared, but not let copy, Stripe plan setup, or external communication finalize before the pricing decision.",
      source: "pm",
      status: "needs_refinement",
      priority: "p0",
      acceptance_signal: "Founder selects a pricing option or gives replacement constraints",
      verification_method: "human_acceptance",
      owner_participant_id: "part-founder",
      created_by_actor_id: "pm-root",
      pm_generated: true,
      confidence: "derived",
      evidence_refs: ["competitor-pricing-scan-2025-04-24"],
      created_at: iso(-30 * HOUR),
      updated_at: iso(-3 * HOUR),
    },
    {
      requirement_id: "req-billing-quality",
      goal_id: goalId,
      parent_requirement_id: "req-paid-beta-outcome",
      requirement_type: "quality",
      abstraction_level: 5,
      title: "Billing path passes checkout and webhook quality gates",
      description:
        "Every active pricing tier must pass checkout, webhook handling, retry, and refund smoke checks before launch approval is requested.",
      source: "pm",
      status: "in_progress",
      priority: "p0",
      acceptance_signal: "QA accepts smoke test evidence for every active pricing tier",
      verification_method: "quality_gate",
      owner_participant_id: "part-qa-agent",
      created_by_actor_id: "pm-root",
      pm_generated: true,
      confidence: "derived",
      evidence_refs: ["qa-pricing-audit-001"],
      created_at: iso(-28 * HOUR),
      updated_at: iso(-2 * HOUR),
    },
    {
      requirement_id: "req-founder-brief-quality",
      goal_id: goalId,
      parent_requirement_id: "req-paid-beta-outcome",
      requirement_type: "quality",
      abstraction_level: 5,
      title: "Founder receives decision packets, not raw activity",
      description:
        "Human attention should go to decisions and review gates. Raw run evidence stays linked through Advanced routes.",
      source: "pm",
      status: "planned",
      priority: "p1",
      acceptance_signal: "Three consecutive briefings are actionable within 10 minutes",
      verification_method: "pm_review",
      owner_participant_id: "part-root-pm",
      created_by_actor_id: "pm-root",
      pm_generated: true,
      confidence: "derived",
      evidence_refs: [],
      created_at: iso(-26 * HOUR),
      updated_at: iso(-2 * HOUR),
    },
    {
      requirement_id: "req-release-control",
      goal_id: goalId,
      parent_requirement_id: "req-paid-beta-outcome",
      requirement_type: "constraint",
      abstraction_level: 5,
      title: "Release action stays inside the autonomy envelope",
      description:
        "Production deploy, external send, and budget changes remain approval-gated even when the PM can replan locally.",
      source: "pm",
      status: "ready",
      priority: "p0",
      acceptance_signal: "Production or external-send steps stop at a human approval gate",
      verification_method: "evidence_review",
      owner_participant_id: "part-root-pm",
      created_by_actor_id: "pm-root",
      pm_generated: true,
      confidence: "verified",
      evidence_refs: ["policy:prod-deploy-approval"],
      created_at: iso(-26 * HOUR),
      updated_at: iso(-2 * HOUR),
    },
  ];

  const constraints: Constraint[] = [
    {
      constraint_id: "constraint-paid-beta-deadline",
      goal_id: goalId,
      constraint_type: "deadline",
      name: "Seven day launch window",
      description: "The first paid beta launch should be ready within seven days.",
      severity: "high",
      source: "user",
      enforcement_mode: "pm_warning",
      created_at: iso(-2 * DAY),
    },
    {
      constraint_id: "constraint-release-approval",
      goal_id: goalId,
      constraint_type: "approval_required",
      name: "Production and external send require human approval",
      description:
        "The PM may prepare release work but must stop before production deploy or customer email send.",
      severity: "blocking",
      source: "policy",
      enforcement_mode: "approval_gate",
      created_at: iso(-2 * DAY),
    },
    {
      constraint_id: "constraint-cost-limit",
      goal_id: goalId,
      constraint_type: "budget",
      name: "AI spend cap",
      description: "Keep PM-initiated AI work under $50 unless the founder approves more.",
      severity: "medium",
      source: "user",
      enforcement_mode: "approval_gate",
      created_at: iso(-2 * DAY),
    },
  ];

  const participants: Participant[] = [
    {
      participant_id: "part-founder",
      goal_id: goalId,
      participant_type: "human",
      display_name: "Founder",
      actor_ref: "founder",
      agent_id: null,
      human_ref: "founder",
      availability: { timezone: "Asia/Tokyo", focus_window: "14:00-18:00" },
      approval_authority: ["pricing_strategy", "production_deploy", "external_send", "budget_overrun"],
      status: "available",
    },
    {
      participant_id: "part-root-pm",
      goal_id: goalId,
      participant_type: "ai_agent",
      display_name: "Root PM",
      actor_ref: "pm-root",
      agent_id: "pm-root",
      human_ref: null,
      availability: { mode: "always_on", max_parallel_assignments: 6 },
      approval_authority: ["local_replan", "low_risk_assignment", "pm_review"],
      status: "available",
    },
    {
      participant_id: "part-dev-agent",
      goal_id: goalId,
      participant_type: "ai_agent",
      display_name: "Dev Agent",
      actor_ref: "clawops-dev",
      agent_id: "clawops-dev",
      human_ref: null,
      availability: { load: "high", active_assignment_count: 2 },
      approval_authority: [],
      status: "busy",
    },
    {
      participant_id: "part-writer-agent",
      goal_id: goalId,
      participant_type: "ai_agent",
      display_name: "Writer Agent",
      actor_ref: "clawops-writer",
      agent_id: "clawops-writer",
      human_ref: null,
      availability: { load: "low", blocked_by: "inbox-pricing-decision" },
      approval_authority: [],
      status: "blocked",
    },
    {
      participant_id: "part-qa-agent",
      goal_id: goalId,
      participant_type: "ai_agent",
      display_name: "QA Agent",
      actor_ref: "clawops-qa",
      agent_id: "clawops-qa",
      human_ref: null,
      availability: { load: "low", reviewer_capacity: 3 },
      approval_authority: ["peer_review_assignment"],
      status: "available",
    },
    {
      participant_id: "part-ops-agent",
      goal_id: goalId,
      participant_type: "ai_agent",
      display_name: "Ops Agent",
      actor_ref: "clawops-ops",
      agent_id: "clawops-ops",
      human_ref: null,
      availability: { load: "idle" },
      approval_authority: [],
      status: "available",
    },
  ];

  const capabilities: Capability[] = [
    {
      capability_id: "cap-root-pm-planning",
      participant_id: "part-root-pm",
      capability_key: "autonomous_pm_planning",
      display_name: "Autonomous planning and replanning",
      level: "expert",
      confidence: "configured",
      evidence_refs: [],
      limitations: ["Cannot approve production deploys"],
      requires_approval_for: ["major_scope_change", "budget_overrun"],
    },
    {
      capability_id: "cap-dev-stripe",
      participant_id: "part-dev-agent",
      capability_key: "stripe_checkout",
      display_name: "Stripe Checkout and webhook implementation",
      level: "strong",
      confidence: "observed",
      evidence_refs: ["run:stripe-smoke-001"],
      limitations: ["Production credentials are not available"],
      requires_approval_for: ["production_deploy", "credential_access"],
    },
    {
      capability_id: "cap-qa-release",
      participant_id: "part-qa-agent",
      capability_key: "release_quality_review",
      display_name: "Release quality gate review",
      level: "strong",
      confidence: "verified",
      evidence_refs: ["qa-pricing-audit-001"],
      limitations: ["Escalates quality exceptions"],
      requires_approval_for: ["quality_exception"],
    },
  ];

  const missions: Mission[] = [
    {
      mission_id: "mission-paid-beta",
      goal_id: goalId,
      parent_mission_id: null,
      title: "Approve pricing and unblock dependent launch work",
      description:
        "Prepare the decision packet, capture the founder pricing choice, and unblock copy plus billing work.",
      status: "blocked",
      owner_participant_id: "part-root-pm",
      pm_rationale:
        "Pricing is the highest leverage human-required decision because it blocks writer, dev, QA, and release sequencing.",
      priority: "p0",
      sequence_index: 1,
      depends_on_mission_ids: [],
      created_by_pm_plan_id: "pm-plan-paid-beta-v1",
      created_at: iso(-30 * HOUR),
      updated_at: iso(-3 * HOUR),
    },
    {
      mission_id: "mission-billing-stripe",
      goal_id: goalId,
      parent_mission_id: null,
      title: "Validate billing implementation path",
      description:
        "Keep Stripe work progressing within sandbox and prepare quality gates before production approval.",
      status: "active",
      owner_participant_id: "part-dev-agent",
      pm_rationale:
        "Billing risk can be reduced before the human pricing decision, as long as production credentials and deploys remain gated.",
      priority: "p0",
      sequence_index: 2,
      depends_on_mission_ids: ["mission-paid-beta"],
      created_by_pm_plan_id: "pm-plan-paid-beta-v1",
      created_at: iso(-28 * HOUR),
      updated_at: iso(-2 * HOUR),
    },
    {
      mission_id: "mission-release-readiness",
      goal_id: goalId,
      parent_mission_id: null,
      title: "Prepare release readiness packet",
      description:
        "Assemble QA evidence, copy review, rollback notes, and the final approval request without exposing raw logs in the primary view.",
      status: "ready",
      owner_participant_id: "part-root-pm",
      pm_rationale:
        "The founder should approve a concise release packet, with Advanced links available for audit evidence.",
      priority: "p1",
      sequence_index: 3,
      depends_on_mission_ids: ["mission-paid-beta", "mission-billing-stripe"],
      created_by_pm_plan_id: "pm-plan-paid-beta-v1",
      created_at: iso(-26 * HOUR),
      updated_at: iso(-90 * 60 * 1000),
    },
  ];

  const taskContracts: TaskContract[] = [
    {
      task_contract_id: "task-pricing-decision-packet",
      goal_id: goalId,
      mission_id: "mission-paid-beta",
      requirement_ids: ["req-pricing-package", "req-founder-brief-quality"],
      title: "Prepare pricing decision packet",
      objective:
        "Give the founder a concise pricing choice with PM recommendation, risk, confidence, and evidence links.",
      scope: {
        included: ["Summarize pricing options", "Link evidence", "State PM recommendation"],
        excluded: ["Change pricing strategy without founder approval"],
      },
      constraints: ["Production and external-send actions remain gated"],
      allowed_tools: ["redacted_evidence_lookup", "competitor_summary"],
      forbidden_tools: ["external_send", "production_deploy"],
      expected_artifacts: ["decision_packet"],
      acceptance_criteria: [
        "Includes recommended option",
        "Names downstream work blocked by the decision",
        "Links to evidence instead of embedding raw logs",
      ],
      risk_tier: "red",
      budget: { max_minutes: 90, max_cost_usd: 8 },
      deadline_at: iso(4 * HOUR),
      approval_gates: ["founder_pricing_strategy"],
      stop_conditions: ["Founder asks for a new pricing model", "Evidence conflicts with recommendation"],
      review_required: true,
      created_by_actor_id: "pm-root",
      status: "blocked",
      created_at: iso(-26 * HOUR),
      updated_at: iso(-3 * HOUR),
    },
    {
      task_contract_id: "task-stripe-smoke",
      goal_id: goalId,
      mission_id: "mission-billing-stripe",
      requirement_ids: ["req-billing-quality", "req-release-control"],
      title: "Run Stripe sandbox smoke checks",
      objective:
        "Verify checkout, webhook receipt, retry, and refund path in sandbox before final pricing plan is configured.",
      scope: {
        included: ["Sandbox checkout", "Webhook retry", "Refund smoke test"],
        excluded: ["Production key access", "Production deploy"],
      },
      constraints: ["No production credentials", "No customer email send"],
      allowed_tools: ["local_test_runner", "stripe_test_mode"],
      forbidden_tools: ["production_deploy", "credential_rotation"],
      expected_artifacts: ["test_report"],
      acceptance_criteria: [
        "Checkout succeeds in sandbox",
        "Webhook retry is observed",
        "Known limitations are summarized for founder approval",
      ],
      risk_tier: "yellow",
      budget: { max_minutes: 180, max_cost_usd: 12 },
      deadline_at: iso(10 * HOUR),
      approval_gates: ["production_deploy"],
      stop_conditions: ["Sandbox credentials missing", "Payment provider policy failure"],
      review_required: true,
      created_by_actor_id: "pm-root",
      status: "in_progress",
      created_at: iso(-24 * HOUR),
      updated_at: iso(-40 * 60 * 1000),
    },
    {
      task_contract_id: "task-release-readiness-review",
      goal_id: goalId,
      mission_id: "mission-release-readiness",
      requirement_ids: ["req-release-control", "req-founder-brief-quality"],
      title: "Draft release readiness packet",
      objective:
        "Prepare the final human approval packet with launch checklist, rollback plan, QA result, and Advanced evidence links.",
      scope: {
        included: ["Launch checklist", "Rollback plan", "Final approval request"],
        excluded: ["Enable beta flag", "Send customer announcement"],
      },
      constraints: ["Final action waits on founder approval"],
      allowed_tools: ["release_note_builder", "redacted_evidence_lookup"],
      forbidden_tools: ["external_send", "production_deploy"],
      expected_artifacts: ["release_artifact", "decision_packet"],
      acceptance_criteria: [
        "Founder can approve or deny from a single packet",
        "All raw evidence is linked to Advanced",
        "Rollback plan is explicit",
      ],
      risk_tier: "orange",
      budget: { max_minutes: 120, max_cost_usd: 10 },
      deadline_at: iso(2 * DAY),
      approval_gates: ["production_deploy", "external_send"],
      stop_conditions: ["QA fails", "Pricing decision changes scope"],
      review_required: true,
      created_by_actor_id: "pm-root",
      status: "ready",
      created_at: iso(-20 * HOUR),
      updated_at: iso(-90 * 60 * 1000),
    },
  ];

  const assignments: Assignment[] = [
    {
      assignment_id: "assignment-pricing-founder",
      goal_id: goalId,
      mission_id: "mission-paid-beta",
      task_contract_id: "task-pricing-decision-packet",
      assignee_participant_id: "part-founder",
      assignee_type: "human",
      assigned_by_actor_id: "pm-root",
      assignment_reason:
        "Pricing strategy is a human-required decision with launch and revenue impact.",
      status: "blocked",
      started_at: null,
      due_at: iso(4 * HOUR),
      completed_at: null,
      last_progress_at: iso(-3 * HOUR),
      current_run_id: null,
      retry_count: 0,
      review_required: false,
      retry_policy: { max_attempts: 1, on_failure: "ask_human" },
      supersedes_assignment_id: null,
      created_at: iso(-24 * HOUR),
      updated_at: iso(-3 * HOUR),
    },
    {
      assignment_id: "assignment-stripe-smoke-dev",
      goal_id: goalId,
      mission_id: "mission-billing-stripe",
      task_contract_id: "task-stripe-smoke",
      assignee_participant_id: "part-dev-agent",
      assignee_type: "ai_agent",
      assigned_by_actor_id: "pm-root",
      assignment_reason:
        "Dev agent has observed Stripe capability and can reduce risk in sandbox without production access.",
      status: "in_progress",
      started_at: iso(-8 * HOUR),
      due_at: iso(10 * HOUR),
      completed_at: null,
      last_progress_at: iso(-35 * 60 * 1000),
      current_run_id: "run_stripe_smoke_001",
      retry_count: 0,
      review_required: true,
      retry_policy: { max_attempts: 2, on_failure: "reassign_once" },
      supersedes_assignment_id: null,
      created_at: iso(-22 * HOUR),
      updated_at: iso(-35 * 60 * 1000),
    },
    {
      assignment_id: "assignment-release-packet-pm",
      goal_id: goalId,
      mission_id: "mission-release-readiness",
      task_contract_id: "task-release-readiness-review",
      assignee_participant_id: "part-root-pm",
      assignee_type: "ai_agent",
      assigned_by_actor_id: "pm-root",
      assignment_reason:
        "Root PM should assemble the human approval packet and keep raw evidence in Advanced links.",
      status: "assigned",
      started_at: null,
      due_at: iso(2 * DAY),
      completed_at: null,
      last_progress_at: iso(-90 * 60 * 1000),
      current_run_id: null,
      retry_count: 0,
      review_required: true,
      retry_policy: { max_attempts: 2, on_failure: "escalate_to_pm" },
      supersedes_assignment_id: null,
      created_at: iso(-20 * HOUR),
      updated_at: iso(-90 * 60 * 1000),
    },
  ];

  const inboxItems: InboxItem[] = [
    {
      inbox_item_id: "inbox-pricing-decision",
      goal_id: goalId,
      mission_id: "mission-paid-beta",
      task_contract_id: "task-pricing-decision-packet",
      assignment_id: "assignment-pricing-founder",
      type: "decision",
      priority: "urgent",
      status: "pending",
      title: "Choose the paid beta pricing package",
      summary:
        "Pricing blocks launch copy, Stripe plan setup, QA criteria, and external communication.",
      why_human_needed:
        "This changes commercial strategy and cannot be inferred safely from runtime evidence.",
      pm_recommendation: "Approve a three-tier package: free, $49, and $149.",
      options: [
        {
          key: "approve_three_tier",
          label: "Approve three-tier package",
          effect: "Unblocks copy, Stripe setup, QA criteria, and release readiness.",
        },
        {
          key: "choose_flat_99",
          label: "Use $99 flat plan",
          effect: "Simplifies implementation but likely lowers first-touch conversion.",
        },
        {
          key: "ask_pm_to_replan",
          label: "Ask PM to replan",
          effect: "Keeps launch blocked while the PM drafts a replacement pricing path.",
        },
      ],
      risk_tier: "red",
      confidence: "derived",
      evidence_refs: ["competitor-pricing-scan-2025-04-24", "qa-pricing-audit-001"],
      ignored_impact:
        "Writer, Dev, QA, and Ops continue working around an unresolved pricing assumption.",
      due_at: iso(4 * HOUR),
      created_at: iso(-3 * HOUR),
      decided_at: null,
    },
  ];

  const deliverables: Deliverable[] = [
    {
      deliverable_id: "deliverable-pricing-packet-v1",
      goal_id: goalId,
      mission_id: "mission-paid-beta",
      task_contract_id: "task-pricing-decision-packet",
      assignment_id: "assignment-pricing-founder",
      title: "Pricing decision packet v1",
      deliverable_type: "decision_packet",
      location_ref: "mock://deliverables/pricing-decision-packet-v1",
      status: "submitted",
      version: "v1",
      submitted_by_participant_id: "part-root-pm",
      reviewed_by_actor_id: null,
      quality_status: "needs_human_review",
      acceptance_results: ["PM recommendation included", "Advanced evidence links included"],
      evidence_refs: ["competitor-pricing-scan-2025-04-24"],
      created_at: iso(-2 * HOUR),
      updated_at: iso(-90 * 60 * 1000),
    },
  ];

  const autonomyEnvelopes: AutonomyEnvelope[] = [
    {
      autonomy_envelope_id: "ae-goal-paid-beta-v1",
      scope_type: "goal",
      scope_id: goalId,
      autonomy_level: 2,
      allowed_initiatives: [
        "requirement_refinement",
        "task_contract_creation",
        "low_risk_agent_assignment",
        "pm_review",
        "peer_review_assignment",
        "local_replan",
        "quality_check",
      ],
      approval_required_actions: [
        "production_deploy",
        "external_send",
        "budget_overrun",
        "major_scope_change",
        "new_privileged_agent",
      ],
      budget_limits: {
        max_ai_cost_usd: 50,
        max_parallel_assignments: 6,
        max_replans_without_human: 2,
      },
      parallelism_limits: { max_parallel_assignments: 6, max_per_agent: 2 },
      interrupt_rules: {
        briefing_cadence: "daily",
        interrupt_only_for: ["red", "black", "human_required"],
      },
      standing_order_refs: ["so-batch-fyi", "so-run-qa-before-deploy"],
      kill_switches: [],
      status: "active",
      created_at: iso(-2 * DAY),
      updated_at: iso(-3 * HOUR),
    },
  ];

  const standingOrders: StandingOrder[] = [
    {
      standing_order_id: "so-batch-fyi",
      scope_type: "goal",
      scope_id: goalId,
      title: "Batch non-blocking FYI",
      instruction: "Do not interrupt for green or yellow FYI; batch them into the daily PM brief.",
      priority: "p1",
      status: "active",
      created_by_participant_id: "part-founder",
      created_at: iso(-2 * DAY),
      updated_at: iso(-2 * DAY),
    },
    {
      standing_order_id: "so-run-qa-before-deploy",
      scope_type: "goal",
      scope_id: goalId,
      title: "QA before release approval",
      instruction: "Always run QA and prepare rollback notes before asking for deploy approval.",
      priority: "p0",
      status: "active",
      created_by_participant_id: "part-founder",
      created_at: iso(-2 * DAY),
      updated_at: iso(-2 * DAY),
    },
  ];

  const pmInitiatives: PMInitiative[] = [
    {
      pm_initiative_id: "initiative-qa-peer-review",
      goal_id: goalId,
      mission_id: "mission-billing-stripe",
      initiative_type: "peer_review_assignment",
      title: "Prepare QA review before final deploy approval",
      why_now: "Stripe work is in progress and QA can catch webhook issues before founder approval.",
      risk_tier: "yellow",
      autonomy_envelope_id: "ae-goal-paid-beta-v1",
      policy_decision_id: null,
      status: "started",
      created_by_pm_agent_id: "pm-root",
      created_at: iso(-4 * HOUR),
      completed_at: null,
      evidence_refs: ["qa-pricing-audit-001"],
    },
  ];

  const autonomyLedger: AutonomyLedgerEntry[] = [
    {
      autonomy_ledger_id: "aut-ledger-001",
      occurred_at: iso(-4 * HOUR),
      pm_agent_id: "pm-root",
      goal_id: goalId,
      mission_id: "mission-billing-stripe",
      action_type: "quality_check",
      summary: "Started QA pre-check for Stripe smoke evidence",
      why_pm_did_it:
        "The autonomy envelope allows low-risk quality checks before asking for release approval.",
      autonomy_envelope_id: "ae-goal-paid-beta-v1",
      policy_decision_id: null,
      risk_tier: "yellow",
      reversible: true,
      human_was_not_asked_because:
        "This is a reversible quality check below the cost and permission thresholds.",
      evidence_refs: ["qa-pricing-audit-001"],
    },
    {
      autonomy_ledger_id: "aut-ledger-002",
      occurred_at: iso(-3 * HOUR),
      pm_agent_id: "pm-root",
      goal_id: goalId,
      mission_id: "mission-paid-beta",
      action_type: "decision_packet_created",
      summary: "Created pricing decision packet and escalated only the founder-owned choice",
      why_pm_did_it:
        "Pricing strategy is human-required, but evidence summary and downstream impact are PM-owned preparation work.",
      autonomy_envelope_id: "ae-goal-paid-beta-v1",
      policy_decision_id: null,
      risk_tier: "red",
      reversible: true,
      human_was_not_asked_because:
        "The PM prepared the packet autonomously, then raised the actual decision to Inbox.",
      evidence_refs: ["competitor-pricing-scan-2025-04-24"],
    },
  ];

  const orgHealthSnapshots: OrganizationHealthSnapshot[] = [
    {
      org_health_snapshot_id: "org-health-paid-beta-latest",
      goal_id: goalId,
      org_unit_id: "org-root",
      health_state: "strained",
      assignment_flow_summary: {
        active: 2,
        blocked: 1,
        under_review: 0,
        oldest_blocked_hours: 3,
      },
      review_backlog_summary: {
        pending_reviews: 1,
        qa_capacity_remaining: 2,
        bottleneck: "pricing_decision",
      },
      human_interruption_load: {
        open_human_items: 1,
        urgent_items: 1,
        batched_fyi_items: 3,
      },
      agent_load_distribution: [
        { participant_id: "part-dev-agent", load: "high", active_assignments: 1 },
        { participant_id: "part-writer-agent", load: "low", blocked_assignments: 1 },
        { participant_id: "part-qa-agent", load: "low", active_assignments: 0 },
      ],
      ownership_clarity: "mostly_clear",
      promotion_candidates: [
        {
          participant_id: "part-qa-agent",
          target_role: "Reviewer",
          signal: "High first-pass review rate in recent QA checks",
        },
      ],
      sub_pm_recommendations: [
        {
          delegation_decision_id: "delegation-create-qa-sub-pm",
          summary: "Create narrow QA Sub-PM boundary for billing and release checks",
        },
      ],
      created_at: iso(-30 * 60 * 1000),
    },
  ];

  const responsibilityBoundaries: ResponsibilityBoundary[] = [
    {
      responsibility_boundary_id: "rb-qa-sub-pm-paid-beta",
      org_unit_id: "org-root",
      participant_id: "part-qa-agent",
      pm_agent_id: "qa-sub-pm",
      scope: {
        goal_ids: [goalId],
        mission_ids: ["mission-billing-stripe", "mission-release-readiness"],
        requirement_ids: ["req-billing-quality", "req-release-control"],
      },
      allowed_actions: [
        "create_task_contract",
        "assign_qa_agent",
        "request_revision",
        "create_bug_report",
        "escalate_to_root_pm",
      ],
      approval_required_actions: ["production_deploy", "quality_exception", "scope_change"],
      budget_limit: { max_cost_usd: 10, max_parallel_assignments: 3 },
      escalation_target: "pm-root",
      status: "proposed",
      created_at: iso(-45 * 60 * 1000),
      updated_at: iso(-45 * 60 * 1000),
    },
  ];

  const delegationDecisions: DelegationDecision[] = [
    {
      delegation_decision_id: "delegation-create-qa-sub-pm",
      goal_id: goalId,
      participant_id: "part-qa-agent",
      decision_type: "create_sub_pm",
      from_role: "Reviewer",
      to_role: "Sub-PM",
      reason:
        "QA checks are becoming a repeat bottleneck and the QA agent has enough observed reliability for a narrow non-privileged boundary.",
      promotion_signals: {
        first_pass_review_rate: 0.91,
        deadline_hit_rate: 0.87,
        human_override_rate: 0.03,
        evidence_quality: "strong",
      },
      risk_tier: "yellow",
      human_approval_required: false,
      status: "proposed",
      decided_by_actor_id: "pm-root",
      evidence_refs: ["qa-pricing-audit-001"],
      created_at: iso(-45 * 60 * 1000),
    },
  ];

  return {
    goals,
    requirements,
    constraints,
    participants,
    capabilities,
    missions,
    task_contracts: taskContracts,
    assignments,
    inbox_items: inboxItems,
    deliverables,
    autonomy_envelopes: autonomyEnvelopes,
    standing_orders: standingOrders,
    pm_initiatives: pmInitiatives,
    autonomy_ledger: autonomyLedger,
    org_health_snapshots: orgHealthSnapshots,
    responsibility_boundaries: responsibilityBoundaries,
    delegation_decisions: delegationDecisions,
    idempotency_records: [],
  };
}

export const pmOsInitialState = localizeMockData(createInitialPMOSState());

export function clonePMOSState(state: PMOSState = pmOsInitialState): PMOSState {
  return clone(state);
}

export function listPMOSGoals(state: PMOSState): PMOSGoalSummary[] {
  return state.goals.map((goal) => {
    const assignments = goalScoped(state.assignments, goal.goal_id);
    const pendingDecisions = state.inbox_items.filter(
      (item) => item.goal_id === goal.goal_id && item.status === "pending",
    );
    const nextCheckpoint =
      assignments
        .map((assignment) => assignment.due_at)
        .filter((value): value is string => Boolean(value))
        .sort()[0] ?? null;
    return {
      ...goal,
      progress_percent: progressForAssignments(assignments),
      blocked_assignment_count: assignments.filter((item) => item.status === "blocked").length,
      pending_decision_count: pendingDecisions.length,
      next_checkpoint_at: nextCheckpoint,
      pm_recommendation:
        pendingDecisions[0]?.pm_recommendation ??
        "PM is continuing within the autonomy envelope and will escalate only human-required decisions.",
    };
  });
}

export function getPMOSGoalCommandState(
  state: PMOSState,
  goalId: string,
): PMOSGoalCommandState | null {
  const goal = state.goals.find((item) => item.goal_id === goalId);
  if (!goal) return null;
  const assignments = goalScoped(state.assignments, goalId);
  const pendingDecisions = state.inbox_items.filter(
    (item) => item.goal_id === goalId && item.status === "pending",
  );
  const nextCheckpoint =
    assignments
      .map((assignment) => assignment.due_at)
      .filter((value): value is string => Boolean(value))
      .sort()[0] ?? null;
  const blocked = assignments.filter((assignment) => assignment.status === "blocked");
  const active = assignments.filter((assignment) =>
    ["assigned", "accepted", "in_progress", "submitted", "under_review"].includes(
      assignment.status,
    ),
  );

  return {
    goal,
    summary: {
      progress_percent: progressForAssignments(assignments),
      pm_confidence: "derived",
      next_human_action: pendingDecisions[0]?.title ?? null,
      next_checkpoint_at: nextCheckpoint,
      blocked_assignment_count: blocked.length,
      active_assignment_count: active.length,
    },
    pm_brief: {
      summary:
        blocked.length > 0
          ? "The goal is at risk because one founder-owned pricing decision is blocking dependent launch work."
          : "The PM is progressing assignments within the current autonomy envelope.",
      recommendation:
        pendingDecisions[0]?.pm_recommendation ??
        "Continue current plan and keep production/external-send gates human-approved.",
      next_actions: [
        "Resolve urgent Inbox decisions",
        "Let Dev finish sandbox checks",
        "Prepare release approval packet with Advanced evidence links",
      ],
    },
    requirements: goalScoped(state.requirements, goalId),
    constraints: goalScoped(state.constraints, goalId),
    participants: goalScoped(state.participants, goalId),
    capabilities: state.capabilities.filter((capability) =>
      state.participants.some(
        (participant) =>
          participant.goal_id === goalId && participant.participant_id === capability.participant_id,
      ),
    ),
    missions: goalScoped(state.missions, goalId).sort(
      (a, b) => a.sequence_index - b.sequence_index,
    ),
    task_contracts: goalScoped(state.task_contracts, goalId),
    assignments,
    pending_decisions: pendingDecisions,
    risks: [
      {
        id: "risk-pricing-blocks-launch",
        risk_tier: "red",
        summary: "Pricing decision blocks copy, Stripe tier configuration, QA criteria, and release timing.",
        mitigation: "Founder chooses a pricing path or asks PM to replan with new constraints.",
      },
      {
        id: "risk-production-boundary",
        risk_tier: "orange",
        summary: "Release work has production and external-send side effects.",
        mitigation: "PM prepares the approval packet but stops before deploy or email send.",
      },
    ],
    deliverables: goalScoped(state.deliverables, goalId),
    quality_gates: [
      {
        id: "quality-gate-billing-smoke",
        title: "Billing smoke checks accepted",
        status: "running",
        owner_participant_id: "part-qa-agent",
      },
      {
        id: "quality-gate-release-approval",
        title: "Release approval packet reviewed",
        status: "not_started",
        owner_participant_id: "part-founder",
      },
    ],
    recent_pm_actions: state.autonomy_ledger
      .filter((entry) => entry.goal_id === goalId)
      .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
      .slice(0, 5),
    advanced_links: {
      evidence: "/advanced/evidence",
      runs: "/advanced/runs",
      governance: "/advanced/governance",
    },
  };
}

export function getPMOSAssignmentDetail(
  state: PMOSState,
  assignmentId: string,
): PMOSAssignmentDetail | null {
  const assignment = state.assignments.find((item) => item.assignment_id === assignmentId);
  if (!assignment) return null;
  return buildAssignmentDetail(state, assignment);
}

export function listPMOSAssignments(
  state: PMOSState,
  filters: PMOSAssignmentFilters = {},
): PMOSAssignmentDetail[] {
  return state.assignments
    .filter((assignment) => {
      if (filters.goalId && assignment.goal_id !== filters.goalId) return false;
      if (filters.status && assignment.status !== filters.status) return false;
      if (
        filters.assigneeParticipantId &&
        assignment.assignee_participant_id !== filters.assigneeParticipantId
      ) {
        return false;
      }
      return true;
    })
    .map((assignment) => buildAssignmentDetail(state, assignment))
    .filter((detail): detail is PMOSAssignmentDetail => Boolean(detail));
}

function buildAssignmentDetail(
  state: PMOSState,
  assignment: Assignment,
): PMOSAssignmentDetail | null {
  const goal = state.goals.find((item) => item.goal_id === assignment.goal_id) ?? null;
  const mission =
    state.missions.find((item) => item.mission_id === assignment.mission_id) ?? null;
  const taskContract =
    state.task_contracts.find((item) => item.task_contract_id === assignment.task_contract_id) ??
    null;
  const assignee =
    state.participants.find(
      (participant) => participant.participant_id === assignment.assignee_participant_id,
    ) ?? null;
  const inboxItem =
    state.inbox_items.find((item) => item.assignment_id === assignment.assignment_id) ?? null;

  const reviewState: PMOSAssignmentDetail["review_state"] =
    assignment.status === "submitted"
      ? "submitted"
      : assignment.status === "under_review"
        ? "pm_review"
        : assignment.status === "needs_revision"
          ? "needs_revision"
          : assignment.status === "done"
            ? "accepted"
            : assignment.status === "blocked" && taskContract?.risk_tier === "red"
              ? "blocked_by_policy"
              : "not_submitted";

  return {
    assignment,
    goal: goal
      ? {
          goal_id: goal.goal_id,
          title: goal.title,
          status: goal.status,
          target_end_at: goal.target_end_at,
        }
      : null,
    mission: mission
      ? {
          mission_id: mission.mission_id,
          title: mission.title,
          status: mission.status,
          priority: mission.priority,
        }
      : null,
    task_contract: taskContract,
    assignee,
    review_state: reviewState,
    progress_percent: progressForAssignments([assignment]),
    last_progress_summary:
      assignment.status === "blocked" && inboxItem
        ? `${participantName(assignee)} is waiting on ${inboxItem.title}.`
        : `${participantName(assignee)} is ${assignment.status.replace(/_/g, " ")}.`,
    blocker:
      assignment.status === "blocked"
        ? {
            type: "human_decision",
            summary: inboxItem?.why_human_needed ?? "Blocked by a required human decision.",
            inbox_item_id: inboxItem?.inbox_item_id,
          }
        : null,
    evidence_summary:
      taskContract?.expected_artifacts.map((artifact) => ({
        title: artifact.replace(/_/g, " "),
        summary: "Mock evidence summary available through Advanced evidence links.",
        evidence_refs: taskContract.requirement_ids,
      })) ?? [],
    pm_next_action:
      assignment.status === "blocked"
        ? "Keep dependent work prepared and wait for the human-required decision."
        : assignment.review_required
          ? "Monitor checkpoint and route submitted output through PM review."
          : "Track completion and update the goal brief.",
  };
}

export function getPMOSAssignmentDashboard(
  state: PMOSState,
): PMOSAssignmentDashboard {
  const details = listPMOSAssignments(state);
  const now = Date.now();
  const active = details.filter((detail) =>
    ["assigned", "accepted", "in_progress"].includes(detail.assignment.status),
  );
  const blocked = details.filter((detail) => detail.assignment.status === "blocked");
  const submittedUnderReview = details.filter((detail) =>
    ["submitted", "under_review"].includes(detail.assignment.status),
  );
  const needsRevision = details.filter((detail) => detail.assignment.status === "needs_revision");
  const overdue = details.filter(
    (detail) =>
      detail.assignment.due_at !== null &&
      Date.parse(detail.assignment.due_at) < now &&
      !["done", "cancelled"].includes(detail.assignment.status),
  );
  const recentlyCompleted = details.filter((detail) => detail.assignment.status === "done");

  return {
    summary: {
      total: details.length,
      active: active.length,
      blocked: blocked.length,
      under_review: submittedUnderReview.length,
      overdue: overdue.length,
      done: recentlyCompleted.length,
    },
    lanes: {
      active,
      blocked,
      submitted_under_review: submittedUnderReview,
      needs_revision: needsRevision,
      overdue,
      recently_completed: recentlyCompleted,
    },
    load_by_participant: state.participants.map((participant) => {
      const participantAssignments = state.assignments.filter(
        (assignment) => assignment.assignee_participant_id === participant.participant_id,
      );
      const activeCount = participantAssignments.filter((assignment) =>
        ["assigned", "accepted", "in_progress"].includes(assignment.status),
      ).length;
      const blockedCount = participantAssignments.filter(
        (assignment) => assignment.status === "blocked",
      ).length;
      return {
        participant_id: participant.participant_id,
        display_name: participant.display_name,
        active_assignments: activeCount,
        blocked_assignments: blockedCount,
        load: activeCount >= 2 ? "high" : activeCount === 1 ? "medium" : blockedCount > 0 ? "low" : "idle",
      };
    }),
    bottlenecks: [
      {
        id: "bottleneck-pricing-founder",
        summary: "Pricing strategy decision is blocking four downstream launch steps.",
        impact: "Copy, Stripe plan setup, QA criteria, and release packet timing remain at risk.",
        pm_recommendation: "Resolve Inbox pricing decision or ask PM to replan around a new constraint.",
      },
    ],
  };
}

export function getPMOSGoalAutonomy(
  state: PMOSState,
  goalId: string,
): PMOSGoalAutonomyState | null {
  const envelope = state.autonomy_envelopes.find(
    (item) => item.scope_type === "goal" && item.scope_id === goalId,
  );
  if (!envelope) return null;
  const assignments = goalScoped(state.assignments, goalId);
  return {
    envelope,
    standing_orders: state.standing_orders.filter(
      (order) =>
        (order.scope_type === "goal" && order.scope_id === goalId) ||
        order.scope_type === "organization",
    ),
    initiatives: state.pm_initiatives.filter((initiative) => initiative.goal_id === goalId),
    budget_usage: {
      ai_cost_usd: 18.75,
      parallel_assignments: assignments.filter((assignment) =>
        ["assigned", "accepted", "in_progress"].includes(assignment.status),
      ).length,
      replans_without_human: 1,
    },
    recommended_adjustments: [
      {
        id: "rec-keep-level-2",
        summary: "Keep Level 2 autonomy until pricing is decided.",
        reason:
          "The PM can keep reversible work moving, but pricing and release actions remain human-gated.",
        requires_human_approval: false,
      },
    ],
  };
}

export function getPMOSAutonomyLedger(state: PMOSState, goalId?: string): AutonomyLedgerEntry[] {
  return state.autonomy_ledger
    .filter((entry) => !goalId || entry.goal_id === goalId)
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));
}

export function getPMOSOrgHealth(state: PMOSState) {
  const latest = state.org_health_snapshots
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return {
    snapshot: latest ?? null,
    care_signals: [
      {
        id: "care-founder-interruption",
        severity: "medium",
        summary: "Only one urgent human interruption is open; FYI items are batched.",
      },
      {
        id: "care-review-capacity",
        severity: "low",
        summary: "QA has spare review capacity and is a candidate for a narrow Sub-PM boundary.",
      },
    ],
    pm_recommendations: [
      "Resolve the pricing decision before creating new launch tasks.",
      "Let the PM create a narrow QA Sub-PM if billing review backlog grows.",
    ],
  };
}

export function getPMOSOrgDelegation(state: PMOSState) {
  return {
    responsibility_boundaries: state.responsibility_boundaries,
    delegation_decisions: state.delegation_decisions,
    delegation_ladder: [
      "assign_one_narrow_task",
      "allow_peer_review",
      "allow_task_splitting_inside_one_mission",
      "allow_local_replanning",
      "allow_sub_pm_responsibility_boundary",
      "allow_domain_ownership",
    ],
    pm_recommendations: [
      {
        id: "delegation-qa-sub-pm",
        summary: "Approve a narrow QA Sub-PM boundary only if review backlog exceeds two items.",
        risk_tier: "yellow",
      },
    ],
  };
}

export function getPMOSSubPMProposals(state: PMOSState) {
  return state.delegation_decisions
    .filter((decision) => decision.decision_type === "create_sub_pm")
    .map((decision) => ({
      decision,
      proposed_boundary:
        state.responsibility_boundaries.find(
          (boundary) => boundary.participant_id === decision.participant_id,
        ) ?? null,
      requires_human_approval: decision.human_approval_required,
    }));
}

export function applyCreatePMOSGoal(
  state: PMOSState,
  input: PMOSGoalCreateInput,
): MutationResult<PMOSGoalCommandState> {
  const replay = idempotencyLookup<PMOSGoalCommandState>(
    state,
    "goal.create",
    "goals",
    input.idempotencyKey,
  );
  if (replay) return { state, data: replay };

  const nextState = clonePMOSState(state);
  const ts = nowIso();
  const goalId =
    input.goal_id ?? `goal-${slugify(input.title)}-${Date.now().toString(36).slice(-6)}`;
  const goal: Goal = {
    goal_id: goalId,
    title: input.title,
    description: input.description ?? input.title,
    desired_outcome: input.desired_outcome ?? null,
    status: "draft",
    priority: input.priority ?? "p1",
    created_by_actor_id: input.created_by_actor_id ?? "founder",
    pm_agent_id: "pm-root",
    created_at: ts,
    updated_at: ts,
    target_start_at: input.target_start_at ?? null,
    target_end_at: input.target_end_at ?? null,
    actual_completed_at: null,
    success_criteria: input.success_criteria ?? [],
  };
  nextState.goals.push(goal);
  nextState.participants.push({
    participant_id: `part-${goalId}-founder`,
    goal_id: goalId,
    participant_type: "human",
    display_name: "Founder",
    actor_ref: "founder",
    agent_id: null,
    human_ref: "founder",
    availability: { timezone: "Asia/Tokyo" },
    approval_authority: ["major_scope_change", "production_deploy", "external_send"],
    status: "available",
  });
  nextState.participants.push({
    participant_id: `part-${goalId}-pm`,
    goal_id: goalId,
    participant_type: "ai_agent",
    display_name: "Root PM",
    actor_ref: "pm-root",
    agent_id: "pm-root",
    human_ref: null,
    availability: { mode: "always_on" },
    approval_authority: ["requirement_refinement", "task_contract_creation", "local_replan"],
    status: "available",
  });
  nextState.autonomy_envelopes.push({
    autonomy_envelope_id: `ae-${goalId}-v1`,
    scope_type: "goal",
    scope_id: goalId,
    autonomy_level: 1,
    allowed_initiatives: ["requirement_refinement", "task_contract_creation", "pm_review"],
    approval_required_actions: [
      "production_deploy",
      "external_send",
      "budget_overrun",
      "major_scope_change",
    ],
    budget_limits: { max_ai_cost_usd: 25, max_parallel_assignments: 3 },
    parallelism_limits: { max_parallel_assignments: 3 },
    interrupt_rules: { interrupt_only_for: ["red", "human_required"] },
    standing_order_refs: [],
    kill_switches: [],
    status: "active",
    created_at: ts,
    updated_at: ts,
  });

  const data = getPMOSGoalCommandState(nextState, goalId);
  rememberIdempotency(nextState, "goal.create", "goals", input.idempotencyKey, data);
  return { state: nextState, data };
}

export function applyPatchPMOSGoal(
  state: PMOSState,
  goalId: string,
  input: PMOSGoalPatchInput,
): MutationResult<PMOSGoalCommandState> {
  const nextState = clonePMOSState(state);
  const index = nextState.goals.findIndex((goal) => goal.goal_id === goalId);
  if (index === -1) return { state, data: null };

  const current = nextState.goals[index]!;
  nextState.goals[index] = {
    ...current,
    ...Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined),
    ),
    updated_at: nowIso(),
  };
  return { state: nextState, data: getPMOSGoalCommandState(nextState, goalId) };
}

export function applyRefinePMOSRequirements(
  state: PMOSState,
  goalId: string,
  input: PMOSRefineRequirementsInput,
): MutationResult<{
  goal_id: string;
  requirements_added: Requirement[];
  requirement_tree: Requirement[];
  clarifying_questions: string[];
  pm_recommendation: string;
  idempotent_replay?: boolean;
}> {
  const replay = idempotencyLookup<{
    goal_id: string;
    requirements_added: Requirement[];
    requirement_tree: Requirement[];
    clarifying_questions: string[];
    pm_recommendation: string;
    idempotent_replay?: boolean;
  }>(state, "goal.refine_requirements", goalId, input.idempotencyKey);
  if (replay) return { state, data: replay };

  if (!state.goals.some((goal) => goal.goal_id === goalId)) return { state, data: null };
  const nextState = clonePMOSState(state);
  const ts = nowIso();
  const baseCount = nextState.requirements.filter((item) => item.goal_id === goalId).length;
  const added: Requirement[] = [
    {
      requirement_id: `req-${goalId}-decision-quality-${baseCount + 1}`,
      goal_id: goalId,
      parent_requirement_id:
        nextState.requirements.find((item) => item.goal_id === goalId && item.abstraction_level <= 3)
          ?.requirement_id ?? null,
      requirement_type: "quality",
      abstraction_level: 5,
      title: "Human decisions include PM recommendation, risk, confidence, and downstream impact",
      description:
        input.focus ??
        "Decision packets should replace raw activity streams in primary product views.",
      source: "pm",
      status: "ready",
      priority: "p1",
      acceptance_signal: "Inbox decision can be resolved without inspecting raw logs",
      verification_method: "pm_review",
      owner_participant_id:
        nextState.participants.find((participant) => participant.goal_id === goalId && participant.agent_id === "pm-root")
          ?.participant_id ?? null,
      created_by_actor_id: "pm-root",
      pm_generated: true,
      confidence: "derived",
      evidence_refs: [],
      created_at: ts,
      updated_at: ts,
    },
  ];
  nextState.requirements.push(...added);
  const goalIndex = nextState.goals.findIndex((goal) => goal.goal_id === goalId);
  if (goalIndex >= 0 && nextState.goals[goalIndex]!.status === "draft") {
    nextState.goals[goalIndex] = {
      ...nextState.goals[goalIndex]!,
      status: "planning",
      updated_at: ts,
    };
  }
  const data = {
    goal_id: goalId,
    requirements_added: added,
    requirement_tree: goalScoped(nextState.requirements, goalId),
    clarifying_questions: [
      "Which outcomes are allowed to slip if the deadline becomes unsafe?",
      "Which human decisions may be batched into the daily brief?",
    ],
    pm_recommendation:
      "Treat this goal as Level 2 managed autonomy until privileged release actions are reached.",
  };
  rememberIdempotency(
    nextState,
    "goal.refine_requirements",
    goalId,
    input.idempotencyKey,
    data,
  );
  return { state: nextState, data };
}

export function applyPlanPMOSGoal(
  state: PMOSState,
  goalId: string,
  input: PMOSPlanInput,
): MutationResult<{
  pm_plan_id: string;
  goal_id: string;
  status: "draft" | "approval_ready" | "dispatch_preview";
  missions: Mission[];
  task_contracts: TaskContract[];
  assignments_preview: Assignment[];
  approval_gates: string[];
  pm_recommendation: string;
  idempotent_replay?: boolean;
}> {
  const replay = idempotencyLookup<{
    pm_plan_id: string;
    goal_id: string;
    status: "draft" | "approval_ready" | "dispatch_preview";
    missions: Mission[];
    task_contracts: TaskContract[];
    assignments_preview: Assignment[];
    approval_gates: string[];
    pm_recommendation: string;
    idempotent_replay?: boolean;
  }>(state, "goal.plan", goalId, input.idempotencyKey);
  if (replay) return { state, data: replay };

  if (!state.goals.some((goal) => goal.goal_id === goalId)) return { state, data: null };
  const nextState = clonePMOSState(state);
  const ts = nowIso();
  const goalIndex = nextState.goals.findIndex((goal) => goal.goal_id === goalId);
  if (goalIndex >= 0) {
    nextState.goals[goalIndex] = {
      ...nextState.goals[goalIndex]!,
      status: "awaiting_plan_approval",
      updated_at: ts,
    };
  }
  const missions = goalScoped(nextState.missions, goalId);
  const data = {
    pm_plan_id: `pm-plan-${goalId}-v${Math.max(1, missions.length)}`,
    goal_id: goalId,
    status: input.planning_mode ?? "approval_ready",
    missions,
    task_contracts: goalScoped(nextState.task_contracts, goalId),
    assignments_preview: goalScoped(nextState.assignments, goalId),
    approval_gates: ["production_deploy", "external_send", "budget_overrun", "major_scope_change"],
    pm_recommendation:
      "Approve the plan after resolving any founder-owned decision cards; dispatch remains mock-only and does not connect to OpenClaw.",
  };
  nextState.autonomy_ledger.push({
    autonomy_ledger_id: `aut-ledger-plan-${Date.now().toString(36)}`,
    occurred_at: ts,
    pm_agent_id: "pm-root",
    goal_id: goalId,
    mission_id: null,
    action_type: "plan_requested",
    summary: "Generated a mock PM plan for review",
    why_pm_did_it:
      "The user requested planning and the autonomy envelope allows plan drafts without live dispatch.",
    autonomy_envelope_id:
      nextState.autonomy_envelopes.find((envelope) => envelope.scope_id === goalId)
        ?.autonomy_envelope_id ?? `ae-${goalId}-v1`,
    policy_decision_id: null,
    risk_tier: "yellow",
    reversible: true,
    human_was_not_asked_because:
      "This route only creates mock planning state; it does not dispatch OpenClaw work.",
    evidence_refs: [],
  });
  rememberIdempotency(nextState, "goal.plan", goalId, input.idempotencyKey, data);
  return { state: nextState, data };
}

export function applyPatchPMOSAutonomy(
  state: PMOSState,
  goalId: string,
  input: PMOSAutonomyPatchInput,
): MutationResult<PMOSGoalAutonomyState> {
  const nextState = clonePMOSState(state);
  const index = nextState.autonomy_envelopes.findIndex(
    (item) => item.scope_type === "goal" && item.scope_id === goalId,
  );
  if (index === -1) return { state, data: null };
  const current = nextState.autonomy_envelopes[index]!;
  const ts = nowIso();
  nextState.autonomy_envelopes[index] = {
    ...current,
    ...Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)),
    updated_at: ts,
  };
  nextState.autonomy_ledger.push({
    autonomy_ledger_id: `aut-ledger-autonomy-${Date.now().toString(36)}`,
    occurred_at: ts,
    pm_agent_id: "pm-root",
    goal_id: goalId,
    mission_id: null,
    action_type: "autonomy_envelope_updated",
    summary: "Updated autonomy envelope controls",
    why_pm_did_it: "A human changed PM boundaries through the autonomy API.",
    autonomy_envelope_id: current.autonomy_envelope_id,
    policy_decision_id: null,
    risk_tier: "yellow",
    reversible: true,
    human_was_not_asked_because: "The request itself came from a human-controlled API call.",
    evidence_refs: [],
  });
  return { state: nextState, data: getPMOSGoalAutonomy(nextState, goalId) };
}
