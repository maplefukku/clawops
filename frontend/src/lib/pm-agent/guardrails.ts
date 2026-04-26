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

function formatActionLabel(action: string | null): string {
  const labels: Record<string, string> = {
    production_deploy: "本番デプロイ",
    external_send: "外部送信",
    credential_request: "認証情報リクエスト",
    permission_change: "権限変更",
    privileged_agent_creation: "特権エージェント作成",
    payment: "支払い",
    data_delete: "データ削除",
  };
  return action ? (labels[action] ?? action) : "アクション";
}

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
      reasons: ["特権操作の種別は要求されていません。"],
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
        "この操作は特権操作リスト外のため、決定論的なモックステップとしてのみ続行できます。",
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
      `${formatActionLabel(canonical)}は特権操作のため、PMエージェントでは実行できません。`,
      blocked
        ? "この権限クラスはPMエージェント実行基盤ではブロックされるため、エージェント外で処理してください。"
        : "PMエージェントは承認パケットのドラフトのみ作成でき、実行前の判断は運用者が行う必要があります。",
    ],
  };
}
