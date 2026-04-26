import { randomUUID } from "node:crypto";
import type {
  PMAgentRunResult,
  PMAgentVectorMemoryRecord,
  PMAgentVectorMemorySearchHit,
} from "@/lib/pm-agent/types";
import {
  listPersistedPMAgentVectorMemories,
  savePMAgentVectorMemory,
} from "@/lib/pm-agent/persistence";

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
        .replace(/[^\p{L}\p{N}_ -]+/gu, " ")
        .split(/\s+/)
        .map((token) => token.trim())
        .filter((token) => token.length >= 2),
    ),
  ).sort();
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

function formatRunStatus(status: string): string {
  const labels: Record<string, string> = {
    execute_allowed_step: "許可済みステップ実行",
    human_review_required: "人間レビューが必要",
    blocked: "ブロック済み",
  };
  return labels[status] ?? status;
}

function nextMemoryId(goalId: string): string {
  globalForPMAgentVectorMemory.__pmAgentVectorMemorySequence =
    (globalForPMAgentVectorMemory.__pmAgentVectorMemorySequence ?? 0) + 1;
  const sequence = globalForPMAgentVectorMemory.__pmAgentVectorMemorySequence
    .toString()
    .padStart(4, "0");
  const safeGoal = goalId.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 64);
  const unique = randomUUID().slice(0, 8);
  return `memory_${safeGoal}_${sequence}_${unique}`;
}

export function rememberPMAgentRun(result: PMAgentRunResult): PMAgentVectorMemoryRecord {
  const text = [
    `実行ID: ${result.run_id}`,
    `目標ID: ${result.goal_id}`,
    `意図: ${result.intent}`,
    `アクション種別: ${formatActionLabel(result.action_type)}`,
    `ステータス: ${formatRunStatus(result.status)}`,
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
  savePMAgentVectorMemory(record);
  return record;
}

export function searchPMAgentVectorMemory(input: {
  query: string;
  goalId?: string;
  runId?: string;
  limit?: number;
}): PMAgentVectorMemorySearchHit[] {
  const queryTokens = tokenizeForVectorMemory(input.query);
  const querySet = new Set(queryTokens);
  const limit = Math.min(Math.max(input.limit ?? 10, 1), 50);
  const persistedRecords = listPersistedPMAgentVectorMemories({
    goalId: input.goalId,
    runId: input.runId,
  });
  const sourceRecords = persistedRecords ?? records();

  return sourceRecords
    .filter((record) => !input.goalId || record.goal_id === input.goalId)
    .filter((record) => !input.runId || record.run_id === input.runId)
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
