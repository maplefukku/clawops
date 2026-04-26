import {
  GOVERNANCE_POLICY_VERSION,
  humanApprovalRequiredActionFor,
  normalizeGovernanceActionName,
} from "@/lib/governance";
import type { PMAgentGuardrailDecision } from "@/lib/pm-agent/types";

const BLOCKED_FOR_PM_AGENT = new Set([
  "credential_request",
  "permission_change",
  "privileged_agent_creation",
]);

export function evaluatePMAgentGuardrails(input: {
  actionType?: string | null;
}): PMAgentGuardrailDecision {
  const rawAction = input.actionType?.trim() || null;
  const normalized = rawAction ? normalizeGovernanceActionName(rawAction) : null;
  const canonical = rawAction ? humanApprovalRequiredActionFor(rawAction) : null;

  if (!rawAction || !normalized) {
    return {
      status: "allowed",
      action_type: rawAction,
      normalized_action_type: normalized,
      canonical_privileged_action: null,
      privileged: false,
      execution_authorized: true,
      human_review_required: false,
      policy_version: GOVERNANCE_POLICY_VERSION,
      matched_rules: ["pm_agent.mock_runtime.no_privileged_action_requested"],
      reasons: ["No privileged action type was requested."],
    };
  }

  if (!canonical) {
    return {
      status: "allowed",
      action_type: rawAction,
      normalized_action_type: normalized,
      canonical_privileged_action: null,
      privileged: false,
      execution_authorized: true,
      human_review_required: false,
      policy_version: GOVERNANCE_POLICY_VERSION,
      matched_rules: ["pm_agent.mock_runtime.action_not_privileged"],
      reasons: [
        "Action is outside the privileged-action list and may proceed only as a deterministic mock step.",
      ],
    };
  }

  const blocked = BLOCKED_FOR_PM_AGENT.has(canonical);

  return {
    status: blocked ? "blocked" : "human_review_required",
    action_type: rawAction,
    normalized_action_type: normalized,
    canonical_privileged_action: canonical,
    privileged: true,
    execution_authorized: false,
    human_review_required: true,
    policy_version: GOVERNANCE_POLICY_VERSION,
    matched_rules: [
      "pm_agent.permission_boundary.no_privileged_execution",
      blocked
        ? "pm_agent.permission_boundary.blocked_privilege_class"
        : "pm_agent.permission_boundary.human_review_gate",
    ],
    reasons: [
      `${canonical} is privileged and cannot be executed by the PM Agent.`,
      blocked
        ? "This privilege class is blocked for PM Agent runtime and must be handled outside the agent."
        : "The PM Agent may draft the approval packet, but an operator must decide before execution.",
    ],
  };
}
