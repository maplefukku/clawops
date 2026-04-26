import type { RiskTier } from "@/types/enums";
import { localizeMockData } from "@/lib/mock-japanese";

export type AutonomyLevel = 0 | 1 | 2 | 3 | 4;

export type AutonomyScope = "organization" | "goal" | "mission" | "agent" | "pm";

export type PMInitiative = {
  id: string;
  label: string;
  summary: string;
  minLevel: AutonomyLevel;
  risk: RiskTier;
};

export type ApprovalRequiredAction = {
  id: string;
  label: string;
  reason: string;
  risk: RiskTier;
};

export type StandingOrder = {
  id: string;
  title: string;
  instruction: string;
  scope: AutonomyScope;
  active: boolean;
};

export type InterruptRule = {
  id: string;
  trigger: string;
  handling: string;
  severity: "silent" | "brief" | "interrupt";
};

export type AutonomyBudget = {
  maxAiCostUsd: number;
  spentAiCostUsd: number;
  maxParallelAssignments: number;
  activeAssignments: number;
  maxReplansWithoutHuman: number;
  replansUsed: number;
};

export type HumanHold = {
  id: string;
  scope: AutonomyScope;
  targetId: string;
  targetLabel: string;
  reason: string;
  createdAt: string;
  status: "active" | "released";
};

export type KillSwitch = {
  id: string;
  label: string;
  summary: string;
  active: boolean;
  scope: AutonomyScope;
};

export type AutonomyLedgerEntry = {
  id: string;
  occurredAt: string;
  goalId: string;
  missionId?: string;
  whatPmDid: string;
  whyAllowed: string;
  risk: RiskTier;
  reversibility: string;
  evidenceRefs: string[];
  policyDecision: string;
};

export type AutonomyGoal = {
  id: string;
  title: string;
  status: "active" | "paused" | "at_risk";
  pmAgentName: string;
};

export type AutonomyControlState = {
  goal: AutonomyGoal;
  autonomyLevel: AutonomyLevel;
  initiatives: PMInitiative[];
  approvalRequiredActions: ApprovalRequiredAction[];
  standingOrders: StandingOrder[];
  interruptRules: InterruptRule[];
  budget: AutonomyBudget;
  holds: HumanHold[];
  killSwitches: KillSwitch[];
  ledger: AutonomyLedgerEntry[];
  planApprovalRequired: boolean;
  nextDeliverableHumanReviewRequired: boolean;
};

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export function createMockAutonomyState(): AutonomyControlState {
  return localizeMockData({
    goal: {
      id: "goal-paid-beta",
      title: "Paid beta launch",
      status: "active",
      pmAgentName: "Root PM",
    },
    autonomyLevel: 2,
    initiatives: [
      {
        id: "requirement_refinement",
        label: "Refine vague requirements",
        summary: "Split broad intent into task-ready requirements and assumptions.",
        minLevel: 1,
        risk: "green",
      },
      {
        id: "task_contract_creation",
        label: "Create Task Contracts",
        summary: "Turn ready requirements into owned work with acceptance criteria.",
        minLevel: 1,
        risk: "green",
      },
      {
        id: "low_risk_assignment",
        label: "Dispatch low-risk AI work",
        summary: "Assign reversible research, QA, docs, and sandbox tasks.",
        minLevel: 2,
        risk: "yellow",
      },
      {
        id: "local_replan",
        label: "Replan locally",
        summary: "Adjust sequence and owners when no scope, budget, or policy boundary changes.",
        minLevel: 2,
        risk: "yellow",
      },
      {
        id: "background_research",
        label: "Start background research",
        summary: "Prepare evidence packets before humans ask for them.",
        minLevel: 3,
        risk: "yellow",
      },
      {
        id: "sub_pm_proposal",
        label: "Propose narrow Sub-PMs",
        summary: "Draft responsibility boundaries for repeated work or overloaded missions.",
        minLevel: 4,
        risk: "orange",
      },
    ],
    approvalRequiredActions: [
      {
        id: "production_deploy",
        label: "Production deploy",
        reason: "External side effect with rollback risk.",
        risk: "red",
      },
      {
        id: "external_send",
        label: "External send",
        reason: "Email and partner communication stay human-approved.",
        risk: "red",
      },
      {
        id: "budget_overrun",
        label: "Budget overrun",
        reason: "PM cannot spend beyond the envelope.",
        risk: "orange",
      },
      {
        id: "major_scope_change",
        label: "Major scope change",
        reason: "Goal intent remains human-owned.",
        risk: "red",
      },
      {
        id: "privileged_agent",
        label: "New privileged agent",
        reason: "Permission expansion requires explicit approval.",
        risk: "red",
      },
    ],
    standingOrders: [
      {
        id: "prefer_reversible",
        title: "Prefer reversible work first",
        instruction: "Start reversible research, QA, and draft work before asking for a decision.",
        scope: "organization",
        active: true,
      },
      {
        id: "batch_low_priority",
        title: "Batch low-priority FYI",
        instruction: "Put green and yellow FYI into the daily brief unless a deadline is affected.",
        scope: "organization",
        active: true,
      },
      {
        id: "qa_before_deploy",
        title: "QA before deploy approval",
        instruction: "Prepare readiness checks and rollback notes before asking for production approval.",
        scope: "goal",
        active: true,
      },
      {
        id: "no_privileged_agents",
        title: "No privileged agents without approval",
        instruction: "PM may draft a responsibility boundary, but cannot grant credentials or deploy authority.",
        scope: "organization",
        active: true,
      },
    ],
    interruptRules: [
      {
        id: "red_black",
        trigger: "Red or black risk",
        handling: "Interrupt immediately with recommendation and bounded options.",
        severity: "interrupt",
      },
      {
        id: "human_required",
        trigger: "Human-owned decision blocks work",
        handling: "Create an Inbox item and stop that boundary.",
        severity: "interrupt",
      },
      {
        id: "yellow",
        trigger: "Yellow risk, reversible",
        handling: "Continue with audit and summarize in next brief.",
        severity: "brief",
      },
      {
        id: "green",
        trigger: "Green risk",
        handling: "Do not interrupt; include in the autonomy ledger.",
        severity: "silent",
      },
    ],
    budget: {
      maxAiCostUsd: 50,
      spentAiCostUsd: 18.4,
      maxParallelAssignments: 6,
      activeAssignments: 4,
      maxReplansWithoutHuman: 2,
      replansUsed: 1,
    },
    holds: [
      {
        id: "hold-external-send-pricing",
        scope: "mission",
        targetId: "mission-paid-beta",
        targetLabel: "Paid beta launch mission",
        reason: "External waitlist email is held until pricing direction is approved.",
        createdAt: hoursAgo(3),
        status: "active",
      },
    ],
    killSwitches: [
      {
        id: "pm_pause",
        label: "Pause PM",
        summary: "Stop new PM-initiated work across the organization.",
        active: false,
        scope: "pm",
      },
      {
        id: "agent_dispatch",
        label: "Stop agent dispatch",
        summary: "Prevent new AI assignments while current evidence remains visible.",
        active: false,
        scope: "organization",
      },
      {
        id: "external_side_effects",
        label: "Block external side effects",
        summary: "Hold deploys, emails, data deletion, billing, and permission changes.",
        active: true,
        scope: "organization",
      },
      {
        id: "sub_pm_creation",
        label: "Block Sub-PM creation",
        summary: "Prevent organizational growth until a human reviews boundaries.",
        active: false,
        scope: "organization",
      },
    ],
    ledger: [
      {
        id: "ledger-qa-readiness",
        occurredAt: hoursAgo(0.7),
        goalId: "goal-paid-beta",
        missionId: "mission-paid-beta",
        whatPmDid: "Started a QA readiness checklist for the pricing and checkout path.",
        whyAllowed: "Level 2 permits reversible quality checks inside the approved goal envelope.",
        risk: "yellow",
        reversibility: "Checklist can be discarded; no production or external side effect.",
        evidenceRefs: ["qa-pricing-audit-001", "mission-paid-beta:step-qa"],
        policyDecision: "allowed_with_audit",
      },
      {
        id: "ledger-research-pricing",
        occurredAt: hoursAgo(1.4),
        goalId: "goal-paid-beta",
        missionId: "mission-paid-beta",
        whatPmDid: "Asked Research to refresh the competitor pricing packet before the founder decision.",
        whyAllowed: "Research assignment is reversible, low cost, and supports a human-owned pricing choice.",
        risk: "green",
        reversibility: "Research packet can be ignored; no customer-facing effect.",
        evidenceRefs: ["competitor-pricing-scan-2025-04-24"],
        policyDecision: "allowed_with_audit",
      },
      {
        id: "ledger-writer-review",
        occurredAt: hoursAgo(4.2),
        goalId: "goal-paid-beta",
        missionId: "mission-pm-briefing",
        whatPmDid: "Created a peer review task for the outreach email tone before founder review.",
        whyAllowed: "Peer review is within standing order to reduce low-quality human interruptions.",
        risk: "yellow",
        reversibility: "Review notes can be dropped; founder still owns final wording.",
        evidenceRefs: ["writer-outreach-draft-v2"],
        policyDecision: "allowed_with_audit",
      },
    ],
    planApprovalRequired: false,
    nextDeliverableHumanReviewRequired: false,
  });
}
