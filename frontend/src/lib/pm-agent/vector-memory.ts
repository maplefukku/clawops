import type {
  PMAgentRunResult,
  PMAgentVectorMemoryRecord,
  PMAgentVectorMemorySearchHit,
} from "@/lib/pm-agent/types";

const globalForPMAgentVectorMemory = globalThis as typeof globalThis & {
  __pmAgentVectorMemory?: PMAgentVectorMemoryRecord[];
  __pmAgentVectorMemorySequence?: number;
};

function records(): PMAgentVectorMemoryRecord[] {
  if (!globalForPMAgentVectorMemory.__pmAgentVectorMemory) {
    globalForPMAgentVectorMemory.__pmAgentVectorMemory = [];
  }
  return globalForPMAgentVectorMemory.__pmAgentVectorMemory;
}

export function tokenizeForVectorMemory(value: string): string[] {
  return Array.from(
    new Set(
      value
        .toLowerCase()
        .replace(/[_-]+/g, " ")
        .replace(/[^a-z0-9_ -]+/g, " ")
        .split(/\s+/)
        .map((token) => token.trim())
        .filter((token) => token.length >= 2),
    ),
  ).sort();
}

function nextMemoryId(goalId: string): string {
  globalForPMAgentVectorMemory.__pmAgentVectorMemorySequence =
    (globalForPMAgentVectorMemory.__pmAgentVectorMemorySequence ?? 0) + 1;
  const sequence = globalForPMAgentVectorMemory.__pmAgentVectorMemorySequence
    .toString()
    .padStart(4, "0");
  const safeGoal = goalId.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 64);
  return `memory_${safeGoal}_${sequence}`;
}

export function rememberPMAgentRun(result: PMAgentRunResult): PMAgentVectorMemoryRecord {
  const text = [
    result.goal_id,
    result.intent,
    result.action_type ?? "",
    result.status,
    result.report.summary,
    result.handoff?.target_label ?? "",
    result.guardrails.reasons.join(" "),
  ].join("\n");
  const record: PMAgentVectorMemoryRecord = {
    memory_id: nextMemoryId(result.goal_id),
    goal_id: result.goal_id,
    run_id: result.run_id,
    text,
    tokens: tokenizeForVectorMemory(text),
    metadata: {
      status: result.status,
      action_type: result.action_type,
      trace_id: result.trace_id,
      snapshot_id: result.snapshot_id,
      linked_records: result.context?.linked_records ?? null,
    },
    embedding_model: "deterministic-token-index-v0",
    created_at: new Date().toISOString(),
  };
  records().unshift(record);
  return record;
}

export function searchPMAgentVectorMemory(input: {
  query: string;
  goalId?: string;
  limit?: number;
}): PMAgentVectorMemorySearchHit[] {
  const queryTokens = tokenizeForVectorMemory(input.query);
  const querySet = new Set(queryTokens);
  const limit = Math.min(Math.max(input.limit ?? 10, 1), 50);

  return records()
    .filter((record) => !input.goalId || record.goal_id === input.goalId)
    .map((record) => {
      const matched = record.tokens.filter((token) => querySet.has(token));
      const denominator = new Set([...record.tokens, ...queryTokens]).size || 1;
      const score = matched.length / denominator;
      return {
        ...record,
        score: Number(score.toFixed(4)),
        matched_tokens: matched,
      };
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score || b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
}
