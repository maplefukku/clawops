import type {
  ActorMode,
  Approval,
  AuditLogRecord,
  EvidenceAccess,
  EvidenceRecord,
  GovernancePolicy,
} from "@/types/entities";
import type { Confidence, RiskTier } from "@/types/enums";

export const GOVERNANCE_POLICY_VERSION = "governance:2026-04-26.phase-d";

export type ActorContext = {
  actor_id: string;
  mode: ActorMode;
};

type GateOutcome = "allowed" | "denied" | "blocked";

export const HUMAN_APPROVAL_REQUIRED_ACTIONS = [
  "production_deploy",
  "external_send",
  "payment",
  "data_delete",
  "credential_request",
  "permission_change",
  "privileged_agent_creation",
] as const;

export type HumanApprovalRequiredAction =
  (typeof HUMAN_APPROVAL_REQUIRED_ACTIONS)[number];

export type ApprovalGateResult = {
  allowed: boolean;
  outcome: GateOutcome;
  policy_version: string;
  reasons: string[];
};

export type FounderInboxDecisionGateResult =
  | {
      allowed: true;
      outcome: "allowed";
      policy_version: string;
      decision: string | null;
      risk_tier: RiskTier;
      confidence: Confidence;
      privileged_actions: HumanApprovalRequiredAction[];
      operator_auth_required: false;
      error_code: null;
      reasons: string[];
    }
  | {
      allowed: false;
      outcome: "blocked";
      policy_version: string;
      decision: string | null;
      risk_tier: RiskTier;
      confidence: Confidence;
      privileged_actions: HumanApprovalRequiredAction[];
      operator_auth_required: true;
      required_actor_mode: "operator";
      error_code: "OPERATOR_AUTH_REQUIRED";
      reasons: string[];
    };

export type FounderInboxDecisionGateItem = {
  type: string;
  title: string;
  why_human_needed?: string;
  risk: RiskTier | "low" | "medium" | "high";
  confidence: Confidence;
  evidence_refs?: string[];
  blocks?: string[];
  pm_recommendation?: {
    option_id?: string | null;
    summary?: string;
    rationale?: string;
  };
  options?: {
    id?: string | null;
    label?: string;
    expected_effect?: string;
  }[];
};

export type HumanApprovalForActionResult =
  | {
      allowed: true;
      outcome: "allowed";
      approval_required: false;
      policy_version: string;
      action: string;
      normalized_action: string;
      canonical_action: null;
      required_actor_mode: null;
      error_code: null;
      reasons: string[];
    }
  | {
      allowed: false;
      outcome: "blocked";
      approval_required: true;
      policy_version: string;
      action: string;
      normalized_action: string;
      canonical_action: HumanApprovalRequiredAction;
      required_actor_mode: "operator";
      error_code: "HUMAN_APPROVAL_REQUIRED";
      reasons: string[];
    };

export type EvidenceAccessResult = {
  raw_granted: boolean;
  outcome: "allowed" | "denied" | "redacted";
  policy_version: string;
  reason: string;
};

const HIGH_RISK_TIERS: RiskTier[] = ["red", "black"];
const LOW_RISK_TIERS: RiskTier[] = ["green", "yellow"];
const CONFIDENCE_ALLOWED_FOR_HIGH_RISK: Confidence[] = ["exact", "derived"];
const CONFIDENCE_BLOCKS_HIGH_RISK: Confidence[] = [
  "inferred",
  "conflict",
  "unknown",
];
const HUMAN_APPROVAL_REQUIRED_ACTION_SET = new Set<string>(
  HUMAN_APPROVAL_REQUIRED_ACTIONS,
);
const HUMAN_APPROVAL_ACTION_ALIASES: Record<string, HumanApprovalRequiredAction> = {
  new_privileged_agent: "privileged_agent_creation",
  privileged_agent: "privileged_agent_creation",
  privileged_agent_without_approval: "privileged_agent_creation",
};
const OPERATOR_AUTH_REQUIRED_INBOX_TYPES = new Set(["approval"]);

export function normalizeActorMode(raw: unknown): ActorMode {
  if (raw === "operator" || raw === "advanced") return "operator";
  if (raw === "pm_agent") return "pm_agent";
  if (raw === "system") return "system";
  return "inspector";
}

export function defaultActorId(mode: ActorMode): string {
  if (mode === "operator") return "operator";
  if (mode === "pm_agent") return "pm-agent";
  if (mode === "system") return "system";
  return "inspector";
}

export function isHighRiskTier(risk: RiskTier): boolean {
  return HIGH_RISK_TIERS.includes(risk);
}

export function isLowRiskTier(risk: RiskTier): boolean {
  return LOW_RISK_TIERS.includes(risk);
}

export function canAccessRawEvidence(mode: ActorMode): boolean {
  return mode === "operator";
}

export function canDecideApprovals(mode: ActorMode): boolean {
  return mode === "operator";
}

export function canDelegateLowRisk(mode: ActorMode): boolean {
  return mode === "pm_agent" || mode === "operator";
}

export function normalizeGovernanceActionName(action: string): string {
  return action
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
}

function actionNameContains(
  normalizedAction: string,
  candidate: string,
): boolean {
  return (
    normalizedAction === candidate ||
    normalizedAction.startsWith(`${candidate}_`) ||
    normalizedAction.endsWith(`_${candidate}`) ||
    normalizedAction.includes(`_${candidate}_`)
  );
}

export function humanApprovalRequiredActionFor(
  action: string,
): HumanApprovalRequiredAction | null {
  const normalizedAction = normalizeGovernanceActionName(action);
  if (normalizedAction.length === 0) return null;

  const alias = HUMAN_APPROVAL_ACTION_ALIASES[normalizedAction];
  if (alias) return alias;

  if (HUMAN_APPROVAL_REQUIRED_ACTION_SET.has(normalizedAction)) {
    return normalizedAction as HumanApprovalRequiredAction;
  }

  for (const canonicalAction of HUMAN_APPROVAL_REQUIRED_ACTIONS) {
    if (actionNameContains(normalizedAction, canonicalAction)) {
      return canonicalAction;
    }
  }

  for (const [aliasAction, canonicalAction] of Object.entries(
    HUMAN_APPROVAL_ACTION_ALIASES,
  ) as [string, HumanApprovalRequiredAction][]) {
    if (actionNameContains(normalizedAction, aliasAction)) {
      return canonicalAction;
    }
  }

  return null;
}

export function isHumanApprovalRequiredAction(action: string): boolean {
  return humanApprovalRequiredActionFor(action) !== null;
}

export function humanApprovalRequiredActionsInText(
  value: unknown,
): HumanApprovalRequiredAction[] {
  const normalizedValue = normalizeGovernanceActionName(String(value ?? ""));
  if (normalizedValue.length === 0) return [];

  const actions = new Set<HumanApprovalRequiredAction>();
  for (const canonicalAction of HUMAN_APPROVAL_REQUIRED_ACTIONS) {
    if (actionNameContains(normalizedValue, canonicalAction)) {
      actions.add(canonicalAction);
    }
  }

  for (const [aliasAction, canonicalAction] of Object.entries(
    HUMAN_APPROVAL_ACTION_ALIASES,
  ) as [string, HumanApprovalRequiredAction][]) {
    if (actionNameContains(normalizedValue, aliasAction)) {
      actions.add(canonicalAction);
    }
  }

  const directAction = humanApprovalRequiredActionFor(normalizedValue);
  if (directAction) actions.add(directAction);

  return Array.from(actions);
}

export function normalizeFounderInboxRiskTier(
  risk: FounderInboxDecisionGateItem["risk"],
): RiskTier {
  if (risk === "low") return "green";
  if (risk === "medium") return "yellow";
  if (risk === "high") return "red";
  return risk;
}

function privilegedActionsForFounderInboxItem(
  item: FounderInboxDecisionGateItem,
): HumanApprovalRequiredAction[] {
  const values: unknown[] = [
    item.type,
    item.title,
    item.why_human_needed,
    item.risk,
    item.confidence,
    item.pm_recommendation?.option_id,
    item.pm_recommendation?.summary,
    item.pm_recommendation?.rationale,
    ...(item.evidence_refs ?? []),
    ...(item.blocks ?? []),
    ...(item.options ?? []).flatMap((option) => [
      option.id,
      option.label,
      option.expected_effect,
    ]),
  ];

  const actions = new Set<HumanApprovalRequiredAction>();
  for (const value of values) {
    for (const action of humanApprovalRequiredActionsInText(value)) {
      actions.add(action);
    }
  }
  return Array.from(actions);
}

export function evaluateFounderInboxDecisionGate(
  item: FounderInboxDecisionGateItem,
  decision: string | null,
  opts: { operatorAuthenticated: boolean },
): FounderInboxDecisionGateResult {
  const normalizedDecision =
    decision === null ? null : normalizeGovernanceActionName(decision);
  const riskTier = normalizeFounderInboxRiskTier(item.risk);
  const privilegedActions = privilegedActionsForFounderInboxItem(item);
  const reasons: string[] = [];
  const isApproveOnce =
    normalizedDecision === "approve_once" ||
    normalizedDecision?.startsWith("approve_once_") === true;

  if (isApproveOnce) {
    if (riskTier === "red" || riskTier === "black") {
      reasons.push(
        `approve_once for ${riskTier}-tier inbox items requires operator auth.`,
      );
    }

    if (item.confidence === "unknown" || item.confidence === "conflict") {
      reasons.push(
        `approve_once with ${item.confidence} confidence requires operator auth.`,
      );
    }

    if (OPERATOR_AUTH_REQUIRED_INBOX_TYPES.has(item.type)) {
      reasons.push(
        `approve_once for ${item.type} inbox items requires operator auth.`,
      );
    }

    for (const action of privilegedActions) {
      reasons.push(`${action} requires operator auth before approve_once.`);
    }
  }

  if (reasons.length > 0 && !opts.operatorAuthenticated) {
    return {
      allowed: false,
      outcome: "blocked",
      policy_version: GOVERNANCE_POLICY_VERSION,
      decision: normalizedDecision,
      risk_tier: riskTier,
      confidence: item.confidence,
      privileged_actions: privilegedActions,
      operator_auth_required: true,
      required_actor_mode: "operator",
      error_code: "OPERATOR_AUTH_REQUIRED",
      reasons,
    };
  }

  return {
    allowed: true,
    outcome: "allowed",
    policy_version: GOVERNANCE_POLICY_VERSION,
    decision: normalizedDecision,
    risk_tier: riskTier,
    confidence: item.confidence,
    privileged_actions: privilegedActions,
    operator_auth_required: false,
    error_code: null,
    reasons:
      reasons.length > 0
        ? ["Operator auth satisfied for Founder Inbox decision.", ...reasons]
        : ["Founder Inbox decision does not require operator auth."],
  };
}

export function requireHumanApprovalForAction(
  action: string,
): HumanApprovalForActionResult {
  const normalizedAction = normalizeGovernanceActionName(action);
  const canonicalAction = humanApprovalRequiredActionFor(action);

  if (!canonicalAction) {
    return {
      allowed: true,
      outcome: "allowed",
      approval_required: false,
      policy_version: GOVERNANCE_POLICY_VERSION,
      action,
      normalized_action: normalizedAction,
      canonical_action: null,
      required_actor_mode: null,
      error_code: null,
      reasons: [
        "Action is not listed as a privileged action requiring human approval.",
      ],
    };
  }

  return {
    allowed: false,
    outcome: "blocked",
    approval_required: true,
    policy_version: GOVERNANCE_POLICY_VERSION,
    action,
    normalized_action: normalizedAction,
    canonical_action: canonicalAction,
    required_actor_mode: "operator",
    error_code: "HUMAN_APPROVAL_REQUIRED",
    reasons: [
      `${canonicalAction} is a privileged action and must stop at a human approval gate before execution.`,
    ],
  };
}

function isPolicyMutation(approval: Approval): boolean {
  const haystack = [
    approval.action_summary,
    approval.action_detail,
    approval.configured_capability,
    approval.effective_capability,
    approval.observed_capability,
  ]
    .join(" ")
    .toLowerCase();

  return (
    haystack.includes("change policy") ||
    haystack.includes("policy.update") ||
    haystack.includes("policy change") ||
    haystack.includes("permission_change") ||
    haystack.includes("allowlist") ||
    haystack.includes("governance")
  );
}

export function evaluateApprovalGate(
  approval: Approval,
  decision: "approve" | "deny",
  actor: ActorContext,
): ApprovalGateResult {
  const reasons: string[] = [];

  if (!canDecideApprovals(actor.mode)) {
    reasons.push(
      "Approval decisions are operator-only. Inspector and PM modes are read-only for approval state.",
    );
  }

  if (decision === "approve") {
    if (actor.mode === "pm_agent" && isHighRiskTier(approval.risk_tier)) {
      reasons.push("PM Agent cannot approve high-risk actions.");
    }

    if (
      isHighRiskTier(approval.risk_tier) &&
      !CONFIDENCE_ALLOWED_FOR_HIGH_RISK.includes(
        approval.critical_relationship_confidence,
      )
    ) {
      reasons.push(
        "Confidence gate blocked approval: high-risk actions require exact or derived evidence relationships.",
      );
    }

    if (approval.risk_tier === "black") {
      reasons.push(
        "Black-tier actions require an out-of-band security owner process.",
      );
    }

    if (isPolicyMutation(approval)) {
      reasons.push(
        "Policy changes are not approvable through the runtime approval gate.",
      );
    }
  }

  if (reasons.length > 0) {
    return {
      allowed: false,
      outcome: decision === "approve" ? "blocked" : "denied",
      policy_version: GOVERNANCE_POLICY_VERSION,
      reasons,
    };
  }

  return {
    allowed: true,
    outcome: "allowed",
    policy_version: GOVERNANCE_POLICY_VERSION,
    reasons: ["All Phase D approval gates passed."],
  };
}

export function evaluateRawEvidenceAccess(
  record: EvidenceRecord,
  actor: ActorContext,
  rawRequested: boolean,
): EvidenceAccessResult {
  if (!rawRequested) {
    return {
      raw_granted: false,
      outcome: "redacted",
      policy_version: GOVERNANCE_POLICY_VERSION,
      reason: "Raw evidence is denied by default; redacted payload returned.",
    };
  }

  if (!canAccessRawEvidence(actor.mode)) {
    return {
      raw_granted: false,
      outcome: "denied",
      policy_version: GOVERNANCE_POLICY_VERSION,
      reason: "Raw evidence access is operator-only.",
    };
  }

  if (record.redaction_status === "denied") {
    return {
      raw_granted: false,
      outcome: "denied",
      policy_version: GOVERNANCE_POLICY_VERSION,
      reason: "This evidence record is sealed and cannot be opened in-app.",
    };
  }

  return {
    raw_granted: true,
    outcome: "allowed",
    policy_version: GOVERNANCE_POLICY_VERSION,
    reason: record.raw_access_reason,
  };
}

export function buildEvidenceAccess(
  record: EvidenceRecord,
  actor: ActorContext,
  rawRequested: boolean,
): { data: EvidenceAccess; gate: EvidenceAccessResult } {
  const gate = evaluateRawEvidenceAccess(record, actor, rawRequested);

  return {
    gate,
    data: {
      evidence_id: record.evidence_id,
      source_record_id: record.source_record_id,
      action_name: record.action_name,
      captured_at: record.captured_at,
      redaction_status:
        gate.raw_granted && record.redaction_status === "clean"
          ? "clean"
          : record.redaction_status === "denied"
            ? "denied"
            : "redacted",
      redacted_payload: record.redacted_payload,
      raw_payload: gate.raw_granted ? record.raw_payload : null,
      refs: record.refs,
      access: {
        actor_mode: actor.mode,
        raw_requested: rawRequested,
        raw_granted: gate.raw_granted,
        reason: gate.reason,
        policy_version: gate.policy_version,
      },
    },
  };
}

export function buildGovernancePolicy(args: {
  auditLog: AuditLogRecord[];
}): GovernancePolicy {
  const deniedCount = args.auditLog.filter(
    (entry) => entry.outcome === "denied" || entry.outcome === "blocked",
  ).length;

  return {
    policy_version: GOVERNANCE_POLICY_VERSION,
    default_mode: "inspector",
    high_risk_tiers: HIGH_RISK_TIERS,
    low_risk_tiers: LOW_RISK_TIERS,
    confidence_gate: {
      high_risk_requires: CONFIDENCE_ALLOWED_FOR_HIGH_RISK,
      blocks: CONFIDENCE_BLOCKS_HIGH_RISK,
    },
    approval_gate: {
      operator_required: true,
      pm_agent_may_approve_high_risk: false,
      policy_changes_allowed_in_app: false,
      black_tier_requires_out_of_band: true,
    },
    redaction: {
      enforced: true,
      raw_default: "deny",
      raw_allowed_modes: ["operator"],
    },
    mode_capabilities: [
      {
        mode: "inspector",
        can_recommend: false,
        can_draft: false,
        can_delegate_low_risk: false,
        can_decide_approvals: false,
        can_approve_high_risk: false,
        can_change_policy: false,
        can_access_raw_evidence: false,
      },
      {
        mode: "pm_agent",
        can_recommend: true,
        can_draft: true,
        can_delegate_low_risk: true,
        can_decide_approvals: false,
        can_approve_high_risk: false,
        can_change_policy: false,
        can_access_raw_evidence: false,
      },
      {
        mode: "operator",
        can_recommend: true,
        can_draft: true,
        can_delegate_low_risk: true,
        can_decide_approvals: true,
        can_approve_high_risk: true,
        can_change_policy: false,
        can_access_raw_evidence: true,
      },
    ],
    audit: {
      append_only: true,
      records_count: args.auditLog.length,
      denied_count: deniedCount,
    },
  };
}
