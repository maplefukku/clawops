import type {
  Assignment as GoalAssignment,
  AutonomyEnvelope,
  AutonomyLedgerEntry,
  Capability,
  Constraint,
  DelegationDecision,
  Deliverable,
  Goal as PMGoal,
  InboxItem,
  Mission as GoalMission,
  OrganizationHealthSnapshot,
  Participant,
  PMInitiative,
  Requirement as PMRequirement,
  ResponsibilityBoundary,
  ReviewContract as GoalReviewContract,
  ReviewResult as GoalReviewResult,
  StandingOrder,
  TaskContract as GoalTaskContract,
} from "@/types/entities";
import { goalFirstMockState } from "@/lib/goal-mock-state";
import { localizeMockData } from "@/lib/mock-japanese";

// ─── Founder HQ types ────────────────────────────────────────────────────────

export type PMHealth = {
  status: "healthy" | "degraded" | "offline";
  last_sync_at: string; // ISO
  running_since: string; // ISO
};

export type FounderInboxItemType =
  | "approval"
  | "decision"
  | "review"
  | "blocked"
  | "escalation"
  | "human_task"
  | "fyi";

export type FounderInboxItemStatus =
  | "open"
  | "waiting_on_pm"
  | "done"
  | "deferred";

export type InboxDecisionAction =
  | "approve_once"
  | "deny"
  | "ask_pm_to_replan"
  | "delegate_to_human"
  | "pause_goal";

export type FounderInboxItem = {
  id: string;
  type: FounderInboxItemType;
  title: string;
  why_human_needed: string;
  pm_recommendation: { option_id: InboxDecisionAction; summary: string; rationale: string };
  options: { id: InboxDecisionAction; label: string; expected_effect: string }[];
  risk: "low" | "medium" | "high";
  confidence: "exact" | "derived" | "inferred" | "conflict" | "unknown";
  evidence_refs: string[];
  due_at?: string;
  if_ignored?: string;
  status: FounderInboxItemStatus;
  blocks: string[];
  mission_id?: string;
  created_at: string;
  decided_at?: string;
};

export type Mission = {
  id: string;
  title: string;
  outcome: string;
  priority: "p0" | "p1" | "p2";
  state: "running" | "blocked" | "done" | "paused";
  blocker?: { type: string; ref: string; summary: string };
  owner: string;
  agents: string[];
  next_checkpoint_at: string;
  plan: {
    id: string;
    title: string;
    owner: string;
    state: "pending" | "running" | "waiting" | "done";
    due_at?: string;
    depends_on?: string[];
  }[];
};

export type Goal = {
  id: string;
  title: string;
  desired_outcome: string;
  status: "active" | "at_risk" | "blocked" | "completed" | "paused";
  owner: string;
  pm_agent_id: string;
  target_end_at: string;
  success_criteria: string[];
};

export type Requirement = {
  id: string;
  goal_id: string;
  parent_requirement_id?: string;
  title: string;
  requirement_type: "outcome" | "functional" | "quality" | "constraint";
  abstraction_level: 2 | 3 | 4 | 5;
  status: "active" | "blocked" | "verifying" | "satisfied";
  owner: string;
  acceptance_signal: string;
  verification_method: string;
};

export type ParticipantRef = {
  id: string;
  name: string;
  type: "human" | "ai_agent" | "system";
  role: string;
};

export type TaskContract = {
  id: string;
  goal_id: string;
  mission_id: string;
  requirement_id: string;
  title: string;
  objective: string;
  owner: string;
  status: "ready" | "assigned" | "blocked" | "in_review" | "satisfied";
  risk_tier: "green" | "yellow" | "orange" | "red";
  scope: {
    included: string[];
    excluded: string[];
  };
  constraints: string[];
  allowed_tools: string[];
  forbidden_tools: string[];
  expected_artifacts: string[];
  acceptance_criteria: string[];
  approval_gates: string[];
  stop_conditions: string[];
  evidence_refs: string[];
};

export type AssignmentStatus =
  | "assigned"
  | "accepted"
  | "in_progress"
  | "submitted"
  | "under_review"
  | "needs_revision"
  | "done"
  | "blocked"
  | "waiting_on_human"
  | "failed"
  | "reassigned";

export type ReviewState =
  | "not_submitted"
  | "submitted"
  | "automated_review"
  | "pm_review"
  | "peer_review"
  | "human_review"
  | "needs_revision"
  | "accepted"
  | "rejected"
  | "blocked_by_policy";

export type AssignmentBlocker = {
  type: "human_decision" | "dependency" | "policy" | "evidence" | "capacity";
  summary: string;
  owner: string;
  since: string;
  inbox_item_id?: string;
};

export type ProgressUpdate = {
  id: string;
  summary: string;
  status: AssignmentStatus;
  percent_estimate: number;
  blocked: boolean;
  blocker_reason?: string;
  evidence_refs: string[];
  created_at: string;
};

export type EvidenceSummary = {
  title: string;
  summary: string;
  evidence_refs: string[];
};

export type OperationalAssignment = {
  id: string;
  task_contract_id: string;
  assignee: ParticipantRef;
  assigned_by: string;
  assignment_reason: string;
  status: AssignmentStatus;
  due_at: string;
  next_checkpoint_at: string;
  review_required: boolean;
  review_state: ReviewState;
  progress_percent: number;
  last_progress_at: string;
  last_progress_summary: string;
  blocker?: AssignmentBlocker;
  progress_updates: ProgressUpdate[];
  submitted_at?: string;
  completed_at?: string;
  review_result_id?: string;
  revision_count: number;
  evidence_summary: EvidenceSummary[];
  pm_next_action: string;
};

export type ReviewContract = {
  id: string;
  task_contract_id: string;
  review_type: "automated" | "pm_review" | "peer_review" | "human_review";
  reviewer: ParticipantRef;
  criteria: {
    id: string;
    description: string;
    required: boolean;
  }[];
  evidence_required: string[];
  max_revision_count: number;
  escalate_if_failed_after: number;
};

export type ReviewResult = {
  id: string;
  review_contract_id: string;
  assignment_id: string;
  result:
    | "accepted"
    | "needs_revision"
    | "rejected"
    | "requires_peer_review"
    | "requires_human_review"
    | "blocked_by_policy";
  summary: string;
  passed_criteria: string[];
  failed_criteria: string[];
  revision_request?: string;
  confidence: "exact" | "derived" | "inferred" | "conflict" | "unknown";
  evidence_refs: string[];
  reviewed_at: string;
};

export type AgentLite = {
  id: string;
  name: string;
  role: string;
  availability: "available" | "running" | "blocked" | "waiting" | "offline";
  current_task?: string;
  load: "idle" | "low" | "medium" | "high";
};

export type RunningWithoutYouItem = {
  id: string;
  agent_id: string;
  summary: string;
  state: "running" | "waiting" | "blocked";
  related_mission?: string;
};

export type OrgHealthState =
  | "healthy"
  | "strained"
  | "overloaded"
  | "fragmented"
  | "unsafe"
  | "stalled";

export type OrgSignalStatus = "healthy" | "watch" | "strained" | "blocked";

export type OrgHealthSignal = {
  id: string;
  label: string;
  status: OrgSignalStatus;
  value: string;
  summary: string;
  om_recommendation: string;
  evidence_refs: string[];
};

export type AgentLoadSignal = {
  participant_id: string;
  display_name: string;
  role: string;
  active_assignments: number;
  review_queue: number;
  max_parallel_assignments: number;
  status: "available" | "busy" | "overloaded" | "waiting" | "blocked";
  ownership_note: string;
};

export type PromotionCandidate = {
  participant_id: string;
  display_name: string;
  current_role: string;
  suggested_next_role: string;
  scope: string;
  readiness: "observe" | "trial" | "ready";
  first_pass_review_rate: number;
  deadline_hit_rate: number;
  evidence_quality: number;
  human_override_rate: number;
  pm_recommendation: string;
  evidence_refs: string[];
};

export type SubPMProposal = {
  id: string;
  title: string;
  candidate_participant_id: string;
  candidate_name: string;
  why_now: string[];
  scope: string;
  responsibility_boundary: string[];
  allowed_actions: string[];
  approval_required_actions: string[];
  budget_limit: {
    max_cost_usd: number;
    max_parallel_assignments: number;
    expires_after: string;
  };
  approval_state: "requires_human_approval" | "approved" | "within_envelope";
  risk: "low" | "medium" | "high";
  evidence_refs: string[];
};

export type OMDecision = {
  id: string;
  decided_at: string;
  decision_type:
    | "create_sub_pm"
    | "promote_participant"
    | "reduce_authority"
    | "rebalance_load"
    | "create_reviewer_pool"
    | "update_responsibility_boundary";
  title: string;
  outcome: string;
  authority_change: "none" | "proposed" | "approved" | "reduced";
  evidence_refs: string[];
};

export type OrgIntelligence = {
  generated_at: string;
  health_state: OrgHealthState;
  summary: string;
  why_change_now: string[];
  health_signals: OrgHealthSignal[];
  agent_load_distribution: AgentLoadSignal[];
  promotion_candidates: PromotionCandidate[];
  sub_pm_proposals: SubPMProposal[];
  recent_decisions: OMDecision[];
};

export type PMBriefing = {
  greeting: string;
  top_blocker_id?: string;
  changed_since_last_time: string[];
  generated_at: string;
};

export type ChatMessage = {
  id: string;
  role: "founder" | "pm";
  text: string;
  created_at: string;
  context_used?: string[];
  draft_actions?: {
    id: string;
    label: string;
    kind: "create_inbox" | "delegate" | "replan" | "show_evidence";
  }[];
};

export type PMState = {
  activeGoalId: string | null;
  domainGoals: PMGoal[];
  domainRequirements: PMRequirement[];
  constraints: Constraint[];
  participants: Participant[];
  capabilities: Capability[];
  goalMissions: GoalMission[];
  domainTaskContracts: GoalTaskContract[];
  domainAssignments: GoalAssignment[];
  domainReviewContracts: GoalReviewContract[];
  domainReviewResults: GoalReviewResult[];
  goalInbox: InboxItem[];
  deliverables: Deliverable[];
  autonomyEnvelopes: AutonomyEnvelope[];
  standingOrders: StandingOrder[];
  pmInitiatives: PMInitiative[];
  autonomyLedger: AutonomyLedgerEntry[];
  organizationHealthSnapshots: OrganizationHealthSnapshot[];
  responsibilityBoundaries: ResponsibilityBoundary[];
  delegationDecisions: DelegationDecision[];
  pmHealth: PMHealth;
  briefing: PMBriefing;
  inbox: FounderInboxItem[];
  goals: Goal[];
  requirements: Requirement[];
  missions: Mission[];
  taskContracts: TaskContract[];
  assignments: OperationalAssignment[];
  reviewContracts: ReviewContract[];
  reviewResults: ReviewResult[];
  agents: AgentLite[];
  runningWithoutYou: RunningWithoutYouItem[];
  org: OrgIntelligence;
  chatTranscript: ChatMessage[];
};

// ─── Mock data ────────────────────────────────────────────────────────────────

const FOUNDER: ParticipantRef = {
  id: "founder",
  name: "Founder",
  type: "human",
  role: "Product direction and approval authority",
};

const ROOT_PM: ParticipantRef = {
  id: "pm",
  name: "Root PM",
  type: "ai_agent",
  role: "Autonomous PM agent",
};

const RESEARCH_AGENT: ParticipantRef = {
  id: "clawops-research",
  name: "Research",
  type: "ai_agent",
  role: "Market research and evidence collection",
};

const WRITER_AGENT: ParticipantRef = {
  id: "clawops-writer",
  name: "Writer",
  type: "ai_agent",
  role: "Copy, release notes, and customer-facing wording",
};

const DEV_AGENT: ParticipantRef = {
  id: "clawops-dev",
  name: "Dev",
  type: "ai_agent",
  role: "Full-stack implementation and Stripe integration",
};

const QA_AGENT: ParticipantRef = {
  id: "clawops-qa",
  name: "QA",
  type: "ai_agent",
  role: "Quality checks and regression testing",
};

const OPS_AGENT: ParticipantRef = {
  id: "clawops-ops",
  name: "Ops",
  type: "ai_agent",
  role: "Release operations and feature flags",
};

const ACTIVE_GOAL_ID = "goal-paid-beta-launch";
const hourFromNow = (hours: number) =>
  new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
const dayFromNow = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

const rawPmState: PMState = {
  activeGoalId: ACTIVE_GOAL_ID,
  domainGoals: [
    {
      goal_id: ACTIVE_GOAL_ID,
      title: "Launch the paid beta without lowering the quality bar",
      description:
        "The PM agent coordinates pricing, copy, billing, QA, release approval, and org load for a limited paid beta.",
      desired_outcome:
        "Acquire the first 10 paid beta users through a reviewed pricing, billing, and release flow.",
      status: "active",
      priority: "p0",
      created_by_actor_id: "founder",
      pm_agent_id: "pm",
      created_at: dayFromNow(-5),
      updated_at: hourFromNow(-8),
      target_start_at: dayFromNow(-4),
      target_end_at: dayFromNow(7),
      actual_completed_at: null,
      success_criteria: [
        "Founder approves pricing direction before dependent launch work proceeds",
        "Billing smoke tests pass and are reviewed before release approval",
        "Customer-facing copy is submitted, reviewed, and accepted before external send",
        "PM records autonomous replans and escalates only human-required decisions",
      ],
    },
  ],
  domainRequirements: [
    {
      requirement_id: "req-vision-human-ai-os",
      goal_id: ACTIVE_GOAL_ID,
      parent_requirement_id: null,
      requirement_type: "vision",
      abstraction_level: 0,
      title: "Human x AI organization runs through PM intent",
      description:
        "Humans set goals and boundaries; the PM agent decomposes work and coordinates humans and AI agents.",
      source: "user",
      status: "planned",
      priority: "p0",
      acceptance_signal: "Goal can move without raw-log monitoring by the founder",
      verification_method: "scenario_eval",
      owner_participant_id: "participant-founder",
      created_by_actor_id: "founder",
      pm_generated: false,
      confidence: "declared",
      evidence_refs: ["product-direction-2026-04-26"],
      created_at: dayFromNow(-5),
      updated_at: dayFromNow(-5),
    },
    {
      requirement_id: "req-strategy-goal-first",
      goal_id: ACTIVE_GOAL_ID,
      parent_requirement_id: "req-vision-human-ai-os",
      requirement_type: "strategy",
      abstraction_level: 1,
      title: "Goal-first PM operating model",
      description:
        "Center the product on Goal, Requirement, Mission, Task Contract, Assignment, Review, and Inbox.",
      source: "pm",
      status: "planned",
      priority: "p0",
      acceptance_signal: "Primary surfaces can be powered without AgentOps dashboard state",
      verification_method: "pm_review",
      owner_participant_id: "participant-root-pm",
      created_by_actor_id: "pm",
      pm_generated: true,
      confidence: "derived",
      evidence_refs: ["pm-plan-v1"],
      created_at: dayFromNow(-4),
      updated_at: hourFromNow(-16),
    },
    {
      requirement_id: "req-goal-paid-beta",
      goal_id: ACTIVE_GOAL_ID,
      parent_requirement_id: "req-strategy-goal-first",
      requirement_type: "outcome",
      abstraction_level: 2,
      title: "Paid beta launch is coordinated by the PM agent",
      description:
        "Pricing, billing, launch copy, QA, and release approval are planned and assigned as one goal.",
      source: "pm",
      status: "in_progress",
      priority: "p0",
      acceptance_signal: "All dependent work is either assigned, blocked with owner, under review, or done",
      verification_method: "evidence_review",
      owner_participant_id: "participant-root-pm",
      created_by_actor_id: "pm",
      pm_generated: true,
      confidence: "derived",
      evidence_refs: ["mission-paid-beta"],
      created_at: dayFromNow(-4),
      updated_at: hourFromNow(-8),
    },
    {
      requirement_id: "req-outcome-decision-packets",
      goal_id: ACTIVE_GOAL_ID,
      parent_requirement_id: "req-goal-paid-beta",
      requirement_type: "outcome",
      abstraction_level: 3,
      title: "Founder sees decisions and exceptions, not raw activity",
      description:
        "Human attention is reserved for product direction, brand review, credentials, and release approval.",
      source: "pm",
      status: "in_progress",
      priority: "p0",
      acceptance_signal:
        "Open Inbox items each include why human is needed, recommendation, options, risk, and evidence",
      verification_method: "human_acceptance",
      owner_participant_id: "participant-root-pm",
      created_by_actor_id: "pm",
      pm_generated: true,
      confidence: "derived",
      evidence_refs: ["inbox-001", "inbox-005"],
      created_at: dayFromNow(-3),
      updated_at: hourFromNow(-1.5),
    },
    {
      requirement_id: "req-task-pricing-decision",
      goal_id: ACTIVE_GOAL_ID,
      parent_requirement_id: "req-outcome-decision-packets",
      requirement_type: "functional",
      abstraction_level: 5,
      title: "Founder pricing decision unblocks copy, billing, and launch sequencing",
      description:
        "PM prepares a decision packet and keeps dependent work blocked until a pricing branch is chosen.",
      source: "pm",
      status: "planned",
      priority: "p0",
      acceptance_signal: "Decision record selects pricing or requests replan",
      verification_method: "human_acceptance",
      owner_participant_id: "participant-founder",
      created_by_actor_id: "pm",
      pm_generated: true,
      confidence: "derived",
      evidence_refs: ["competitor-pricing-scan-2025-04-24", "qa-pricing-audit-001"],
      created_at: dayFromNow(-2),
      updated_at: hourFromNow(-1),
    },
    {
      requirement_id: "req-task-review-gates",
      goal_id: ACTIVE_GOAL_ID,
      parent_requirement_id: "req-goal-paid-beta",
      requirement_type: "quality",
      abstraction_level: 5,
      title: "Submitted work is not done until reviewed against its contract",
      description:
        "Every submitted deliverable needs a Review Contract and a Review Result before PM marks it done.",
      source: "pm",
      status: "in_progress",
      priority: "p0",
      acceptance_signal: "Submitted, under-review, needs-revision, and accepted examples exist",
      verification_method: "quality_gate",
      owner_participant_id: "participant-qa",
      created_by_actor_id: "pm",
      pm_generated: true,
      confidence: "derived",
      evidence_refs: ["rr-founder-brief-template", "rr-release-notes-review"],
      created_at: dayFromNow(-2),
      updated_at: hourFromNow(-1),
    },
    {
      requirement_id: "req-task-autonomy-envelope",
      goal_id: ACTIVE_GOAL_ID,
      parent_requirement_id: "req-strategy-goal-first",
      requirement_type: "constraint",
      abstraction_level: 5,
      title: "PM autonomy remains bounded by approval gates and budgets",
      description:
        "Production deploy, external send, credentials, budget overrun, and major scope change require human approval.",
      source: "pm",
      status: "ready",
      priority: "p0",
      acceptance_signal: "Autonomy Envelope and ledger explain allowed PM initiatives",
      verification_method: "evidence_review",
      owner_participant_id: "participant-root-pm",
      created_by_actor_id: "pm",
      pm_generated: true,
      confidence: "derived",
      evidence_refs: ["ae-paid-beta-v1", "ledger-qa-review-task"],
      created_at: hourFromNow(-36),
      updated_at: hourFromNow(-35),
    },
    {
      requirement_id: "req-task-subpm-boundary",
      goal_id: ACTIVE_GOAL_ID,
      parent_requirement_id: "req-strategy-goal-first",
      requirement_type: "strategy",
      abstraction_level: 5,
      title: "Sub-PM proposal has a narrow responsibility boundary",
      description:
        "OM may propose QA Sub-PM authority for reviews and revisions without deploy or scope-change authority.",
      source: "pm",
      status: "ready",
      priority: "p1",
      acceptance_signal: "ResponsibilityBoundary and DelegationDecision are ready for approval",
      verification_method: "pm_review",
      owner_participant_id: "participant-root-pm",
      created_by_actor_id: "pm",
      pm_generated: true,
      confidence: "derived",
      evidence_refs: ["rb-qa-paid-beta", "delegation-qa-subpm"],
      created_at: hourFromNow(-12),
      updated_at: hourFromNow(-0.5),
    },
  ],
  constraints: [
    {
      constraint_id: "constraint-launch-deadline",
      goal_id: ACTIVE_GOAL_ID,
      constraint_type: "deadline",
      name: "Paid beta launch window",
      description: "Target launch remains within seven days unless founder approves a scope tradeoff.",
      severity: "high",
      source: "user",
      enforcement_mode: "pm_warning",
      created_at: dayFromNow(-5),
    },
    {
      constraint_id: "constraint-prod-deploy-approval",
      goal_id: ACTIVE_GOAL_ID,
      constraint_type: "approval_required",
      name: "Production deploy requires approval",
      description: "No PM, Sub-PM, or agent may deploy to production without explicit human approval.",
      severity: "blocking",
      source: "policy",
      enforcement_mode: "approval_gate",
      created_at: dayFromNow(-5),
    },
    {
      constraint_id: "constraint-credential-boundary",
      goal_id: ACTIVE_GOAL_ID,
      constraint_type: "security",
      name: "Credentials stay human-owned",
      description: "Agents may summarize credential posture but cannot request or mutate production secrets.",
      severity: "blocking",
      source: "policy",
      enforcement_mode: "hard_block",
      created_at: dayFromNow(-4),
    },
  ],
  participants: [
    {
      participant_id: "participant-founder",
      goal_id: ACTIVE_GOAL_ID,
      participant_type: "human",
      display_name: "Founder",
      actor_ref: "founder",
      agent_id: null,
      human_ref: "founder",
      availability: { status: "busy", timezone: "Asia/Tokyo", weekly_capacity_hours: 6 },
      approval_authority: ["pricing_direction", "production_deploy", "external_send", "scope_change"],
      status: "busy",
    },
    {
      participant_id: "participant-root-pm",
      goal_id: ACTIVE_GOAL_ID,
      participant_type: "ai_agent",
      display_name: "Root PM",
      actor_ref: "pm",
      agent_id: "pm",
      human_ref: null,
      availability: { status: "available", timezone: "Asia/Tokyo", max_parallel_assignments: 6 },
      approval_authority: ["low_risk_assignment", "pm_review", "local_replan"],
      status: "available",
    },
    {
      participant_id: "participant-research",
      goal_id: ACTIVE_GOAL_ID,
      participant_type: "ai_agent",
      display_name: "Research",
      actor_ref: "clawops-research",
      agent_id: "clawops-research",
      human_ref: null,
      availability: { status: "busy", current_queue_count: 2, max_parallel_assignments: 3 },
      approval_authority: [],
      status: "busy",
    },
    {
      participant_id: "participant-writer",
      goal_id: ACTIVE_GOAL_ID,
      participant_type: "ai_agent",
      display_name: "Writer",
      actor_ref: "clawops-writer",
      agent_id: "clawops-writer",
      human_ref: null,
      availability: { status: "blocked", blocker: "pricing decision" },
      approval_authority: [],
      status: "blocked",
    },
    {
      participant_id: "participant-dev",
      goal_id: ACTIVE_GOAL_ID,
      participant_type: "ai_agent",
      display_name: "Dev",
      actor_ref: "clawops-dev",
      agent_id: "clawops-dev",
      human_ref: null,
      availability: { status: "busy", current_queue_count: 3, max_parallel_assignments: 3 },
      approval_authority: [],
      status: "busy",
    },
    {
      participant_id: "participant-qa",
      goal_id: ACTIVE_GOAL_ID,
      participant_type: "ai_agent",
      display_name: "QA",
      actor_ref: "clawops-qa",
      agent_id: "clawops-qa",
      human_ref: null,
      availability: { status: "busy", review_queue_count: 4, max_parallel_assignments: 3 },
      approval_authority: ["low_risk_quality_review"],
      status: "busy",
    },
  ],
  capabilities: [
    {
      capability_id: "cap-root-pm-plan",
      participant_id: "participant-root-pm",
      capability_key: "goal_decomposition",
      display_name: "Goal decomposition and local replanning",
      level: "expert",
      confidence: "verified",
      evidence_refs: ["pm-plan-v1", "ledger-replan-copy-review"],
      limitations: ["Cannot approve deploy, external send, credentials, or major scope change"],
      requires_approval_for: ["production_deploy", "external_send", "budget_overrun"],
    },
    {
      capability_id: "cap-research-evidence",
      participant_id: "participant-research",
      capability_key: "public_web_research",
      display_name: "Public web research with source evidence",
      level: "strong",
      confidence: "verified",
      evidence_refs: ["competitor-pricing-scan-2025-04-24"],
      limitations: ["No login, paid reports, or outreach"],
      requires_approval_for: ["paid_data_access", "external_outreach"],
    },
    {
      capability_id: "cap-dev-stripe",
      participant_id: "participant-dev",
      capability_key: "stripe_test_mode_implementation",
      display_name: "Stripe Checkout and webhook implementation in test mode",
      level: "strong",
      confidence: "observed",
      evidence_refs: ["stripe-smoke-test-pass"],
      limitations: ["No production secret access", "No production deploy"],
      requires_approval_for: ["production_deploy", "production_secret_change"],
    },
    {
      capability_id: "cap-qa-review",
      participant_id: "participant-qa",
      capability_key: "release_quality_review",
      display_name: "Release quality review and revision requests",
      level: "expert",
      confidence: "verified",
      evidence_refs: ["qa-pricing-audit-001", "billing-smoke-report-v1"],
      limitations: ["Cannot waive quality gates or approve release"],
      requires_approval_for: ["quality_exception", "production_deploy"],
    },
  ],
  goalMissions: [
    {
      mission_id: "mission-requirements",
      goal_id: ACTIVE_GOAL_ID,
      parent_mission_id: null,
      title: "Refine goal intent into task-ready requirements",
      description: "Keep the requirement tree explicit from vision to task-ready launch requirements.",
      status: "done",
      owner_participant_id: "participant-root-pm",
      pm_rationale: "Task Contracts need traceable requirements before dispatch.",
      priority: "p0",
      sequence_index: 0,
      depends_on_mission_ids: [],
      created_by_pm_plan_id: "pm-plan-v1",
      created_at: dayFromNow(-5),
      updated_at: hourFromNow(-20),
    },
    {
      mission_id: "mission-paid-beta",
      goal_id: ACTIVE_GOAL_ID,
      parent_mission_id: null,
      title: "Resolve paid beta pricing and launch sequencing",
      description: "Prepare pricing decision, unblock copy and billing work, and keep release approval gated.",
      status: "blocked",
      owner_participant_id: "participant-root-pm",
      pm_rationale: "Pricing is the highest-leverage human decision and blocks downstream launch work.",
      priority: "p0",
      sequence_index: 1,
      depends_on_mission_ids: [],
      created_by_pm_plan_id: "pm-plan-v1",
      created_at: dayFromNow(-4),
      updated_at: hourFromNow(-1),
    },
    {
      mission_id: "mission-billing-stripe",
      goal_id: ACTIVE_GOAL_ID,
      parent_mission_id: null,
      title: "Validate billing path in Stripe test mode",
      description: "Implement and review Checkout, webhook, smoke test, and rollback notes without production mutation.",
      status: "active",
      owner_participant_id: "participant-dev",
      pm_rationale: "Billing quality is launch-critical but can proceed safely in test mode.",
      priority: "p0",
      sequence_index: 2,
      depends_on_mission_ids: ["mission-paid-beta"],
      created_by_pm_plan_id: "pm-plan-v1",
      created_at: dayFromNow(-4),
      updated_at: hourFromNow(-0.5),
    },
    {
      mission_id: "mission-review-quality",
      goal_id: ACTIVE_GOAL_ID,
      parent_mission_id: null,
      title: "Review submitted outputs before they count as done",
      description: "Run PM, peer-agent, automated, and human reviews against explicit contracts.",
      status: "under_review",
      owner_participant_id: "participant-qa",
      pm_rationale: "Submitted work must not advance the goal until contract review passes.",
      priority: "p1",
      sequence_index: 3,
      depends_on_mission_ids: ["mission-billing-stripe"],
      created_by_pm_plan_id: "pm-plan-v1",
      created_at: dayFromNow(-3),
      updated_at: hourFromNow(-1),
    },
    {
      mission_id: "mission-org-growth",
      goal_id: ACTIVE_GOAL_ID,
      parent_mission_id: null,
      title: "Prepare a narrow QA Sub-PM proposal",
      description: "Create a responsibility boundary for QA review flow without privileged authority.",
      status: "ready",
      owner_participant_id: "participant-root-pm",
      pm_rationale: "Review backlog and agent load suggest a limited delegation trial.",
      priority: "p1",
      sequence_index: 4,
      depends_on_mission_ids: ["mission-review-quality"],
      created_by_pm_plan_id: "pm-plan-v1",
      created_at: hourFromNow(-18),
      updated_at: hourFromNow(-0.5),
    },
  ],
  domainTaskContracts: goalFirstMockState.domainTaskContracts,
  domainAssignments: goalFirstMockState.domainAssignments,
  domainReviewContracts: goalFirstMockState.domainReviewContracts,
  domainReviewResults: goalFirstMockState.domainReviewResults,
  goalInbox: goalFirstMockState.goalInbox,
  deliverables: goalFirstMockState.deliverables,
  autonomyEnvelopes: goalFirstMockState.autonomyEnvelopes,
  standingOrders: goalFirstMockState.standingOrders,
  pmInitiatives: goalFirstMockState.pmInitiatives,
  autonomyLedger: goalFirstMockState.autonomyLedger,
  organizationHealthSnapshots: goalFirstMockState.organizationHealthSnapshots,
  responsibilityBoundaries: goalFirstMockState.responsibilityBoundaries,
  delegationDecisions: goalFirstMockState.delegationDecisions,

  pmHealth: {
    status: "healthy",
    last_sync_at: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    running_since: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
  },

  briefing: {
    greeting: "おはよう。今日のあなたの出番は6件です。進行を止めている高リスク判断は3件です。",
    top_blocker_id: "inbox-001",
    changed_since_last_time: [
      "QAがリリースノート2件をレビュー可能にしました",
      "Stripeのスモークテストが通過しました",
      "Writerがv2チェンジログ草案を更新しました",
    ],
    generated_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  },

  inbox: [
    {
      id: "inbox-001",
      type: "decision",
      title: "料金ページは3段階SaaS料金で進めるか決める",
      why_human_needed:
        "価格ポジショニングはPMが勝手に決めるべきでない事業判断です。誤るとベータ公開後の学習が歪みます。",
      pm_recommendation: {
        option_id: "approve_once",
        summary: "3段階SaaS料金（$0 / $49 / $149）",
        rationale:
          "競合分析では、$99固定より$49入口の方が離脱を抑えやすい傾向です。QAは$0プランがトライアル登録を増やすと見ています。",
      },
      options: [
        {
          id: "approve_once",
          label: "PM推奨で今回だけ進める",
          expected_effect: "Writerは料金コピーを確定し、DevはStripeプラン接続へ進めます",
        },
        {
          id: "deny",
          label: "$99固定案に戻す",
          expected_effect: "実装は少し短縮しますが、10有料ユーザー獲得の見込みは下がります",
        },
        {
          id: "ask_pm_to_replan",
          label: "PMに別案を再計画させる",
          expected_effect: "料金コピーとStripe接続を止めたまま、PMが選択肢を作り直します",
        },
      ],
      risk: "high",
      confidence: "derived",
      evidence_refs: [
        "competitor-pricing-scan-2025-04-24",
        "qa-pricing-audit-001",
      ],
      due_at: hourFromNow(4),
      if_ignored:
        "clawops-writerは料金コピーを確定できず、clawops-devはStripeプランを接続できません。ベータ公開が遅れます。",
      status: "open",
      blocks: ["mission-paid-beta", "clawops-writer", "clawops-dev"],
      mission_id: "mission-paid-beta",
      created_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "inbox-002",
      type: "review",
      title: "最終LPコピーをブランド/プロダクト観点で承認する",
      why_human_needed:
        "Submitted task needs human brand, product, and final approval before PM can mark the deliverable accepted. Tone and promise strength are subjective and customer-facing.",
      pm_recommendation: {
        option_id: "approve_once",
        summary: "Option Bのコピーを最終稿として承認",
        rationale:
          "PM reviewとQA copy checkは通過済みです。Legal riskは低く、Brand riskは創業者判断だけが残っています。",
      },
      options: [
        {
          id: "approve_once",
          label: "最終稿として承認",
          expected_effect: "Deliverableをacceptedにし、Opsの公開チェックへ進めます",
        },
        {
          id: "deny",
          label: "差し戻す",
          expected_effect: "Writerへ修正依頼を戻し、PMが差分レビューを作成します",
        },
        {
          id: "ask_pm_to_replan",
          label: "レビュー基準を作り直す",
          expected_effect: "PMがブランド/法務/プロダクト基準を分けて再レビューします",
        },
      ],
      risk: "medium",
      confidence: "exact",
      evidence_refs: ["lp-copy-final-option-b", "pm-copy-review-rr-014", "qa-claims-check-003"],
      due_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      if_ignored:
        "LPはsubmittedのまま止まり、公開承認に進めません。PMは低リスクな校正だけ継続します。",
      status: "open",
      blocks: ["step-copy", "step-launch"],
      mission_id: "mission-pm-briefing",
      created_at: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    },
    {
      id: "inbox-003",
      type: "human_task",
      title: "デザインパートナーに電話してベータ枠を確認する",
      why_human_needed:
        "関係性のある相手への確認は、自動送信ではなく創業者本人から行う必要があります。",
      pm_recommendation: {
        option_id: "delegate_to_human",
        summary: "創業者が今日中に5分だけ電話する",
        rationale:
          "PMが送信文面と確認事項を用意済みです。関係性の温度感だけは人間本人の方が成功率が高いです。",
      },
      options: [
        {
          id: "delegate_to_human",
          label: "自分が対応する",
          expected_effect: "PMは電話後の結果待ちに切り替え、次のアウトリーチは保留します",
        },
        {
          id: "ask_pm_to_replan",
          label: "PMに別ルートを探させる",
          expected_effect: "PMが既存関係に頼らないベータ候補リストを作ります",
        },
      ],
      risk: "low",
      confidence: "exact",
      evidence_refs: ["crm-contact-maya-design-partner"],
      due_at: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
      if_ignored:
        "デザインパートナー枠の確認が遅れますが、PMは低リスクな候補整理を続けます。",
      status: "open",
      blocks: [],
      created_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    },
    {
      id: "inbox-004",
      type: "blocked",
      title: "Stripe本番キーの所有者確認を渡す",
      why_human_needed:
        "PMとDev agentは本番credentialに触れられません。権限境界を越えるため、人間が所有者確認または委任先を決める必要があります。",
      pm_recommendation: {
        option_id: "delegate_to_human",
        summary: "Ops担当にcredential確認を委任",
        rationale:
          "PMは本番secretを読まずに、必要な確認項目だけをOpsへ渡せます。低リスクなsandbox作業は継続中です。",
      },
      options: [
        {
          id: "delegate_to_human",
          label: "Ops担当へ委任",
          expected_effect: "PMがcredential確認タスクをOpsへ作成し、Devはsandbox作業を続けます",
        },
        {
          id: "ask_pm_to_replan",
          label: "secretなしで再計画",
          expected_effect: "PMが本番接続を後段に回し、先にテスト可能な範囲へ計画を組み替えます",
        },
        {
          id: "pause_goal",
          label: "請求移行を一時停止",
          expected_effect: "Stripe移行Missionをpausedにし、PMは他Missionへ人員を戻します",
        },
      ],
      risk: "medium",
      confidence: "unknown",
      evidence_refs: ["stripe-secret-boundary-policy", "dev-sandbox-smoke-pass"],
      due_at: new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString(),
      if_ignored:
        "本番接続だけが止まります。PMはsandbox検証とrollback plan作成を続けます。",
      status: "open",
      blocks: ["mission-billing-stripe"],
      mission_id: "mission-billing-stripe",
      created_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    },
    {
      id: "inbox-005",
      type: "approval",
      title: "ウェイトリスト限定の本番公開を今回だけ承認する",
      why_human_needed:
        "production_deploy と external_send はAutonomy Envelope外です。PMはQA evidenceを要約しましたが、公開権限は人間承認が必要です。",
      pm_recommendation: {
        option_id: "approve_once",
        summary: "限定公開を今回だけ承認",
        rationale:
          "Lighthouse、決済スモーク、rollback planが揃っています。全体公開ではなくウェイトリスト限定ならblast radiusを抑えられます。",
      },
      options: [
        {
          id: "approve_once",
          label: "今回だけ承認",
          expected_effect: "Ops agentがこのversionだけを限定公開できます",
        },
        {
          id: "deny",
          label: "公開しない",
          expected_effect: "公開は止まり、PMが未達リスクと代替日程を更新します",
        },
        {
          id: "ask_pm_to_replan",
          label: "公開手順を再計画",
          expected_effect: "PMがQA、rollback、送信対象を組み直します",
        },
      ],
      risk: "high",
      confidence: "exact",
      evidence_refs: ["qa-release-gate-pass", "lighthouse-mobile-092", "rollback-plan-v1"],
      due_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      if_ignored:
        "有料ベータの公開は止まります。PMは公開前チェックと待機リスト整理だけ継続します。",
      status: "open",
      blocks: ["step-launch", "clawops-ops"],
      mission_id: "mission-paid-beta",
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "inbox-006",
      type: "escalation",
      title: "Enterprise要望をベータ範囲に入れるか判断する",
      why_human_needed:
        "重要顧客候補の要望が現在の成功基準と衝突しています。Scope changeとdeadline riskを伴うためPMだけでは決めません。",
      pm_recommendation: {
        option_id: "ask_pm_to_replan",
        summary: "今週は範囲外にし、PMにEnterprise向け別Missionを切らせる",
        rationale:
          "現Goalは7日以内の有料ベータ公開です。Enterprise要望は価値が高い一方、今入れるとQA範囲が倍増します。",
      },
      options: [
        {
          id: "ask_pm_to_replan",
          label: "別Missionとして再計画",
          expected_effect: "PMがEnterprise discoveryを分離し、現ベータ公開は維持します",
        },
        {
          id: "approve_once",
          label: "今回だけ範囲に入れる",
          expected_effect: "PMがscope changeを反映し、公開予測を2から4日遅らせます",
        },
        {
          id: "pause_goal",
          label: "ベータ公開を一時停止",
          expected_effect: "PMがGoalをpausedにして、要件再定義を優先します",
        },
      ],
      risk: "high",
      confidence: "conflict",
      evidence_refs: ["customer-enterprise-request-004", "goal-success-criteria-paid-beta", "qa-scope-impact-note"],
      due_at: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
      if_ignored:
        "PMは現Scopeを維持しますが、Enterprise候補への返答が遅れます。",
      status: "open",
      blocks: ["mission-paid-beta"],
      mission_id: "mission-paid-beta",
      created_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    },
    {
      id: "inbox-007",
      type: "fyi",
      title: "請求フローのdeadline riskは回復済み",
      why_human_needed:
        "判断は不要です。PMが進行上重要な変化として記録し、同じ不安材料を再度エスカレーションしないように共有しています。",
      pm_recommendation: {
        option_id: "approve_once",
        summary: "確認だけしてPMに継続させる",
        rationale:
          "Stripe sandbox smoke testが通過し、請求移行Missionは予定内に戻りました。",
      },
      options: [
        {
          id: "approve_once",
          label: "確認済みにする",
          expected_effect: "PMはこのFYIを閉じ、次回briefでは差分だけを報告します",
        },
      ],
      risk: "low",
      confidence: "derived",
      evidence_refs: ["stripe-sandbox-smoke-pass", "pm-risk-ledger-2026-04-26"],
      if_ignored:
        "進行は止まりません。PMはこの通知を次回briefへまとめます。",
      status: "done",
      blocks: [],
      mission_id: "mission-billing-stripe",
      created_at: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
      decided_at: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(),
    },
  ],

  goals: [
    {
      id: "goal-paid-beta-launch",
      title: "Launch the paid beta without lowering the quality bar",
      desired_outcome:
        "Acquire the first 10 paid beta users through a reviewed pricing, billing, and release flow.",
      status: "at_risk",
      owner: "founder",
      pm_agent_id: "pm",
      target_end_at: dayFromNow(7),
      success_criteria: [
        "Pricing direction is explicitly approved by the founder",
        "Billing smoke tests pass before any release action",
        "Customer-facing copy is reviewed before launch",
        "PM escalates only human-required decisions",
      ],
    },
  ],

  requirements: [
    {
      id: "req-paid-beta-outcome",
      goal_id: "goal-paid-beta-launch",
      title: "First 10 paid beta users can complete a safe purchase path",
      requirement_type: "outcome",
      abstraction_level: 3,
      status: "active",
      owner: "pm",
      acceptance_signal: "Paid beta flow is ready for founder launch approval",
      verification_method: "Mission completion report with reviewed billing and copy evidence",
    },
    {
      id: "req-pricing-package",
      goal_id: "goal-paid-beta-launch",
      parent_requirement_id: "req-paid-beta-outcome",
      title: "Pricing package is decided before dependent copy and Stripe work proceed",
      requirement_type: "functional",
      abstraction_level: 5,
      status: "blocked",
      owner: "founder",
      acceptance_signal: "Founder selects a pricing option or gives replacement constraints",
      verification_method: "Inbox decision record linked to the pricing mission",
    },
    {
      id: "req-billing-quality",
      goal_id: "goal-paid-beta-launch",
      parent_requirement_id: "req-paid-beta-outcome",
      title: "Billing path passes checkout and webhook quality gates",
      requirement_type: "quality",
      abstraction_level: 5,
      status: "verifying",
      owner: "clawops-qa",
      acceptance_signal: "QA accepts smoke test evidence for every active pricing tier",
      verification_method: "Review Contract with checkout, webhook, and refund criteria",
    },
    {
      id: "req-founder-brief-quality",
      goal_id: "goal-paid-beta-launch",
      parent_requirement_id: "req-paid-beta-outcome",
      title: "Founder receives decision packets, not raw activity",
      requirement_type: "quality",
      abstraction_level: 5,
      status: "active",
      owner: "pm",
      acceptance_signal: "Three consecutive briefings are actionable within 10 minutes",
      verification_method: "PM review of briefing template and founder feedback",
    },
    {
      id: "req-release-control",
      goal_id: "goal-paid-beta-launch",
      parent_requirement_id: "req-paid-beta-outcome",
      title: "Release action stays inside the autonomy envelope",
      requirement_type: "constraint",
      abstraction_level: 5,
      status: "active",
      owner: "pm",
      acceptance_signal: "Production or external-send steps stop at a human approval gate",
      verification_method: "Approval gate check before feature flag and email dispatch",
    },
  ],

  missions: [
    {
      id: "mission-paid-beta",
      title: "有料ベータを公開する",
      outcome: "7日以内に$49プランで最初の有料ユーザー10人を獲得する。",
      priority: "p0",
      state: "blocked",
      blocker: {
        type: "inbox",
        ref: "inbox-001",
        summary: "創業者の料金方針判断を待っています。",
      },
      owner: "pm",
      agents: ["clawops-dev", "clawops-writer", "clawops-qa"],
      next_checkpoint_at: new Date(
        Date.now() + 6 * 60 * 60 * 1000,
      ).toISOString(),
      plan: [
        {
          id: "step-pricing",
          title: "料金体系を承認する",
          owner: "founder",
          state: "waiting",
          due_at: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: "step-copy",
          title: "料金ページのコピーを確定する",
          owner: "clawops-writer",
          state: "waiting",
          depends_on: ["step-pricing"],
          due_at: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: "step-stripe",
          title: "Stripeプランを料金階層に接続する",
          owner: "clawops-dev",
          state: "waiting",
          depends_on: ["step-pricing"],
          due_at: new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: "step-qa",
          title: "全料金階層の決済スモークテスト",
          owner: "clawops-qa",
          state: "waiting",
          depends_on: ["step-stripe"],
        },
        {
          id: "step-launch",
          title: "ベータフラグを有効化し、ウェイトリストへメールする",
          owner: "clawops-ops",
          state: "pending",
          depends_on: ["step-qa", "step-copy"],
        },
      ],
    },
    {
      id: "mission-pm-briefing",
      title: "PMブリーフの品質を上げる",
      outcome: "創業者が3日連続で、ブリーフを読んでから10分以内に判断できる状態にする。",
      priority: "p1",
      state: "running",
      owner: "pm",
      agents: ["clawops-research", "clawops-writer"],
      next_checkpoint_at: new Date(
        Date.now() + 12 * 60 * 60 * 1000,
      ).toISOString(),
      plan: [
        {
          id: "brief-research",
          title: "直近7件のブリーフで使われなかった項目を監査する",
          owner: "clawops-research",
          state: "done",
        },
        {
          id: "brief-template",
          title: "新しいブリーフテンプレートを作成する",
          owner: "clawops-writer",
          state: "running",
          depends_on: ["brief-research"],
        },
        {
          id: "brief-test",
          title: "創業者向けに3セッション分A/Bテストする",
          owner: "pm",
          state: "pending",
          depends_on: ["brief-template"],
        },
      ],
    },
    {
      id: "mission-billing-stripe",
      title: "請求基盤をStripeへ移行する",
      outcome: "すべての決済フローをStripeに移し、本番から旧請求コードをなくす。",
      priority: "p1",
      state: "running",
      owner: "pm",
      agents: ["clawops-dev", "clawops-qa"],
      next_checkpoint_at: new Date(
        Date.now() + 36 * 60 * 60 * 1000,
      ).toISOString(),
      plan: [
        {
          id: "stripe-sandbox",
          title: "Stripe sandbox設定とkey rotation確認",
          owner: "pm",
          state: "running",
        },
        {
          id: "stripe-dev",
          title: "Stripe Checkoutとwebhookを実装する",
          owner: "clawops-dev",
          state: "pending",
          depends_on: ["stripe-sandbox"],
        },
        {
          id: "stripe-qa",
          title: "請求フローのE2Eスモークテスト",
          owner: "clawops-qa",
          state: "pending",
          depends_on: ["stripe-dev"],
        },
      ],
    },
  ],

  taskContracts: [
    {
      id: "tc-pricing-decision",
      goal_id: "goal-paid-beta-launch",
      mission_id: "mission-paid-beta",
      requirement_id: "req-pricing-package",
      title: "Select the paid beta pricing package",
      objective:
        "Resolve the pricing branch so copy, Stripe plans, QA, and launch sequencing can continue.",
      owner: "pm",
      status: "blocked",
      risk_tier: "red",
      scope: {
        included: ["pricing option comparison", "founder decision packet", "downstream impact summary"],
        excluded: ["automatic pricing change", "external customer announcement"],
      },
      constraints: [
        "Founder owns final pricing direction",
        "Recommendation must separate evidence from PM inference",
        "Dependent assignments stay blocked until a decision is recorded",
      ],
      allowed_tools: ["inbox_decision", "evidence_summary", "mission_replan"],
      forbidden_tools: ["external_send", "production_deploy", "payment_plan_change"],
      expected_artifacts: ["pricing_decision_packet", "downstream_replan_note"],
      acceptance_criteria: [
        "Recommended option includes tradeoffs",
        "Blocked downstream work is named",
        "Decision creates a clear unblock action",
      ],
      approval_gates: ["founder_pricing_direction"],
      stop_conditions: ["founder_rejects_all_options", "new_scope_requested"],
      evidence_refs: ["competitor-pricing-scan-2025-04-24", "qa-pricing-audit-001"],
    },
    {
      id: "tc-competitor-pricing-research",
      goal_id: "goal-paid-beta-launch",
      mission_id: "mission-paid-beta",
      requirement_id: "req-pricing-package",
      title: "Compare competitor pricing and CTA patterns",
      objective:
        "Summarize competitor pricing tiers, CTA placement, and trial friction for the founder decision packet.",
      owner: "pm",
      status: "satisfied",
      risk_tier: "yellow",
      scope: {
        included: ["public web research", "pricing and CTA comparison", "source URL summary"],
        excluded: ["account login", "paid reports", "external outreach"],
      },
      constraints: [
        "At least five competitors",
        "Source URLs required",
        "Unknowns must be marked explicitly",
      ],
      allowed_tools: ["web_search", "browser_read", "workspace_file_write"],
      forbidden_tools: ["email_send", "paid_api", "credential_request"],
      expected_artifacts: ["competitor_pricing_matrix.md", "source_list.json"],
      acceptance_criteria: [
        "Five competitors compared",
        "Pricing and CTA patterns are separated",
        "PM-ready summary is included",
      ],
      approval_gates: ["paid_data_access"],
      stop_conditions: ["no_sources_found", "requires_login", "budget_exceeded"],
      evidence_refs: ["competitor-pricing-scan-2025-04-24"],
    },
    {
      id: "tc-pricing-page-copy",
      goal_id: "goal-paid-beta-launch",
      mission_id: "mission-paid-beta",
      requirement_id: "req-pricing-package",
      title: "Update pricing page copy after the pricing decision",
      objective:
        "Produce founder-reviewable pricing copy for the selected beta plan structure.",
      owner: "pm",
      status: "blocked",
      risk_tier: "orange",
      scope: {
        included: ["hero pricing summary", "plan comparison copy", "FAQ caveats"],
        excluded: ["brand redesign", "final publish approval"],
      },
      constraints: [
        "Do not invent features outside the selected plan",
        "Copy must be ready for human brand review",
        "Submitted copy cannot be marked done until reviewed",
      ],
      allowed_tools: ["workspace_file_write", "pm_context_read"],
      forbidden_tools: ["external_send", "production_deploy"],
      expected_artifacts: ["pricing_copy_v3.md", "copy_change_summary.md"],
      acceptance_criteria: [
        "Selected price points match founder decision",
        "Primary CTA appears above fold",
        "Unknown billing caveats are called out",
      ],
      approval_gates: ["human_brand_review", "external_send"],
      stop_conditions: ["pricing_decision_missing", "scope_conflict"],
      evidence_refs: ["writer-pricing-copy-v2"],
    },
    {
      id: "tc-stripe-sandbox-check",
      goal_id: "goal-paid-beta-launch",
      mission_id: "mission-billing-stripe",
      requirement_id: "req-billing-quality",
      title: "Confirm Stripe sandbox and key rotation posture",
      objective:
        "Determine whether the beta can continue with the existing test-mode key setup or needs manual rotation.",
      owner: "pm",
      status: "assigned",
      risk_tier: "yellow",
      scope: {
        included: ["test-mode configuration check", "manual rotation decision packet", "handoff to Dev"],
        excluded: ["production key change", "credential request"],
      },
      constraints: [
        "Credential access is forbidden",
        "Production key rotation requires human approval",
        "Only summarize configuration state",
      ],
      allowed_tools: ["workspace_read", "advanced_run_summary", "inbox_decision"],
      forbidden_tools: ["credential_request", "production_secret_write"],
      expected_artifacts: ["stripe_sandbox_posture.md"],
      acceptance_criteria: [
        "States whether manual rotation is needed",
        "Names the next safe action",
        "Links to evidence summary instead of raw logs",
      ],
      approval_gates: ["production_secret_change"],
      stop_conditions: ["credential_required", "policy_warning"],
      evidence_refs: ["stripe-smoke-test-pass"],
    },
    {
      id: "tc-stripe-checkout-webhook",
      goal_id: "goal-paid-beta-launch",
      mission_id: "mission-billing-stripe",
      requirement_id: "req-billing-quality",
      title: "Implement Checkout and webhook path for selected pricing tiers",
      objective:
        "Connect the selected beta pricing package to Checkout and webhook handling without changing production plans.",
      owner: "pm",
      status: "assigned",
      risk_tier: "orange",
      scope: {
        included: ["Checkout session path", "webhook event mapping", "local smoke notes"],
        excluded: ["production deploy", "live customer charge"],
      },
      constraints: [
        "Use test mode only",
        "Do not deploy without approval",
        "Wait for pricing decision before final plan IDs",
      ],
      allowed_tools: ["workspace_file_write", "test_runner", "advanced_run_summary"],
      forbidden_tools: ["production_deploy", "live_payment_mutation"],
      expected_artifacts: ["checkout_patch", "webhook_mapping_summary.md"],
      acceptance_criteria: [
        "Checkout can be created for each selected tier",
        "Webhook maps payment success and failure",
        "Automated checks are attached before review",
      ],
      approval_gates: ["production_deploy"],
      stop_conditions: ["pricing_decision_missing", "test_failure_repeated"],
      evidence_refs: ["stripe-smoke-test-pass"],
    },
    {
      id: "tc-billing-smoke-test",
      goal_id: "goal-paid-beta-launch",
      mission_id: "mission-billing-stripe",
      requirement_id: "req-billing-quality",
      title: "Run billing smoke tests against the beta purchase path",
      objective:
        "Verify Checkout, webhook, receipt, and rollback notes before release approval is requested.",
      owner: "pm",
      status: "in_review",
      risk_tier: "red",
      scope: {
        included: ["Checkout smoke test", "webhook smoke test", "rollback note", "failure summary"],
        excluded: ["live charge", "production release"],
      },
      constraints: [
        "Tests must attach evidence",
        "Failures block launch readiness",
        "Final release approval remains human-owned",
      ],
      allowed_tools: ["test_runner", "browser_read", "workspace_file_write"],
      forbidden_tools: ["production_deploy", "external_send"],
      expected_artifacts: ["billing_smoke_report.md", "rollback_note.md"],
      acceptance_criteria: [
        "Checkout completes in test mode",
        "Webhook side effects are visible in app state",
        "Rollback instructions are usable by Ops",
      ],
      approval_gates: ["release_approval"],
      stop_conditions: ["smoke_test_failure", "external_side_effect_required"],
      evidence_refs: ["billing-smoke-report-v1"],
    },
    {
      id: "tc-founder-brief-template",
      goal_id: "goal-paid-beta-launch",
      mission_id: "mission-pm-briefing",
      requirement_id: "req-founder-brief-quality",
      title: "Revise the founder briefing template around decisions and exceptions",
      objective:
        "Make the daily brief show decisions, blockers, and PM recommendations rather than activity inventory.",
      owner: "pm",
      status: "assigned",
      risk_tier: "yellow",
      scope: {
        included: ["brief outline", "decision packet order", "blocked-work summary"],
        excluded: ["raw log timeline", "vanity productivity metrics"],
      },
      constraints: [
        "Do not expose raw logs in the primary brief",
        "Every human ask needs a PM recommendation",
        "Revision request must be satisfied before completion",
      ],
      allowed_tools: ["workspace_file_write", "pm_context_read"],
      forbidden_tools: ["raw_log_dump", "external_send"],
      expected_artifacts: ["founder_brief_template_v2.md"],
      acceptance_criteria: [
        "Top item is the most blocking decision",
        "Each section names PM next action",
        "Review queue is summarized separately from done work",
      ],
      approval_gates: ["human_template_acceptance"],
      stop_conditions: ["unclear_audience", "missing_decision_packet"],
      evidence_refs: ["brief-template-draft-v2"],
    },
    {
      id: "tc-outreach-copy-review",
      goal_id: "goal-paid-beta-launch",
      mission_id: "mission-pm-briefing",
      requirement_id: "req-founder-brief-quality",
      title: "Review outreach copy tone before beta partner contact",
      objective:
        "Get founder judgment on whether the first-contact email matches the product relationship and tone.",
      owner: "pm",
      status: "in_review",
      risk_tier: "yellow",
      scope: {
        included: ["outreach email copy", "PM recommendation", "tone rationale"],
        excluded: ["automatic email send", "CRM mutation"],
      },
      constraints: [
        "Relationship-sensitive outreach requires human review",
        "PM may recommend but cannot send",
        "Evidence summary must include copy draft and context",
      ],
      allowed_tools: ["inbox_review", "workspace_read"],
      forbidden_tools: ["email_send", "crm_write"],
      expected_artifacts: ["outreach_email_draft_v2.md"],
      acceptance_criteria: [
        "Founder can approve, edit, or reject the tone",
        "PM recommendation is explicit",
        "No send action occurs from this assignment",
      ],
      approval_gates: ["external_send"],
      stop_conditions: ["founder_tone_rejects", "new_audience_requested"],
      evidence_refs: ["writer-outreach-draft-v2"],
    },
    {
      id: "tc-release-notes-review",
      goal_id: "goal-paid-beta-launch",
      mission_id: "mission-pm-briefing",
      requirement_id: "req-release-control",
      title: "Review v2.1 release notes before the launch packet",
      objective:
        "Confirm release notes are accurate enough to include in the paid beta launch packet.",
      owner: "pm",
      status: "satisfied",
      risk_tier: "green",
      scope: {
        included: ["release note accuracy", "known limitation summary", "founder-ready delta"],
        excluded: ["public publish", "email send"],
      },
      constraints: [
        "Submitted notes are not complete until reviewed",
        "Known limitations must stay visible",
      ],
      allowed_tools: ["workspace_read", "pm_review"],
      forbidden_tools: ["external_send", "production_deploy"],
      expected_artifacts: ["release_notes_v2_1.md"],
      acceptance_criteria: [
        "Feature claims match merged work",
        "Limitations are not hidden",
        "Founder can include notes in launch packet",
      ],
      approval_gates: ["external_send"],
      stop_conditions: ["claim_conflict", "missing_evidence"],
      evidence_refs: ["writer-changelog-v2"],
    },
  ],

  assignments: [
    {
      id: "as-pricing-decision",
      task_contract_id: "tc-pricing-decision",
      assignee: FOUNDER,
      assigned_by: "pm",
      assignment_reason:
        "Pricing direction changes product strategy and blocks copy, billing, and QA.",
      status: "waiting_on_human",
      due_at: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      next_checkpoint_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      review_required: true,
      review_state: "human_review",
      progress_percent: 75,
      last_progress_at: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
      last_progress_summary:
        "PM prepared option B as recommendation and named blocked downstream work.",
      blocker: {
        type: "human_decision",
        summary: "Founder pricing direction is required before dependent work can continue.",
        owner: "founder",
        since: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        inbox_item_id: "inbox-001",
      },
      progress_updates: [
        {
          id: "pu-pricing-decision-1",
          summary: "Competitor and QA evidence were condensed into a decision packet.",
          status: "waiting_on_human",
          percent_estimate: 75,
          blocked: true,
          blocker_reason: "Founder must choose pricing direction.",
          evidence_refs: ["competitor-pricing-scan-2025-04-24", "qa-pricing-audit-001"],
          created_at: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
        },
      ],
      submitted_at: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
      revision_count: 0,
      evidence_summary: [
        {
          title: "Pricing decision packet",
          summary:
            "Option B keeps a low-friction entry plan while preserving a higher paid tier for expansion.",
          evidence_refs: ["competitor-pricing-scan-2025-04-24", "qa-pricing-audit-001"],
        },
      ],
      pm_next_action:
        "If the founder approves option B, unblock Writer and Dev and update checkpoints within 10 minutes.",
    },
    {
      id: "as-competitor-pricing-research",
      task_contract_id: "tc-competitor-pricing-research",
      assignee: RESEARCH_AGENT,
      assigned_by: "pm",
      assignment_reason:
        "Research agent has verified public-web capability and no restricted tools are needed.",
      status: "done",
      due_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      next_checkpoint_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      review_required: true,
      review_state: "accepted",
      progress_percent: 100,
      last_progress_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      last_progress_summary:
        "Five competitor pricing pages were compared and accepted by PM review.",
      progress_updates: [
        {
          id: "pu-competitor-research-1",
          summary: "Submitted competitor matrix with source URLs and CTA notes.",
          status: "submitted",
          percent_estimate: 100,
          blocked: false,
          evidence_refs: ["competitor-pricing-scan-2025-04-24"],
          created_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        },
      ],
      submitted_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      completed_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      review_result_id: "rr-competitor-pricing-research",
      revision_count: 0,
      evidence_summary: [
        {
          title: "Competitor matrix",
          summary:
            "Most comparable products offer a free or low-cost entry tier and keep the primary CTA above fold.",
          evidence_refs: ["competitor-pricing-scan-2025-04-24"],
        },
      ],
      pm_next_action: "Use accepted research as supporting evidence for the founder pricing decision.",
    },
    {
      id: "as-pricing-page-copy",
      task_contract_id: "tc-pricing-page-copy",
      assignee: WRITER_AGENT,
      assigned_by: "pm",
      assignment_reason:
        "Writer owns pricing copy, but must wait for founder-owned pricing direction.",
      status: "blocked",
      due_at: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
      next_checkpoint_at: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
      review_required: true,
      review_state: "not_submitted",
      progress_percent: 45,
      last_progress_at: new Date(Date.now() - 80 * 60 * 1000).toISOString(),
      last_progress_summary:
        "Base copy is drafted; price-specific plan language is intentionally paused.",
      blocker: {
        type: "dependency",
        summary: "Depends on the founder pricing decision assignment.",
        owner: "founder",
        since: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        inbox_item_id: "inbox-001",
      },
      progress_updates: [
        {
          id: "pu-pricing-copy-1",
          summary: "Drafted reusable structure and stopped at price-specific wording.",
          status: "blocked",
          percent_estimate: 45,
          blocked: true,
          blocker_reason: "Pricing decision missing.",
          evidence_refs: ["writer-pricing-copy-v2"],
          created_at: new Date(Date.now() - 80 * 60 * 1000).toISOString(),
        },
      ],
      revision_count: 0,
      evidence_summary: [
        {
          title: "Copy draft",
          summary:
            "Hero, plan table, and FAQ scaffolding are ready; final numbers and value framing are withheld.",
          evidence_refs: ["writer-pricing-copy-v2"],
        },
      ],
      pm_next_action:
        "Hold the assignment until pricing is approved, then request a submission for PM and human brand review.",
    },
    {
      id: "as-stripe-sandbox-check",
      task_contract_id: "tc-stripe-sandbox-check",
      assignee: ROOT_PM,
      assigned_by: "pm",
      assignment_reason:
        "The PM can inspect summaries and prepare a safe decision packet without credential access.",
      status: "in_progress",
      due_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      next_checkpoint_at: new Date(Date.now() + 45 * 60 * 1000).toISOString(),
      review_required: true,
      review_state: "not_submitted",
      progress_percent: 60,
      last_progress_at: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
      last_progress_summary:
        "Existing smoke test evidence is clean; key-rotation policy check remains.",
      progress_updates: [
        {
          id: "pu-stripe-sandbox-1",
          summary: "Confirmed smoke test pass and isolated the remaining policy question.",
          status: "in_progress",
          percent_estimate: 60,
          blocked: false,
          evidence_refs: ["stripe-smoke-test-pass"],
          created_at: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
        },
      ],
      revision_count: 0,
      evidence_summary: [
        {
          title: "Sandbox posture",
          summary:
            "Current evidence supports continuing test-mode work while PM checks if manual rotation is required.",
          evidence_refs: ["stripe-smoke-test-pass"],
        },
      ],
      pm_next_action:
        "Finish policy check; escalate only if a production credential action is required.",
    },
    {
      id: "as-stripe-checkout-webhook",
      task_contract_id: "tc-stripe-checkout-webhook",
      assignee: DEV_AGENT,
      assigned_by: "pm",
      assignment_reason:
        "Dev has the implementation capability, but final tier mapping waits on the pricing branch.",
      status: "assigned",
      due_at: new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString(),
      next_checkpoint_at: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      review_required: true,
      review_state: "not_submitted",
      progress_percent: 20,
      last_progress_at: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
      last_progress_summary:
        "Implementation surface is scoped; tier-specific work is queued behind pricing.",
      progress_updates: [
        {
          id: "pu-stripe-checkout-1",
          summary: "Accepted contract and identified test-only implementation path.",
          status: "accepted",
          percent_estimate: 20,
          blocked: false,
          evidence_refs: ["stripe-smoke-test-pass"],
          created_at: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
        },
      ],
      revision_count: 0,
      evidence_summary: [
        {
          title: "Implementation plan",
          summary:
            "Dev can prepare Checkout/webhook plumbing, but plan IDs require the selected pricing option.",
          evidence_refs: ["stripe-smoke-test-pass"],
        },
      ],
      pm_next_action:
        "Keep Dev queued on test-only setup, then dispatch final mapping after pricing approval.",
    },
    {
      id: "as-billing-smoke-test",
      task_contract_id: "tc-billing-smoke-test",
      assignee: QA_AGENT,
      assigned_by: "pm",
      assignment_reason:
        "QA owns billing quality gates and can review test-mode evidence before release approval.",
      status: "under_review",
      due_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      next_checkpoint_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      review_required: true,
      review_state: "peer_review",
      progress_percent: 100,
      last_progress_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      last_progress_summary:
        "QA submitted smoke report; peer review is checking webhook side-effect evidence.",
      progress_updates: [
        {
          id: "pu-billing-smoke-1",
          summary: "Submitted smoke report with checkout and webhook evidence summary.",
          status: "submitted",
          percent_estimate: 100,
          blocked: false,
          evidence_refs: ["billing-smoke-report-v1"],
          created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        },
      ],
      submitted_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      revision_count: 0,
      evidence_summary: [
        {
          title: "Billing smoke report",
          summary:
            "Checkout path passed; reviewer is validating whether webhook side effects are sufficiently proven.",
          evidence_refs: ["billing-smoke-report-v1"],
        },
      ],
      pm_next_action:
        "Complete peer review, then either accept for release readiness or request a targeted webhook revision.",
    },
    {
      id: "as-founder-brief-template",
      task_contract_id: "tc-founder-brief-template",
      assignee: WRITER_AGENT,
      assigned_by: "pm",
      assignment_reason:
        "Writer can restructure briefing content while PM preserves decision and escalation semantics.",
      status: "needs_revision",
      due_at: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
      next_checkpoint_at: new Date(Date.now() + 90 * 60 * 1000).toISOString(),
      review_required: true,
      review_state: "needs_revision",
      progress_percent: 85,
      last_progress_at: new Date(Date.now() - 65 * 60 * 1000).toISOString(),
      last_progress_summary:
        "PM review found the template still blends review backlog with completed work.",
      progress_updates: [
        {
          id: "pu-brief-template-1",
          summary: "Submitted v2 briefing template for PM review.",
          status: "submitted",
          percent_estimate: 100,
          blocked: false,
          evidence_refs: ["brief-template-draft-v2"],
          created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: "pu-brief-template-2",
          summary: "PM requested revision: separate review queue from completed work.",
          status: "needs_revision",
          percent_estimate: 85,
          blocked: false,
          evidence_refs: ["brief-template-draft-v2"],
          created_at: new Date(Date.now() - 65 * 60 * 1000).toISOString(),
        },
      ],
      submitted_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      review_result_id: "rr-founder-brief-template",
      revision_count: 1,
      evidence_summary: [
        {
          title: "Template draft",
          summary:
            "The draft improved decision ordering but still risks treating under-review work as completed.",
          evidence_refs: ["brief-template-draft-v2"],
        },
      ],
      pm_next_action:
        "Ask Writer for a narrow revision that separates accepted deliverables from review backlog.",
    },
    {
      id: "as-outreach-copy-review",
      task_contract_id: "tc-outreach-copy-review",
      assignee: FOUNDER,
      assigned_by: "pm",
      assignment_reason:
        "Partner outreach tone is relationship-sensitive and needs founder judgment before any send action.",
      status: "under_review",
      due_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      next_checkpoint_at: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
      review_required: true,
      review_state: "human_review",
      progress_percent: 100,
      last_progress_at: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
      last_progress_summary:
        "Writer submitted the outreach draft and PM recommends approving with a softer CTA.",
      progress_updates: [
        {
          id: "pu-outreach-copy-1",
          summary: "Submitted outreach copy for founder tone review.",
          status: "submitted",
          percent_estimate: 100,
          blocked: false,
          evidence_refs: ["writer-outreach-draft-v2"],
          created_at: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
        },
      ],
      submitted_at: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
      revision_count: 0,
      evidence_summary: [
        {
          title: "Outreach draft",
          summary:
            "Draft is ready for human tone judgment; PM recommendation is to approve option B wording.",
          evidence_refs: ["writer-outreach-draft-v2"],
        },
      ],
      pm_next_action:
        "Wait for founder review, then either request copy revision or prepare a separate send approval.",
    },
    {
      id: "as-release-notes-review",
      task_contract_id: "tc-release-notes-review",
      assignee: ROOT_PM,
      assigned_by: "pm",
      assignment_reason:
        "PM can review release notes against merged work before asking for publish approval.",
      status: "done",
      due_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      next_checkpoint_at: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
      review_required: true,
      review_state: "accepted",
      progress_percent: 100,
      last_progress_at: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
      last_progress_summary:
        "Release notes were reviewed and accepted for inclusion in the launch packet.",
      progress_updates: [
        {
          id: "pu-release-notes-1",
          summary: "Accepted release notes after checking claims against merged work.",
          status: "done",
          percent_estimate: 100,
          blocked: false,
          evidence_refs: ["writer-changelog-v2"],
          created_at: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
        },
      ],
      submitted_at: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
      completed_at: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
      review_result_id: "rr-release-notes-review",
      revision_count: 0,
      evidence_summary: [
        {
          title: "Release note review",
          summary:
            "Accepted after PM confirmed feature claims and limitations were accurate enough for the packet.",
          evidence_refs: ["writer-changelog-v2"],
        },
      ],
      pm_next_action:
        "Keep release notes available for the final launch packet; do not publish until release approval.",
    },
  ],

  reviewContracts: [
    {
      id: "rc-pricing-decision",
      task_contract_id: "tc-pricing-decision",
      review_type: "human_review",
      reviewer: FOUNDER,
      criteria: [
        {
          id: "pricing_direction_selected",
          description: "Founder selects or replaces the recommended pricing direction",
          required: true,
        },
        {
          id: "downstream_impact_clear",
          description: "Decision packet names which assignments unblock or replan",
          required: true,
        },
      ],
      evidence_required: ["pricing_decision_packet", "competitor_summary"],
      max_revision_count: 1,
      escalate_if_failed_after: 1,
    },
    {
      id: "rc-competitor-pricing-research",
      task_contract_id: "tc-competitor-pricing-research",
      review_type: "pm_review",
      reviewer: ROOT_PM,
      criteria: [
        {
          id: "five_competitors",
          description: "At least five relevant competitors are compared",
          required: true,
        },
        {
          id: "sources_present",
          description: "Source URLs are present for pricing and CTA claims",
          required: true,
        },
      ],
      evidence_required: ["competitor_pricing_matrix", "source_list"],
      max_revision_count: 2,
      escalate_if_failed_after: 2,
    },
    {
      id: "rc-pricing-page-copy",
      task_contract_id: "tc-pricing-page-copy",
      review_type: "human_review",
      reviewer: FOUNDER,
      criteria: [
        {
          id: "matches_pricing_decision",
          description: "Copy uses the approved pricing structure",
          required: true,
        },
        {
          id: "brand_tone_ok",
          description: "Founder accepts the customer-facing tone",
          required: true,
        },
      ],
      evidence_required: ["pricing_copy", "change_summary"],
      max_revision_count: 2,
      escalate_if_failed_after: 2,
    },
    {
      id: "rc-stripe-sandbox-check",
      task_contract_id: "tc-stripe-sandbox-check",
      review_type: "pm_review",
      reviewer: ROOT_PM,
      criteria: [
        {
          id: "credential_boundary_respected",
          description: "No credential request or production secret mutation occurred",
          required: true,
        },
        {
          id: "next_action_clear",
          description: "PM names whether human approval is needed",
          required: true,
        },
      ],
      evidence_required: ["stripe_sandbox_posture"],
      max_revision_count: 1,
      escalate_if_failed_after: 1,
    },
    {
      id: "rc-stripe-checkout-webhook",
      task_contract_id: "tc-stripe-checkout-webhook",
      review_type: "automated",
      reviewer: QA_AGENT,
      criteria: [
        {
          id: "checkout_test_mode",
          description: "Checkout path works in test mode",
          required: true,
        },
        {
          id: "webhook_mapping",
          description: "Webhook mapping covers success and failure states",
          required: true,
        },
      ],
      evidence_required: ["test_output", "webhook_mapping_summary"],
      max_revision_count: 2,
      escalate_if_failed_after: 2,
    },
    {
      id: "rc-billing-smoke-test",
      task_contract_id: "tc-billing-smoke-test",
      review_type: "peer_review",
      reviewer: QA_AGENT,
      criteria: [
        {
          id: "checkout_passed",
          description: "Checkout smoke test is documented as passing",
          required: true,
        },
        {
          id: "webhook_evidence_sufficient",
          description: "Webhook side effects have enough evidence for release readiness",
          required: true,
        },
        {
          id: "rollback_usable",
          description: "Rollback note is usable by Ops",
          required: true,
        },
      ],
      evidence_required: ["billing_smoke_report", "rollback_note"],
      max_revision_count: 2,
      escalate_if_failed_after: 2,
    },
    {
      id: "rc-founder-brief-template",
      task_contract_id: "tc-founder-brief-template",
      review_type: "pm_review",
      reviewer: ROOT_PM,
      criteria: [
        {
          id: "exceptions_first",
          description: "Brief prioritizes decisions, blockers, and review backlog",
          required: true,
        },
        {
          id: "no_raw_activity",
          description: "Brief does not expose raw activity or logs",
          required: true,
        },
      ],
      evidence_required: ["founder_brief_template"],
      max_revision_count: 2,
      escalate_if_failed_after: 2,
    },
    {
      id: "rc-outreach-copy-review",
      task_contract_id: "tc-outreach-copy-review",
      review_type: "human_review",
      reviewer: FOUNDER,
      criteria: [
        {
          id: "tone_accepted",
          description: "Founder accepts the partner-facing tone",
          required: true,
        },
        {
          id: "send_still_gated",
          description: "Review result does not automatically send the email",
          required: true,
        },
      ],
      evidence_required: ["outreach_email_draft", "pm_recommendation"],
      max_revision_count: 2,
      escalate_if_failed_after: 2,
    },
    {
      id: "rc-release-notes-review",
      task_contract_id: "tc-release-notes-review",
      review_type: "pm_review",
      reviewer: ROOT_PM,
      criteria: [
        {
          id: "claims_match_work",
          description: "Feature claims match merged work",
          required: true,
        },
        {
          id: "limitations_visible",
          description: "Known limitations remain visible",
          required: true,
        },
      ],
      evidence_required: ["release_notes", "merged_work_summary"],
      max_revision_count: 2,
      escalate_if_failed_after: 2,
    },
  ],

  reviewResults: [
    {
      id: "rr-competitor-pricing-research",
      review_contract_id: "rc-competitor-pricing-research",
      assignment_id: "as-competitor-pricing-research",
      result: "accepted",
      summary:
        "Research is sufficient for PM recommendation: five competitors, source URLs, and clear unknowns.",
      passed_criteria: ["five_competitors", "sources_present"],
      failed_criteria: [],
      confidence: "derived",
      evidence_refs: ["competitor-pricing-scan-2025-04-24"],
      reviewed_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "rr-founder-brief-template",
      review_contract_id: "rc-founder-brief-template",
      assignment_id: "as-founder-brief-template",
      result: "needs_revision",
      summary:
        "The template improves decision ordering, but it still makes under-review work look completed.",
      passed_criteria: ["no_raw_activity"],
      failed_criteria: ["exceptions_first"],
      revision_request:
        "Separate Review Queue from Recently Completed, and state that submitted work is not done until reviewed.",
      confidence: "derived",
      evidence_refs: ["brief-template-draft-v2"],
      reviewed_at: new Date(Date.now() - 65 * 60 * 1000).toISOString(),
    },
    {
      id: "rr-release-notes-review",
      review_contract_id: "rc-release-notes-review",
      assignment_id: "as-release-notes-review",
      result: "accepted",
      summary:
        "Release notes are accurate enough for the launch packet and do not imply public publish approval.",
      passed_criteria: ["claims_match_work", "limitations_visible"],
      failed_criteria: [],
      confidence: "exact",
      evidence_refs: ["writer-changelog-v2"],
      reviewed_at: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
    },
  ],

  agents: [
    {
      id: "clawops-research",
      name: "Research",
      role: "市場調査、競合分析、根拠収集",
      availability: "running",
      current_task: "競合料金ページを調査し、ベンチマーク根拠を収集中",
      load: "medium",
    },
    {
      id: "clawops-writer",
      name: "Writer",
      role: "コピー作成、チェンジログ、アウトリーチ文面、アプリ内文言",
      availability: "blocked",
      current_task: "料金ページコピー確定のため料金判断を待機中",
      load: "low",
    },
    {
      id: "clawops-dev",
      name: "Dev",
      role: "フルスタック実装、Stripe連携、機能開発",
      availability: "running",
      current_task: "現在の料金階層設定で決済スモークテストを実行中",
      load: "high",
    },
    {
      id: "clawops-qa",
      name: "QA",
      role: "テストカバレッジ、スモークテスト、リリースノート検証",
      availability: "waiting",
      current_task: "フル回帰テスト前に料金方針を待機中",
      load: "low",
    },
    {
      id: OPS_AGENT.id,
      name: OPS_AGENT.name,
      role: "デプロイ、feature flag、ウェイトリスト管理、インフラ",
      availability: "available",
      load: "idle",
    },
  ],

  runningWithoutYou: [
    {
      id: "rwoy-001",
      agent_id: "clawops-dev",
      summary: "現在のStripe sandboxで決済スモークテストを実行中",
      state: "running",
      related_mission: "mission-billing-stripe",
    },
    {
      id: "rwoy-002",
      agent_id: "clawops-qa",
      summary: "ベータ全体の回帰テスト前に料金方針を待機中",
      state: "waiting",
      related_mission: "mission-paid-beta",
    },
    {
      id: "rwoy-003",
      agent_id: "clawops-writer",
      summary: "マージ済みPRからv2.1チェンジログを作成中",
      state: "running",
      related_mission: "mission-pm-briefing",
    },
    {
      id: "rwoy-004",
      agent_id: "clawops-research",
      summary: "競合料金ページからベンチマーク根拠を収集中",
      state: "running",
      related_mission: "mission-paid-beta",
    },
  ],

  org: {
    generated_at: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
    health_state: "strained",
    summary:
      "OMは、料金判断後にQAとリリース準備が同時に流れ込むため、root PMだけでレビューと再計画を持つ状態を縮小すべきだと判断しています。",
    why_change_now: [
      "レビュー待ちがQAに集中し、料金ページとStripe移行の両方で同じ判断基準を使う必要があります。",
      "創業者への割り込みは24時間で3件あり、そのうち1件はPMが判断パケットを先に作れた内容です。",
      "QA agentは低リスク領域で一貫した証跡を残しており、限定Sub-PMの試行に足ります。",
    ],
    health_signals: [
      {
        id: "assignment-flow",
        label: "Assignment flow",
        status: "watch",
        value: "14 active / 5 waiting",
        summary:
          "料金判断に依存する5件が待機中。承認後はWriter、Dev、QAへ同時に流れます。",
        om_recommendation:
          "QA領域だけ先にSub-PM境界を作り、承認後のレビュー流入をroot PMから分離します。",
        evidence_refs: ["mission-paid-beta", "step-pricing", "step-qa"],
      },
      {
        id: "review-bottleneck",
        label: "Review bottlenecks",
        status: "strained",
        value: "6 queued / 2 aging",
        summary:
          "リリースノート、料金コピー、Stripe smoke testが同じレビュー窓に集まっています。",
        om_recommendation:
          "maker/checker分離を保ったまま、QA Sub-PMに一次レビューと差し戻しを任せます。",
        evidence_refs: ["qa-pricing-audit-001", "writer-outreach-draft-v2"],
      },
      {
        id: "human-interruptions",
        label: "Human interruption load",
        status: "watch",
        value: "3 / 24h",
        summary:
          "創業者の判断が料金、温度感、ベータ枠確認に分散。調整ではなく意思決定だけに絞る余地があります。",
        om_recommendation:
          "PMが判断パケットを束ね、権限拡大だけをInbox承認に上げます。",
        evidence_refs: ["inbox-001", "inbox-002", "inbox-003"],
      },
      {
        id: "agent-load",
        label: "Agent load distribution",
        status: "strained",
        value: "Dev high / Ops idle",
        summary:
          "Devは実装とスモークテストで高負荷。Opsは承認前の準備に限定され、待機しています。",
        om_recommendation:
          "Opsへrollback checklist作成を移し、Devのレビュー前準備を減らします。",
        evidence_refs: ["rwoy-001", "mission-billing-stripe"],
      },
      {
        id: "ownership-clarity",
        label: "Ownership clarity",
        status: "watch",
        value: "2 ambiguous",
        summary:
          "Stripe sandbox確認とQA基準の最終責任がroot PMに残り、実行者から見た境界が曖昧です。",
        om_recommendation:
          "QA境界を明文化し、production deployとscope changeは人間承認のまま固定します。",
        evidence_refs: ["inbox-004", "mission-billing-stripe"],
      },
    ],
    agent_load_distribution: [
      {
        participant_id: "clawops-dev",
        display_name: "Dev",
        role: "実装とStripe連携",
        active_assignments: 3,
        review_queue: 2,
        max_parallel_assignments: 3,
        status: "overloaded",
        ownership_note:
          "実装責任は明確ですが、QA準備まで抱えているため再配分が必要です。",
      },
      {
        participant_id: "clawops-qa",
        display_name: "QA",
        role: "品質基準とリリース確認",
        active_assignments: 1,
        review_queue: 4,
        max_parallel_assignments: 3,
        status: "busy",
        ownership_note:
          "一次レビューの実績は安定。権限境界を切ればSub-PM試行が可能です。",
      },
      {
        participant_id: "clawops-writer",
        display_name: "Writer",
        role: "コピーと文面",
        active_assignments: 1,
        review_queue: 1,
        max_parallel_assignments: 2,
        status: "waiting",
        ownership_note:
          "料金方針待ち。判断後の作業は明確で、権限拡大は不要です。",
      },
      {
        participant_id: "clawops-research",
        display_name: "Research",
        role: "根拠収集",
        active_assignments: 2,
        review_queue: 0,
        max_parallel_assignments: 3,
        status: "busy",
        ownership_note:
          "根拠品質は高いが、計画責任より調査委譲の継続が妥当です。",
      },
      {
        participant_id: "clawops-ops",
        display_name: "Ops",
        role: "デプロイ準備とfeature flag",
        active_assignments: 0,
        review_queue: 0,
        max_parallel_assignments: 2,
        status: "available",
        ownership_note:
          "承認前にrollback checklistを作れる余力があります。",
      },
    ],
    promotion_candidates: [
      {
        participant_id: "clawops-qa",
        display_name: "QA",
        current_role: "Reviewer",
        suggested_next_role: "Mission Lead trial",
        scope: "料金ページとStripe移行のQA subtree",
        readiness: "ready",
        first_pass_review_rate: 0.86,
        deadline_hit_rate: 0.91,
        evidence_quality: 0.88,
        human_override_rate: 0.06,
        pm_recommendation:
          "production authorityなしで、一次レビュー、差し戻し、bug report作成を委譲します。",
        evidence_refs: ["qa-pricing-audit-001", "stripe-smoke-pass-2025-04-26"],
      },
      {
        participant_id: "clawops-research",
        display_name: "Research",
        current_role: "Reliable Executor",
        suggested_next_role: "Reviewer trial",
        scope: "価格・競合根拠のレビュー",
        readiness: "trial",
        first_pass_review_rate: 0.78,
        deadline_hit_rate: 0.84,
        evidence_quality: 0.93,
        human_override_rate: 0.11,
        pm_recommendation:
          "判断権限ではなく、PM判断パケットの根拠監査を1件だけ試します。",
        evidence_refs: ["competitor-pricing-scan-2025-04-24"],
      },
      {
        participant_id: "clawops-ops",
        display_name: "Ops",
        current_role: "Executor",
        suggested_next_role: "Reliable Executor trial",
        scope: "rollback checklistとfeature flag準備",
        readiness: "observe",
        first_pass_review_rate: 0.72,
        deadline_hit_rate: 0.8,
        evidence_quality: 0.74,
        human_override_rate: 0.18,
        pm_recommendation:
          "権限拡大はまだ行わず、低リスク準備タスクで証跡品質を観察します。",
        evidence_refs: ["ops-flag-dry-run-001"],
      },
    ],
    sub_pm_proposals: [
      {
        id: "subpm-qa-paid-beta",
        title: "QA Sub-PM for paid beta readiness",
        candidate_participant_id: "clawops-qa",
        candidate_name: "QA",
        why_now: [
          "料金判断後、QAレビューが少なくとも4件に増えます。",
          "root PMがStripe移行とベータ公開の両方を見ており、一次レビューが詰まる見込みです。",
          "QAは直近のpricing auditで差し戻し理由と証跡を十分に残しています。",
        ],
        scope:
          "Goal: 有料ベータ公開 / Missions: 料金ページQA、Stripe smoke test、リリースノート検証",
        responsibility_boundary: [
          "品質基準とReview Contractの範囲内で一次判定する",
          "不合格時は具体的な差し戻し条件を作る",
          "Goal scope、料金方針、本番公開可否は変更しない",
        ],
        allowed_actions: [
          "create_task_contract",
          "assign_qa_agent",
          "request_revision",
          "create_bug_report",
          "escalate_to_root_pm",
        ],
        approval_required_actions: [
          "production_deploy",
          "quality_exception",
          "goal_scope_change",
          "budget_increase",
          "external_send",
        ],
        budget_limit: {
          max_cost_usd: 12,
          max_parallel_assignments: 3,
          expires_after: "paid beta launch or 7 days",
        },
        approval_state: "requires_human_approval",
        risk: "medium",
        evidence_refs: [
          "qa-pricing-audit-001",
          "mission-paid-beta",
          "stripe-smoke-pass-2025-04-26",
        ],
      },
      {
        id: "subpm-research-pricing",
        title: "Research review lead for pricing evidence",
        candidate_participant_id: "clawops-research",
        candidate_name: "Research",
        why_now: [
          "価格判断の根拠がコピー、Stripeプラン、アウトリーチに再利用されます。",
          "人間に上げる前に根拠の衝突を検出する役割が必要です。",
        ],
        scope:
          "Requirement subtree: pricing rationale and competitor evidence only",
        responsibility_boundary: [
          "価格根拠の不足と矛盾を指摘する",
          "PM判断パケットの証跡品質を採点する",
          "価格方針そのものは決めない",
        ],
        allowed_actions: [
          "review_evidence_packet",
          "request_source_refresh",
          "flag_conflicting_claim",
          "escalate_to_root_pm",
        ],
        approval_required_actions: [
          "pricing_policy_decision",
          "external_send",
          "scope_change",
        ],
        budget_limit: {
          max_cost_usd: 5,
          max_parallel_assignments: 1,
          expires_after: "pricing decision close",
        },
        approval_state: "within_envelope",
        risk: "low",
        evidence_refs: ["competitor-pricing-scan-2025-04-24"],
      },
    ],
    recent_decisions: [
      {
        id: "omd-004",
        decided_at: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
        decision_type: "rebalance_load",
        title: "Move rollback checklist prep from Dev to Ops",
        outcome:
          "Dev remains owner for implementation. Ops prepares rollback checklist without deploy authority.",
        authority_change: "none",
        evidence_refs: ["rwoy-001", "mission-billing-stripe"],
      },
      {
        id: "omd-003",
        decided_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        decision_type: "create_reviewer_pool",
        title: "Use maker/checker split for paid beta release notes",
        outcome:
          "Writer keeps maker role. QA reviews release notes before human final review.",
        authority_change: "none",
        evidence_refs: ["writer-changelog-v2", "qa-pricing-audit-001"],
      },
      {
        id: "omd-002",
        decided_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        decision_type: "update_responsibility_boundary",
        title: "Keep production deploy outside all agent boundaries",
        outcome:
          "Deploy, external send, budget increase, and permission changes remain human approval gates.",
        authority_change: "reduced",
        evidence_refs: ["governance-policy-v1", "approval-gate-production"],
      },
      {
        id: "omd-001",
        decided_at: new Date(Date.now() - 9 * 60 * 60 * 1000).toISOString(),
        decision_type: "create_sub_pm",
        title: "Draft QA Sub-PM proposal",
        outcome:
          "Proposal prepared for human approval; no privileged authority granted.",
        authority_change: "proposed",
        evidence_refs: ["qa-pricing-audit-001", "mission-paid-beta"],
      },
    ],
  },

  chatTranscript: [
    {
      id: "msg-001",
      role: "founder",
      text: "今料金を承認したら、今日中に公開できる？",
      created_at: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    },
    {
      id: "msg-002",
      role: "pm",
      text: "かなり詰まっていますが可能です。1時間以内にPM推奨の3段階料金を承認すれば、Writerは14:00までにコピーを確定し、Devは16:00までにStripe接続できます。その後QAに90分必要なので、公開は17:30前後です。今日は全体公開ではなく、ウェイトリスト限定のソフトローンチを推奨します。Stripe webhookの再試行が必要な場合の余白を残せます。",
      created_at: new Date(Date.now() - 24 * 60 * 1000).toISOString(),
      context_used: [
        "料金判断Inbox（inbox-001）が計画3ステップをブロック中",
        "既存sandbox設定でStripeスモークテスト通過",
        "Writer草案は80%完了。未確定は料金セクションのみ",
        "QA見積もり：クリーンビルドから回帰テスト90分",
      ],
      draft_actions: [
        {
          id: "da-001",
          label: "公開チェックリストを再計画する",
          kind: "replan",
        },
        {
          id: "da-002",
          label: "Writerに料金コピー更新を依頼する",
          kind: "delegate",
        },
        {
          id: "da-003",
          label: "15:30の人間レビューを作成する",
          kind: "create_inbox",
        },
      ],
    },
    {
      id: "msg-003",
      role: "founder",
      text: "$99固定にした場合のリスクは？",
      created_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    },
    {
      id: "msg-004",
      role: "pm",
      text: "実装は単純になり、Devは約2時間短縮できます。ただしResearch Agentは、上位競合3社すべてに無料枠または$50未満の入口があると報告しています。$99固定は初見流入の転換率を大きく落とす可能性があります。10ユーザー獲得目標に対して中リスクです。判断前に競合根拠を全文で出せます。",
      created_at: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
      context_used: [
        "clawops-researchによる競合調査（進行中）",
        "料金オプション分析（approve_once / deny / ask_pm_to_replan）",
        "ミッション目標：7日以内に有料ユーザー10人",
      ],
      draft_actions: [
        {
          id: "da-004",
          label: "競合料金の根拠を表示する",
          kind: "show_evidence",
        },
        {
          id: "da-005",
          label: "$99固定前提で再計画する",
          kind: "replan",
        },
      ],
    },
  ],
};

export const pmState: PMState = localizeMockData(rawPmState);

// ─── Canned reply helper ──────────────────────────────────────────────────────

export function mockChatReply(promptText: string): ChatMessage {
  const id = `msg-${Date.now()}`;
  const now = new Date().toISOString();

  if (/(pricing|price|料金|価格|プラン)/i.test(promptText)) {
    return {
      id,
      role: "pm",
      text: "競合調査と10ユーザー獲得目標から見ると、3段階料金（$0/$49/$149）を推奨します。$0プランはトライアル登録を増やし、デザインパートナーの導入摩擦を下げます。この判断を期限付きでInboxに積みますか？",
      created_at: now,
      context_used: [
        "競合料金調査（clawops-research）",
        "inbox-001: 料金ページは3段階SaaS料金で進めるか決める",
        "ミッション: 有料ベータを公開する（p0, ブロック中）",
      ],
      draft_actions: [
        { id: `da-${Date.now()}-1`, label: "3段階料金を承認する", kind: "create_inbox" },
        { id: `da-${Date.now()}-2`, label: "根拠を表示する", kind: "show_evidence" },
      ],
    };
  }

  if (/(launch|release|ローンチ|リリース|公開)/i.test(promptText)) {
    return {
      id,
      role: "pm",
      text: "公開は料金方針の1判断で止まっています。承認後、WriterとDevは約6時間で解除できます。手順は事前に組んであります。今日の時刻に合わせてチェックリストを再計画しますか？",
      created_at: now,
      context_used: [
        "ミッション: 有料ベータを公開する（p0, inbox-001でブロック中）",
        "作業見積もり: Writer 3h, Dev 4h, QA 1.5h",
        "Opsは待機中。ベータフラグ有効化の準備済み",
      ],
      draft_actions: [
        { id: `da-${Date.now()}-1`, label: "公開チェックリストを再計画する", kind: "replan" },
        { id: `da-${Date.now()}-2`, label: "今すぐ料金方針を承認する", kind: "create_inbox" },
      ],
    };
  }

  if (/(stripe|ストライプ|決済)/i.test(promptText)) {
    return {
      id,
      role: "pm",
      text: "Stripe sandbox設定は進行中です。test-mode keyの手動ローテーションが必要か確認しています。現設定でDevのスモークテストは通過済みです。推奨案が固まり次第、2時間以内を目安に判断カードを出します。",
      created_at: now,
      context_used: [
        "inbox-004: Stripe本番キーの所有者確認を渡す",
        "Dev決済スモークテスト: 通過",
        "ミッション: 請求基盤をStripeへ移行する（p1, 実行中）",
      ],
      draft_actions: [
        { id: `da-${Date.now()}-1`, label: "Stripe根拠を表示する", kind: "show_evidence" },
      ],
    };
  }

  // generic fallback
  return {
    id,
    role: "pm",
    text: "了解しました。次の確認までに整理して、推奨案としてブリーフに反映します。",
    created_at: now,
    context_used: ["現在のブリーフ文脈", "進行中ミッションのスナップショット"],
    draft_actions: [
      { id: `da-${Date.now()}-1`, label: "フォローアップ項目を作成する", kind: "create_inbox" },
    ],
  };
}
