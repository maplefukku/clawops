import type { PMOSGoalCommandState } from "@/lib/mock-pm-os-state";
import {
  buildOpenClawDispatchCandidate,
  readOpenClawRuntimeState,
  resolvePMAgentToolBoundary,
  type OpenClawDispatchCandidate,
  type OpenClawRuntimeState,
  type PMAgentOpenClawToolBoundary,
  type PMAgentRuntimeMode,
} from "@/lib/pm-agent/openclaw-adapter";
import { buildPMAgentApprovalDraft } from "@/lib/pm-agent/approval-drafts";
import { queryPMAgentGraphRAG } from "@/lib/pm-agent/graphrag-query";
import { nextPMAgentId } from "@/lib/pm-agent/persistence";
import { addPMAgentTraceStep } from "@/lib/pm-agent/tracing";
import type {
  PMAgentGoalContext,
  PMAgentGuardrailDecision,
  PMAgentLinkedRecords,
  PMAgentLoopStep,
  PMAgentLoopStepName,
  PMAgentPlannedAction,
  PMAgentReport,
  PMAgentRunArtifacts,
  PMAgentRunRequest,
  PMAgentRunResult,
  PMAgentRunStatus,
  PMAgentStepStatus,
} from "@/lib/pm-agent/types";

export type PMAgentRunWithOpenClawResult = PMAgentRunResult & {
  runtime_mode: PMAgentRuntimeMode;
  runtime_metadata: {
    source:
      | "deterministic_local_runtime"
      | "openclaw_gateway_live_store"
      | "openclaw_fallback_to_local";
    fallback_reason: string | null;
    no_llm_call: true;
    openclaw: {
      state: OpenClawRuntimeState;
      boundary: PMAgentOpenClawToolBoundary;
      dispatch_candidate: OpenClawDispatchCandidate | null;
    };
  };
};

export function nowIso(): string {
  return new Date().toISOString();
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
  return action ? (labels[action] ?? action) : "人間レビュー";
}

export function nextPMAgentRunId(goalId: string): string {
  return nextPMAgentId("pmrun", goalId);
}

function collectLinkedRecords(snapshot: PMOSGoalCommandState): PMAgentLinkedRecords {
  const evidenceRefs = new Set<string>();

  for (const requirement of snapshot.requirements) {
    for (const ref of requirement.evidence_refs) evidenceRefs.add(ref);
  }
  for (const decision of snapshot.pending_decisions) {
    for (const ref of decision.evidence_refs) evidenceRefs.add(ref);
  }
  for (const deliverable of snapshot.deliverables) {
    evidenceRefs.add(deliverable.deliverable_id);
    for (const ref of deliverable.evidence_refs) evidenceRefs.add(ref);
  }

  return {
    goal_id: snapshot.goal.goal_id,
    mission_ids: snapshot.missions.map((mission) => mission.mission_id),
    requirement_ids: snapshot.requirements.map(
      (requirement) => requirement.requirement_id,
    ),
    task_contract_ids: snapshot.task_contracts.map(
      (task) => task.task_contract_id,
    ),
    assignment_ids: snapshot.assignments.map(
      (assignment) => assignment.assignment_id,
    ),
    decision_ids: snapshot.pending_decisions.map(
      (decision) => decision.inbox_item_id,
    ),
    deliverable_ids: snapshot.deliverables.map(
      (deliverable) => deliverable.deliverable_id,
    ),
    evidence_refs: Array.from(evidenceRefs).sort(),
  };
}

export function buildPMAgentGoalContext(
  snapshot: PMOSGoalCommandState,
  query: string,
): PMAgentGoalContext {
  const graphRag = queryPMAgentGraphRAG({
    goalId: snapshot.goal.goal_id,
    query,
    subjectId: snapshot.goal.goal_id,
    limit: 8,
  });

  return {
    goal_id: snapshot.goal.goal_id,
    goal: snapshot.goal,
    goal_status: snapshot.goal.status,
    pm_brief: snapshot.pm_brief,
    summary: snapshot.summary,
    linked_records: collectLinkedRecords(snapshot),
    graph_summary: {
      node_count: graphRag?.graph.node_count ?? 0,
      edge_count: graphRag?.graph.edge_count ?? 0,
      graph_rag_ready: graphRag?.graph.metadata.graph_rag_ready ?? false,
    },
    blockers: graphRag?.blockers ?? [],
    related_evidence: graphRag?.related_evidence ?? [],
  };
}

export function createPMAgentPlannedAction(input: {
  runId: string;
  request: PMAgentRunRequest;
  guardrails: PMAgentGuardrailDecision;
  context: PMAgentGoalContext;
}): PMAgentPlannedAction {
  const actionType = input.request.action_type?.trim() || "pm_next_action";
  const canExecute =
    input.guardrails.status === "allowed" && input.guardrails.execution_authorized;
  return {
    action_id: `planned_${input.runId}`,
    action_type: actionType,
    title: canExecute ? "許可済みPMステップを記録" : "人間レビュー用パケットを準備",
    execution_mode: "mock_runtime_no_tool_execution",
    will_execute: canExecute,
    tool_execution_performed: false,
    summary: canExecute
      ? "ガードレールによりモックPMステップが許可されました。レジストリツールや外部副作用は実行していません。"
      : "ガードレールが実行を停止し、PMエージェントは人間レビュー用ドラフトを作成しました。",
    approval_draft: canExecute
      ? null
      : buildPMAgentApprovalDraft({
          runId: input.runId,
          goalId: input.request.goal_id,
          actionType,
          guardrails: input.guardrails,
          context: input.context,
        }),
  };
}

export function buildPMAgentReport(input: {
  status: PMAgentRunStatus;
  request: PMAgentRunRequest;
  context: PMAgentGoalContext | null;
  guardrails: PMAgentGuardrailDecision;
}): PMAgentReport {
  if (!input.context) {
    return {
      title: "PMエージェント実行がブロックされました",
      summary: `目標 ${input.request.goal_id} が見つからないため、PMエージェントは続行しませんでした。`,
      next_steps: ["目標IDを確認し、存在する目標で再試行してください。"],
      human_decisions_needed: [],
      evidence_refs: [],
    };
  }

  const humanDecision =
    input.status === "execute_allowed_step"
      ? []
      : [
          input.guardrails.status === "blocked"
            ? "ブロックされた特権操作の要求はPMエージェント実行基盤の外で解決してください。"
            : "特権操作を実行する前に運用者レビューが必要です。",
        ];

  return {
    title: "PMエージェントの決定論的実行レポート",
    summary:
      input.status === "execute_allowed_step"
        ? "ガードレールにより許可されたPMステップとして記録しました。外部ツール実行や副作用は行っていません。"
        : `${formatActionLabel(input.guardrails.canonical_privileged_action)}のため、実行前に停止しました。`,
    next_steps:
      input.status === "execute_allowed_step"
        ? [
            "次のPM作業を確認し、必要な根拠レコードを参照してください。",
            "特権操作が必要になった場合は承認境界で停止してください。",
          ]
        : [
            "承認ドラフトを確認してください。",
            "紐づくミッション、タスク、割り当て、判断、根拠レコードを確認してください。",
            "PMエージェントの外で、運用者が承認、拒否、または再計画を判断してください。",
          ],
    human_decisions_needed: humanDecision,
    evidence_refs: input.context.linked_records.evidence_refs.slice(0, 12),
  };
}

export function recordPMAgentStep(
  traceId: string,
  steps: PMAgentLoopStep[],
  name: PMAgentLoopStepName,
  status: PMAgentStepStatus,
  summary: string,
  output?: unknown,
) {
  const timestamp = nowIso();
  const item: PMAgentLoopStep = {
    step: name,
    status,
    started_at: timestamp,
    ended_at: timestamp,
    summary,
    output,
  };
  steps.push(item);
  addPMAgentTraceStep(traceId, item);
}

export function buildPMAgentRunArtifacts(input: {
  runId: string;
  goalId: string;
  intent: string;
  actionType: string | null;
  traceId: string;
  snapshotId: string | null;
  memoryRecordIds: string[];
  approvalDraftId: string | null;
  approvalId: string | null;
}): PMAgentRunArtifacts {
  const runParams = new URLSearchParams({ run_id: input.runId });
  const memoryParams = new URLSearchParams({
    run_id: input.runId,
    goal_id: input.goalId,
    query: [input.goalId, input.intent, input.actionType]
      .filter((value): value is string => Boolean(value))
      .join(" "),
  });

  return {
    trace_id: input.traceId,
    snapshot_id: input.snapshotId,
    memory_record_ids: input.memoryRecordIds,
    approval_draft_id: input.approvalDraftId,
    approval_id: input.approvalId,
    readback_paths: {
      traces: `/api/pm-agent/traces?${runParams.toString()}`,
      snapshots: `/api/pm-agent/snapshots?${runParams.toString()}`,
      vector_memory_search: `/api/pm-agent/vector-memory/search?${memoryParams.toString()}`,
      approvals: "/api/approvals",
    },
  };
}

export function attachOpenClawRuntime(
  result: PMAgentRunResult,
): PMAgentRunWithOpenClawResult {
  const state = readOpenClawRuntimeState();
  const boundary = resolvePMAgentToolBoundary({
    actionType: result.action_type,
    guardrails: result.guardrails,
  });
  const dispatchCandidate = state.enabled
    ? buildOpenClawDispatchCandidate({ result, state, boundary })
    : null;
  const runtimeMode: PMAgentRuntimeMode = !state.enabled
    ? "local_mock"
    : state.available
      ? "openclaw"
      : "fallback";

  return {
    ...result,
    runtime_mode: runtimeMode,
    runtime_metadata: {
      source:
        runtimeMode === "openclaw"
          ? "openclaw_gateway_live_store"
          : runtimeMode === "fallback"
            ? "openclaw_fallback_to_local"
            : "deterministic_local_runtime",
      fallback_reason: runtimeMode === "fallback" ? state.reason : null,
      no_llm_call: true,
      openclaw: {
        state,
        boundary,
        dispatch_candidate: dispatchCandidate,
      },
    },
  };
}
