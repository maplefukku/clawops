import { randomUUID } from "node:crypto";
import type {
  PMAgentLoopStep,
  PMAgentRunStatus,
  PMAgentTrace,
} from "@/lib/pm-agent/types";
import {
  getPMAgentTrace,
  listPersistedPMAgentTraces,
  savePMAgentTrace,
  updatePMAgentTraceStatus,
} from "@/lib/pm-agent/persistence";

const globalForPMAgentTrace = globalThis as typeof globalThis & {
  __pmAgentTraces?: PMAgentTrace[];
  __pmAgentTraceSequence?: number;
};

function traces(): PMAgentTrace[] {
  if (!globalForPMAgentTrace.__pmAgentTraces) {
    globalForPMAgentTrace.__pmAgentTraces = [];
  }
  return globalForPMAgentTrace.__pmAgentTraces;
}

function nextTraceId(goalId: string): string {
  globalForPMAgentTrace.__pmAgentTraceSequence =
    (globalForPMAgentTrace.__pmAgentTraceSequence ?? 0) + 1;
  const sequence = globalForPMAgentTrace.__pmAgentTraceSequence
    .toString()
    .padStart(4, "0");
  const safeGoal = goalId.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 64);
  const unique = randomUUID().slice(0, 8);
  return `trace_${safeGoal}_${sequence}_${unique}`;
}

export function startPMAgentTrace(input: {
  runId: string;
  goalId: string;
  intent: string;
  actionType: string | null;
}): PMAgentTrace {
  const trace: PMAgentTrace = {
    trace_id: nextTraceId(input.goalId),
    run_id: input.runId,
    goal_id: input.goalId,
    intent: input.intent,
    action_type: input.actionType,
    started_at: new Date().toISOString(),
    ended_at: null,
    status: "running",
    steps: [],
  };
  traces().unshift(trace);
  savePMAgentTrace(trace);
  return trace;
}

export function addPMAgentTraceStep(
  traceId: string,
  step: PMAgentLoopStep,
): PMAgentTrace | null {
  let trace = traces().find((item) => item.trace_id === traceId);
  if (!trace) {
    trace = getPMAgentTrace(traceId) ?? undefined;
    if (trace) traces().unshift(trace);
  }
  if (!trace) return null;
  trace.steps.push(step);
  savePMAgentTrace(trace);
  return trace;
}

export function finishPMAgentTrace(
  traceId: string,
  status: PMAgentRunStatus,
): PMAgentTrace | null {
  const trace = traces().find((item) => item.trace_id === traceId);
  if (trace) {
    trace.status = status;
    trace.ended_at = new Date().toISOString();
    savePMAgentTrace(trace);
    return trace;
  }
  return updatePMAgentTraceStatus(traceId, status);
}

export function listPMAgentTraces(input: {
  runId?: string;
  goalId?: string;
  limit?: number;
} = {}): PMAgentTrace[] {
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);
  const persisted = listPersistedPMAgentTraces(input);
  if (persisted) return persisted;
  return traces()
    .filter((trace) => !input.runId || trace.run_id === input.runId)
    .filter((trace) => !input.goalId || trace.goal_id === input.goalId)
    .slice(0, limit);
}
