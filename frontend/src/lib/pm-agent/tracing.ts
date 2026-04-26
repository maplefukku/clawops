import type {
  PMAgentLoopStep,
  PMAgentRunStatus,
  PMAgentTrace,
} from "@/lib/pm-agent/types";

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
  return `trace_${safeGoal}_${sequence}`;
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
  return trace;
}

export function addPMAgentTraceStep(
  traceId: string,
  step: PMAgentLoopStep,
): PMAgentTrace | null {
  const trace = traces().find((item) => item.trace_id === traceId);
  if (!trace) return null;
  trace.steps.push(step);
  return trace;
}

export function finishPMAgentTrace(
  traceId: string,
  status: PMAgentRunStatus,
): PMAgentTrace | null {
  const trace = traces().find((item) => item.trace_id === traceId);
  if (!trace) return null;
  trace.status = status;
  trace.ended_at = new Date().toISOString();
  return trace;
}

export function listPMAgentTraces(input: {
  runId?: string;
  goalId?: string;
  limit?: number;
} = {}): PMAgentTrace[] {
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);
  return traces()
    .filter((trace) => !input.runId || trace.run_id === input.runId)
    .filter((trace) => !input.goalId || trace.goal_id === input.goalId)
    .slice(0, limit);
}
