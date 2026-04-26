import { db } from "@/lib/mock-db";
import type { PMOSGoalCommandState } from "@/lib/mock-pm-os-state";
import { evaluatePMAgentGuardrails } from "@/lib/pm-agent/guardrails";
import { queryPMAgentGraphRAG } from "@/lib/pm-agent/graphrag-query";
import { selectPMAgentHandoff } from "@/lib/pm-agent/handoff";
import { createPMAgentSnapshot } from "@/lib/pm-agent/snapshot";
import {
  addPMAgentTraceStep,
  finishPMAgentTrace,
  startPMAgentTrace,
} from "@/lib/pm-agent/tracing";
import type {
  PMAgentApprovalDraft,
  PMAgentGoalContext,
  PMAgentGuardrailDecision,
  PMAgentLinkedRecords,
  PMAgentLoopStep,
  PMAgentLoopStepName,
  PMAgentPlannedAction,
  PMAgentReport,
  PMAgentRunRequest,
  PMAgentRunResult,
  PMAgentRunStatus,
  PMAgentStepStatus,
} from "@/lib/pm-agent/types";
import { rememberPMAgentRun } from "@/lib/pm-agent/vector-memory";

const globalForPMAgentRuntime = globalThis as typeof globalThis & {
  __pmAgentRunSequence?: number;
};

function nextRunId(goalId: string): string {
  globalForPMAgentRuntime.__pmAgentRunSequence =
    (globalForPMAgentRuntime.__pmAgentRunSequence ?? 0) + 1;
  const sequence = globalForPMAgentRuntime.__pmAgentRunSequence
    .toString()
    .padStart(4, "0");
  const safeGoal = goalId.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 64);
  return `pmrun_${safeGoal}_${sequence}`;
}

function nowIso(): string {
  return new Date().toISOString();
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

function buildContext(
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

function normalizeRiskTier(value: string | null | undefined): PMAgentApprovalDraft["risk_tier"] {
  if (
    value === "green" ||
    value === "yellow" ||
    value === "orange" ||
    value === "red" ||
    value === "black"
  ) {
    return value;
  }
  return "unknown";
}

function makeApprovalDraft(input: {
  runId: string;
  goalId: string;
  actionType: string;
  guardrails: PMAgentGuardrailDecision;
  context: PMAgentGoalContext;
}): PMAgentApprovalDraft {
  return {
    draft_id: `approval_draft_${input.runId}`,
    goal_id: input.goalId,
    action_type: input.actionType,
    requested_by_actor_id: "pm-agent" as const,
    decided_by_actor_id: null,
    status: "draft" as const,
    recommended_decision: "ask_human" as const,
    why: input.guardrails.reasons.join(" "),
    risk_tier:
      input.guardrails.status === "blocked"
        ? "black"
        : normalizeRiskTier(input.context.blockers[0]?.risk_tier) === "unknown"
          ? "red"
          : normalizeRiskTier(input.context.blockers[0]?.risk_tier),
    evidence_refs: input.context.linked_records.evidence_refs.slice(0, 12),
    linked_record_ids: [
      input.goalId,
      ...input.context.linked_records.mission_ids.slice(0, 3),
      ...input.context.linked_records.task_contract_ids.slice(0, 3),
      ...input.context.linked_records.assignment_ids.slice(0, 3),
      ...input.context.linked_records.decision_ids.slice(0, 3),
    ],
  };
}

function planAction(input: {
  runId: string;
  request: PMAgentRunRequest;
  guardrails: PMAgentGuardrailDecision;
  context: PMAgentGoalContext;
}): PMAgentPlannedAction {
  const actionType = input.request.action_type?.trim() || "pm_next_action";
  const canExecute = input.guardrails.status === "allowed" && input.guardrails.execution_authorized;
  return {
    action_id: `planned_${input.runId}`,
    action_type: actionType,
    title: canExecute ? "Execute allowed mock PM step" : "Prepare human review packet",
    execution_mode: "mock_runtime_no_tool_execution",
    will_execute: canExecute,
    tool_execution_performed: false,
    summary: canExecute
      ? "Guardrails allow a mock PM step. No registry tool or external side effect was executed."
      : "Guardrails stopped execution. PM Agent produced a draft for human review instead.",
    approval_draft: canExecute
      ? null
      : makeApprovalDraft({
          runId: input.runId,
          goalId: input.request.goal_id,
          actionType,
          guardrails: input.guardrails,
          context: input.context,
        }),
  };
}

function reportFor(input: {
  status: PMAgentRunStatus;
  request: PMAgentRunRequest;
  context: PMAgentGoalContext | null;
  guardrails: PMAgentGuardrailDecision;
}): PMAgentReport {
  if (!input.context) {
    return {
      title: "PM Agent run blocked",
      summary: `Goal ${input.request.goal_id} was not found, so the PM Agent did not continue.`,
      next_steps: ["Check the goal_id and retry with an existing goal."],
      human_decisions_needed: [],
      evidence_refs: [],
    };
  }

  const humanDecision =
    input.status === "execute_allowed_step"
      ? []
      : [
          input.guardrails.status === "blocked"
            ? "Resolve blocked privileged-action request outside PM Agent runtime."
            : "Operator review is required before any privileged action can execute.",
        ];

  return {
    title: "PM Agent deterministic run report",
    summary:
      input.status === "execute_allowed_step"
        ? input.context.pm_brief.recommendation
        : `Stopped before execution for ${input.guardrails.canonical_privileged_action ?? "human review"}.`,
    next_steps:
      input.status === "execute_allowed_step"
        ? input.context.pm_brief.next_actions
        : [
            "Review the approval draft.",
            "Inspect linked mission, task, assignment, decision, and evidence records.",
            "Have an operator approve, deny, or replan outside the PM Agent.",
          ],
    human_decisions_needed: humanDecision,
    evidence_refs: input.context.linked_records.evidence_refs.slice(0, 12),
  };
}

function step(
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

export function runPMAgent(request: PMAgentRunRequest): PMAgentRunResult {
  const runId = nextRunId(request.goal_id);
  const actionType = request.action_type?.trim() || null;
  const trace = startPMAgentTrace({
    runId,
    goalId: request.goal_id,
    intent: request.intent,
    actionType,
  });
  const steps: PMAgentLoopStep[] = [];

  const snapshot = db.getPMOSGoal(request.goal_id);
  step(
    trace.trace_id,
    steps,
    "understand_goal",
    snapshot ? "ok" : "error",
    snapshot
      ? `Loaded goal ${snapshot.goal.goal_id}.`
      : `Goal ${request.goal_id} was not found.`,
    snapshot
      ? {
          title: snapshot.goal.title,
          status: snapshot.goal.status,
          priority: snapshot.goal.priority,
        }
      : null,
  );

  if (!snapshot) {
    const guardrails = evaluatePMAgentGuardrails({ actionType });
    const status: PMAgentRunStatus = "blocked";
    const report = reportFor({
      status,
      request,
      context: null,
      guardrails,
    });
    step(trace.trace_id, steps, "produce_report", "blocked", report.summary, report);
    finishPMAgentTrace(trace.trace_id, status);
    const result: PMAgentRunResult = {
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
      report,
      error: {
        code: "GOAL_NOT_FOUND",
        message: "Goal not found.",
      },
    };
    return result;
  }

  const context = buildContext(snapshot, request.intent);
  step(trace.trace_id, steps, "build_context", "ok", "Built goal context from DB and GraphRAG.", {
    graph_summary: context.graph_summary,
    linked_records: context.linked_records,
    blockers: context.blockers.length,
  });

  const guardrails = evaluatePMAgentGuardrails({ actionType });
  step(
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
  step(trace.trace_id, steps, "select_handoff", "ok", handoff.rationale, handoff);

  const plannedAction = planAction({
    runId,
    request,
    guardrails,
    context,
  });
  step(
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
  step(
    trace.trace_id,
    steps,
    boundaryStep,
    status === "execute_allowed_step" ? "ok" : "blocked",
    status === "execute_allowed_step"
      ? "Allowed mock runtime step recorded; no tool execution was performed."
      : "Execution was not attempted. The PM Agent stopped at the human-review boundary.",
    {
      execution_authorized: guardrails.execution_authorized,
      tool_execution_performed: false,
      approval_draft_id: plannedAction.approval_draft?.draft_id ?? null,
    },
  );

  const pmSnapshot = createPMAgentSnapshot({ runId, context });
  const report = reportFor({
    status,
    request,
    context,
    guardrails,
  });
  step(trace.trace_id, steps, "produce_report", "ok", report.summary, report);

  const resultWithoutMemory: PMAgentRunResult = {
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
    report,
  };
  const memory = rememberPMAgentRun(resultWithoutMemory);
  const result: PMAgentRunResult = {
    ...resultWithoutMemory,
    memory_record_ids: [memory.memory_id],
  };
  finishPMAgentTrace(trace.trace_id, status);
  return result;
}
