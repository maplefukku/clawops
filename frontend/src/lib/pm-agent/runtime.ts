import { db } from "@/lib/data-source";
import { approvalFromPMAgentDraft } from "@/lib/pm-agent/approval-drafts";
import { evaluatePMAgentGuardrails } from "@/lib/pm-agent/guardrails";
import { selectPMAgentHandoff } from "@/lib/pm-agent/handoff";
import {
  buildPMAgentGoalContext,
  buildPMAgentReport,
  buildPMAgentRunArtifacts,
  createPMAgentPlannedAction,
  nextPMAgentRunId,
  recordPMAgentStep,
} from "@/lib/pm-agent/openclaw-runtime";
import {
  savePMAgentApproval,
  savePMAgentApprovalDraft,
} from "@/lib/pm-agent/persistence";
import { createPMAgentSnapshot } from "@/lib/pm-agent/snapshot";
import { finishPMAgentTrace, startPMAgentTrace } from "@/lib/pm-agent/tracing";
import { PM_AGENT_RUN_RESPONSE_CONTRACT_VERSION } from "@/lib/pm-agent/types";
import type {
  PMAgentLoopStep,
  PMAgentLoopStepName,
  PMAgentRunRequest,
  PMAgentRunResult,
  PMAgentRunStatus,
} from "@/lib/pm-agent/types";
import { rememberPMAgentRun } from "@/lib/pm-agent/vector-memory";

export function runPMAgent(request: PMAgentRunRequest): PMAgentRunResult {
  const runId = nextPMAgentRunId(request.goal_id);
  const actionType = request.action_type?.trim() || null;
  const trace = startPMAgentTrace({
    runId,
    goalId: request.goal_id,
    intent: request.intent,
    actionType,
  });
  const steps: PMAgentLoopStep[] = [];

  const snapshot = db.getPMOSGoal(request.goal_id);
  recordPMAgentStep(
    trace.trace_id,
    steps,
    "understand_goal",
    snapshot ? "ok" : "error",
    snapshot
      ? `目標 ${snapshot.goal.goal_id} を読み込みました。`
      : `目標 ${request.goal_id} が見つかりませんでした。`,
    snapshot
      ? {
          goal_id: snapshot.goal.goal_id,
          status: snapshot.goal.status,
          priority: snapshot.goal.priority,
        }
      : null,
  );

  if (!snapshot) {
    const guardrails = evaluatePMAgentGuardrails({ actionType });
    const status: PMAgentRunStatus = "blocked";
    const report = buildPMAgentReport({
      status,
      request,
      context: null,
      guardrails,
    });
    recordPMAgentStep(
      trace.trace_id,
      steps,
      "produce_report",
      "blocked",
      report.summary,
      report,
    );
    finishPMAgentTrace(trace.trace_id, status);

    return {
      contract_version: PM_AGENT_RUN_RESPONSE_CONTRACT_VERSION,
      run_id: runId,
      goal_id: request.goal_id,
      intent: request.intent,
      action_type: actionType,
      status,
      trace_id: trace.trace_id,
      snapshot_id: null,
      memory_record_ids: [],
      steps,
      guardrails,
      context: null,
      handoff: null,
      planned_action: null,
      artifacts: buildPMAgentRunArtifacts({
        runId,
        goalId: request.goal_id,
        intent: request.intent,
        actionType,
        traceId: trace.trace_id,
        snapshotId: null,
        memoryRecordIds: [],
        approvalDraftId: null,
        approvalId: null,
      }),
      report,
      error: {
        code: "GOAL_NOT_FOUND",
        message: "目標が見つかりません。",
      },
    };
  }

  const context = buildPMAgentGoalContext(snapshot, request.intent);
  recordPMAgentStep(
    trace.trace_id,
    steps,
    "build_context",
    "ok",
    "DBとGraphRAGから目標コンテキストを作成しました。",
    {
      graph_summary: context.graph_summary,
      linked_records: context.linked_records,
      blockers: context.blockers.length,
    },
  );

  const guardrails = evaluatePMAgentGuardrails({ actionType });
  recordPMAgentStep(
    trace.trace_id,
    steps,
    "evaluate_guardrails",
    guardrails.status === "allowed"
      ? "ok"
      : guardrails.status === "blocked"
        ? "blocked"
        : "warn",
    guardrails.reasons.join(" "),
    guardrails,
  );

  const handoff = selectPMAgentHandoff({
    snapshot,
    context,
    guardrail: guardrails,
    intent: request.intent,
  });
  recordPMAgentStep(
    trace.trace_id,
    steps,
    "select_handoff",
    "ok",
    handoff.rationale,
    handoff,
  );

  const plannedAction = createPMAgentPlannedAction({
    runId,
    request,
    guardrails,
    context,
  });
  const approvalDraft = plannedAction.approval_draft;
  const approval = approvalDraft
    ? approvalFromPMAgentDraft({
        draft: approvalDraft,
        guardrails,
        context,
        traceId: trace.trace_id,
      })
    : null;
  if (approvalDraft) savePMAgentApprovalDraft(approvalDraft);
  const savedApproval = approval ? savePMAgentApproval(approval) : null;

  recordPMAgentStep(
    trace.trace_id,
    steps,
    "plan_next_action",
    plannedAction.will_execute ? "ok" : "warn",
    plannedAction.summary,
    plannedAction,
  );

  const status: PMAgentRunStatus =
    guardrails.status === "allowed"
      ? "execute_allowed_step"
      : guardrails.status === "blocked"
        ? "blocked"
        : "human_review_required";
  const boundaryStep: PMAgentLoopStepName =
    status === "execute_allowed_step" ? "execute_allowed_step" : "human_review_required";
  recordPMAgentStep(
    trace.trace_id,
    steps,
    boundaryStep,
    status === "execute_allowed_step" ? "ok" : "blocked",
    status === "execute_allowed_step"
      ? "許可済みのモック実行ステップを記録しました。ツール実行は行っていません。"
      : "実行は試行されていません。PMエージェントは人間レビュー境界で停止しました。",
    {
      privileged: guardrails.privileged,
      execution_authorized: guardrails.execution_authorized,
      will_execute: plannedAction.will_execute,
      tool_execution_performed: plannedAction.tool_execution_performed,
      approval_draft_id: approvalDraft?.draft_id ?? null,
      approval_id: savedApproval?.approval_id ?? null,
      approval_status: savedApproval?.status ?? null,
    },
  );

  const pmSnapshot = createPMAgentSnapshot({ runId, context });
  const report = buildPMAgentReport({
    status,
    request,
    context,
    guardrails,
  });
  recordPMAgentStep(trace.trace_id, steps, "produce_report", "ok", report.summary, report);

  const resultWithoutMemory: PMAgentRunResult = {
    contract_version: PM_AGENT_RUN_RESPONSE_CONTRACT_VERSION,
    run_id: runId,
    goal_id: request.goal_id,
    intent: request.intent,
    action_type: actionType,
    status,
    trace_id: trace.trace_id,
    snapshot_id: pmSnapshot.snapshot_id,
    memory_record_ids: [],
    steps,
    guardrails,
    context,
    handoff,
    planned_action: plannedAction,
    artifacts: buildPMAgentRunArtifacts({
      runId,
      goalId: request.goal_id,
      intent: request.intent,
      actionType,
      traceId: trace.trace_id,
      snapshotId: pmSnapshot.snapshot_id,
      memoryRecordIds: [],
      approvalDraftId: approvalDraft?.draft_id ?? null,
      approvalId: savedApproval?.approval_id ?? null,
    }),
    report,
  };
  const memory = rememberPMAgentRun(resultWithoutMemory);
  const result: PMAgentRunResult = {
    ...resultWithoutMemory,
    memory_record_ids: [memory.memory_id],
    artifacts: buildPMAgentRunArtifacts({
      runId,
      goalId: request.goal_id,
      intent: request.intent,
      actionType,
      traceId: trace.trace_id,
      snapshotId: pmSnapshot.snapshot_id,
      memoryRecordIds: [memory.memory_id],
      approvalDraftId: approvalDraft?.draft_id ?? null,
      approvalId: savedApproval?.approval_id ?? null,
    }),
  };
  finishPMAgentTrace(trace.trace_id, status);
  return result;
}
