import {
  getOpenClawGatewayUrl,
  getOpenClawStateDir,
  openClawLiveStore,
  shouldUseOpenClawLive,
} from "@/lib/openclaw-live-store";
import { evaluatePMAgentGuardrails } from "@/lib/pm-agent/guardrails";
import { listPMAgentTools } from "@/lib/pm-agent/tool-registry";
import type {
  PMAgentGoalContext,
  PMAgentGuardrailDecision,
  PMAgentRunResult,
  PMAgentToolMetadata,
} from "@/lib/pm-agent/types";
import type { Agent, Health, Run } from "@/types/entities";

export type PMAgentRuntimeMode = "openclaw" | "local_mock" | "fallback";

type OpenClawRuntimeAgent = Pick<
  Agent,
  | "agent_id"
  | "display_name"
  | "status"
  | "is_configured"
  | "is_on_disk"
  | "is_stale"
  | "last_activity_at"
  | "sandbox"
  | "effective_tools"
  | "observed_tools"
  | "sessions_count"
  | "runs_count"
>;

type OpenClawRuntimeRun = Pick<
  Run,
  | "run_id"
  | "task_id"
  | "agent_id"
  | "agent_display_name"
  | "status"
  | "started_at"
  | "ended_at"
  | "summary"
>;

export type OpenClawRuntimeState = {
  enabled: boolean;
  available: boolean;
  reason: string | null;
  warnings: string[];
  state_dir: string | null;
  gateway: {
    url: string | null;
    reachable: boolean;
    bind: string | null;
    exposure: Health["gateway"]["exposure"] | "unknown";
    auth_mode: Health["gateway"]["auth_mode"] | "unknown";
  };
  agents_indexed: number;
  pm_agent: OpenClawRuntimeAgent | null;
  tool_execution_status: {
    source: "openclaw_live_store" | "unavailable";
    recent_runs_count: number;
    active_runs_count: number;
    status_counts: Record<string, number>;
    newest_run_at: string | null;
    active_runs: OpenClawRuntimeRun[];
    recent_runs: OpenClawRuntimeRun[];
  };
};

export type PMAgentOpenClawToolBoundary = {
  action_type: string | null;
  normalized_action_type: string | null;
  guardrails: PMAgentGuardrailDecision;
  registry: {
    matched: boolean;
    status:
      | "not_requested"
      | "not_registered"
      | "metadata_only"
      | "requires_human_approval";
    tool: PMAgentToolMetadata | null;
    reasons: string[];
  };
  dispatch_candidate_allowed: boolean;
  tool_execution_allowed: false;
};

export type OpenClawDispatchCandidate = {
  candidate_id: string;
  kind: "clawops.pm_agent.dispatch_candidate";
  status: "candidate" | "blocked";
  dispatch_attempted: false;
  tool_execution_performed: false;
  external_side_effect: false;
  action_type: string | null;
  target_agent: OpenClawRuntimeAgent | null;
  gateway: OpenClawRuntimeState["gateway"];
  tool_registry: PMAgentOpenClawToolBoundary["registry"];
  guardrail_status: PMAgentGuardrailDecision["status"];
  blocked_reasons: string[];
  payload: {
    schema_version: "2026-04-26";
    run_id: string;
    goal_context: OpenClawGoalRuntimeContext;
    requested_action: {
      action_type: string | null;
      normalized_action_type: string | null;
    };
    dispatch_boundary: {
      candidate_only: true;
      no_llm_call: true;
      no_tool_execution: true;
      no_gateway_post: true;
    };
  } | null;
};

export type OpenClawGoalRuntimeContext = {
  source: "openclaw_live_store";
  goal_id: string;
  goal_title: string | null;
  goal_status: string | null;
  pm_agent_id: string | null;
  linked_record_counts: {
    missions: number;
    requirements: number;
    task_contracts: number;
    assignments: number;
    decisions: number;
    deliverables: number;
    evidence_refs: number;
  };
  gateway_reachable: boolean;
  target_agent_id: string | null;
  active_openclaw_runs: OpenClawRuntimeRun[];
};

function safeMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function redactUrl(value: string): string {
  try {
    const url = new URL(value);
    url.username = "";
    url.password = "";
    return url.toString().replace(/\/+$/, "");
  } catch {
    return value;
  }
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
    pm_next_action: "PMの次アクション",
  };
  return action ? (labels[action] ?? action) : "未指定";
}

function summarizeAgent(agent: Agent): OpenClawRuntimeAgent {
  return {
    agent_id: agent.agent_id,
    display_name: agent.display_name,
    status: agent.status,
    is_configured: agent.is_configured,
    is_on_disk: agent.is_on_disk,
    is_stale: agent.is_stale,
    last_activity_at: agent.last_activity_at,
    sandbox: agent.sandbox,
    effective_tools: agent.effective_tools,
    observed_tools: agent.observed_tools,
    sessions_count: agent.sessions_count,
    runs_count: agent.runs_count,
  };
}

function summarizeRun(run: Run): OpenClawRuntimeRun {
  return {
    run_id: run.run_id,
    task_id: run.task_id,
    agent_id: run.agent_id,
    agent_display_name: run.agent_display_name,
    status: run.status,
    started_at: run.started_at,
    ended_at: run.ended_at,
    summary: run.summary,
  };
}

function scorePmAgent(agent: Agent): number {
  const text = `${agent.agent_id} ${agent.display_name} ${agent.role}`.toLowerCase();
  let score = 0;
  if (text.includes("pm")) score += 8;
  if (text.includes("product")) score += 6;
  if (text.includes("orchestr")) score += 4;
  if (agent.status === "active") score += 3;
  if (agent.status === "idle") score += 1;
  if (agent.is_configured) score += 2;
  if (agent.is_on_disk) score += 1;
  if (agent.is_stale) score -= 2;
  return score;
}

function selectPmAgent(agents: Agent[]): Agent | null {
  if (agents.length === 0) return null;
  return [...agents].sort((a, b) => {
    const scoreDelta = scorePmAgent(b) - scorePmAgent(a);
    if (scoreDelta !== 0) return scoreDelta;
    const aActivity = a.last_activity_at ? Date.parse(a.last_activity_at) : 0;
    const bActivity = b.last_activity_at ? Date.parse(b.last_activity_at) : 0;
    if (aActivity !== bActivity) return bActivity - aActivity;
    return a.agent_id.localeCompare(b.agent_id);
  })[0] ?? null;
}

function summarizeToolExecution(runs: Run[]): OpenClawRuntimeState["tool_execution_status"] {
  const recentRuns = runs.slice(0, 8).map(summarizeRun);
  const activeRuns = runs
    .filter((run) => run.status === "queued" || run.status === "running")
    .slice(0, 5)
    .map(summarizeRun);
  const statusCounts: Record<string, number> = {};

  for (const run of runs) {
    statusCounts[run.status] = (statusCounts[run.status] ?? 0) + 1;
  }

  return {
    source: "openclaw_live_store",
    recent_runs_count: runs.length,
    active_runs_count: activeRuns.length,
    status_counts: statusCounts,
    newest_run_at: runs[0]?.started_at ?? null,
    active_runs: activeRuns,
    recent_runs: recentRuns,
  };
}

function unavailableState(input: {
  enabled: boolean;
  reason: string;
  warning?: string;
}): OpenClawRuntimeState {
  const warning = input.warning ?? input.reason;
  return {
    enabled: input.enabled,
    available: false,
    reason: input.reason,
    warnings: [warning],
    state_dir: input.enabled ? getOpenClawStateDir() : null,
    gateway: {
      url: input.enabled ? redactUrl(getOpenClawGatewayUrl()) : null,
      reachable: false,
      bind: null,
      exposure: "unknown",
      auth_mode: "unknown",
    },
    agents_indexed: 0,
    pm_agent: null,
    tool_execution_status: {
      source: "unavailable",
      recent_runs_count: 0,
      active_runs_count: 0,
      status_counts: {},
      newest_run_at: null,
      active_runs: [],
      recent_runs: [],
    },
  };
}

export function readOpenClawRuntimeState(): OpenClawRuntimeState {
  if (!shouldUseOpenClawLive()) {
    return unavailableState({
      enabled: false,
      reason: "この実行環境ではOpenClawライブモードが有効ではありません。",
    });
  }

  try {
    const health = openClawLiveStore.health();
    const agents = openClawLiveStore.listAgents();
    const runs = openClawLiveStore.listRuns();
    const pmAgent = selectPmAgent(agents);
    const available = health.gateway.reachable && Boolean(pmAgent);
    const reason = !health.gateway.reachable
      ? "OpenClaw Gatewayに到達できません。"
      : !pmAgent
        ? "OpenClawエージェントプロセスがインデックスされていません。"
        : null;

    return {
      enabled: true,
      available,
      reason,
      warnings: reason ? [reason] : [],
      state_dir: getOpenClawStateDir(),
      gateway: {
        url: redactUrl(getOpenClawGatewayUrl()),
        reachable: health.gateway.reachable,
        bind: health.gateway.bind,
        exposure: health.gateway.exposure,
        auth_mode: health.gateway.auth_mode,
      },
      agents_indexed: agents.length,
      pm_agent: pmAgent ? summarizeAgent(pmAgent) : null,
      tool_execution_status: summarizeToolExecution(runs),
    };
  } catch (error) {
    const message = safeMessage(error);
    return unavailableState({
      enabled: true,
      reason: "OpenClawライブ状態を読み取れませんでした。",
      warning: `OpenClawライブ状態を読み取れませんでした: ${message}`,
    });
  }
}

export function resolvePMAgentToolBoundary(input: {
  actionType?: string | null;
  guardrails?: PMAgentGuardrailDecision;
}): PMAgentOpenClawToolBoundary {
  const guardrails =
    input.guardrails ??
    evaluatePMAgentGuardrails({ actionType: input.actionType ?? null });
  const actionType = input.actionType?.trim() || null;
  const normalizedAction = guardrails.normalized_action_type;
  const lookupAction = normalizedAction ?? actionType ?? undefined;
  const tool = lookupAction
    ? listPMAgentTools({ actionType: lookupAction })[0] ?? null
    : null;
  const registryStatus = !lookupAction
    ? "not_requested"
    : !tool
      ? "not_registered"
      : tool.requires_human_approval
        ? "requires_human_approval"
        : "metadata_only";
  const registryReasons =
    registryStatus === "not_requested"
      ? ["アクション種別が要求されていないため、PMエージェントツールメタデータに一致しませんでした。"]
      : registryStatus === "not_registered"
        ? [
            `${formatActionLabel(lookupAction)} に一致するPMエージェントツールレジストリメタデータはありません。`,
          ]
        : registryStatus === "requires_human_approval"
          ? [
              `${tool?.name ?? "該当ツール"} はメタデータのみで、実行境界に進む前に人間承認が必要です。`,
            ]
          : [
              `${tool?.name ?? "該当ツール"} はメタデータのみで、OpenClawディスパッチ候補としてのみ検討できます。`,
            ];
  const dispatchCandidateAllowed =
    guardrails.status === "allowed" &&
    guardrails.execution_authorized &&
    !guardrails.privileged &&
    Boolean(tool) &&
    !tool?.requires_human_approval;

  return {
    action_type: actionType,
    normalized_action_type: normalizedAction,
    guardrails,
    registry: {
      matched: Boolean(tool),
      status: registryStatus,
      tool,
      reasons: registryReasons,
    },
    dispatch_candidate_allowed: dispatchCandidateAllowed,
    tool_execution_allowed: false,
  };
}

export function buildOpenClawGoalRuntimeContext(input: {
  result: PMAgentRunResult;
  state: OpenClawRuntimeState;
}): OpenClawGoalRuntimeContext {
  const context: PMAgentGoalContext | null = input.result.context;
  return {
    source: "openclaw_live_store",
    goal_id: input.result.goal_id,
    goal_title: context?.goal.title ?? null,
    goal_status: context?.goal_status ?? null,
    pm_agent_id: context?.goal.pm_agent_id ?? null,
    linked_record_counts: {
      missions: context?.linked_records.mission_ids.length ?? 0,
      requirements: context?.linked_records.requirement_ids.length ?? 0,
      task_contracts: context?.linked_records.task_contract_ids.length ?? 0,
      assignments: context?.linked_records.assignment_ids.length ?? 0,
      decisions: context?.linked_records.decision_ids.length ?? 0,
      deliverables: context?.linked_records.deliverable_ids.length ?? 0,
      evidence_refs: context?.linked_records.evidence_refs.length ?? 0,
    },
    gateway_reachable: input.state.gateway.reachable,
    target_agent_id: input.state.pm_agent?.agent_id ?? null,
    active_openclaw_runs: input.state.tool_execution_status.active_runs,
  };
}

export function buildOpenClawDispatchCandidate(input: {
  result: PMAgentRunResult;
  state: OpenClawRuntimeState;
  boundary: PMAgentOpenClawToolBoundary;
}): OpenClawDispatchCandidate {
  const blockedReasons: string[] = [];

  if (!input.state.available) {
    blockedReasons.push(input.state.reason ?? "OpenClaw実行基盤を利用できません。");
  }
  if (input.boundary.guardrails.status !== "allowed") {
    blockedReasons.push(input.boundary.guardrails.reasons.join(" "));
  }
  if (input.boundary.guardrails.privileged) {
    blockedReasons.push("特権操作はPMエージェントからディスパッチまたは実行されません。");
  }
  if (!input.boundary.registry.tool) {
    blockedReasons.push(input.boundary.registry.reasons.join(" "));
  } else if (input.boundary.registry.tool.requires_human_approval) {
    blockedReasons.push(
      "ツールレジストリメタデータでは人間承認が必要なため、実行用のOpenClawディスパッチ候補は出力しません。",
    );
  }

  const candidateReady =
    blockedReasons.length === 0 && input.boundary.dispatch_candidate_allowed;
  const goalContext = buildOpenClawGoalRuntimeContext({
    result: input.result,
    state: input.state,
  });

  return {
    candidate_id: `oc_candidate_${input.result.run_id}`,
    kind: "clawops.pm_agent.dispatch_candidate",
    status: candidateReady ? "candidate" : "blocked",
    dispatch_attempted: false,
    tool_execution_performed: false,
    external_side_effect: false,
    action_type: input.boundary.action_type,
    target_agent: input.state.pm_agent,
    gateway: input.state.gateway,
    tool_registry: input.boundary.registry,
    guardrail_status: input.boundary.guardrails.status,
    blocked_reasons: blockedReasons,
    payload: candidateReady
      ? {
          schema_version: "2026-04-26",
          run_id: input.result.run_id,
          goal_context: goalContext,
          requested_action: {
            action_type: input.boundary.action_type,
            normalized_action_type: input.boundary.normalized_action_type,
          },
          dispatch_boundary: {
            candidate_only: true,
            no_llm_call: true,
            no_tool_execution: true,
            no_gateway_post: true,
          },
        }
      : null,
  };
}
