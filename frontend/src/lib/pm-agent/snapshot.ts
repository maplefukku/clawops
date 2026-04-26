import { randomUUID } from "node:crypto";
import type {
  PMAgentGoalContext,
  PMAgentSnapshot,
} from "@/lib/pm-agent/types";
import {
  listPersistedPMAgentSnapshots,
  savePMAgentSnapshot,
} from "@/lib/pm-agent/persistence";

const globalForPMAgentSnapshot = globalThis as typeof globalThis & {
  __pmAgentSnapshots?: PMAgentSnapshot[];
  __pmAgentSnapshotSequence?: number;
};

function snapshots(): PMAgentSnapshot[] {
  if (!globalForPMAgentSnapshot.__pmAgentSnapshots) {
    globalForPMAgentSnapshot.__pmAgentSnapshots = [];
  }
  return globalForPMAgentSnapshot.__pmAgentSnapshots;
}

function nextSnapshotId(goalId: string): string {
  globalForPMAgentSnapshot.__pmAgentSnapshotSequence =
    (globalForPMAgentSnapshot.__pmAgentSnapshotSequence ?? 0) + 1;
  const sequence = globalForPMAgentSnapshot.__pmAgentSnapshotSequence
    .toString()
    .padStart(4, "0");
  const safeGoal = goalId.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 64);
  const unique = randomUUID().slice(0, 8);
  return `snapshot_${safeGoal}_${sequence}_${unique}`;
}

export function createPMAgentSnapshot(input: {
  runId: string;
  context: PMAgentGoalContext;
}): PMAgentSnapshot {
  const snapshot: PMAgentSnapshot = {
    snapshot_id: nextSnapshotId(input.context.goal_id),
    run_id: input.runId,
    goal_id: input.context.goal_id,
    snapshot_type: "pm_agent_goal_context",
    captured_at: new Date().toISOString(),
    summary: "PMエージェントが目標コンテキスト、関連レコード、根拠を保存しました。",
    linked_records: input.context.linked_records,
    counts: {
      missions: input.context.linked_records.mission_ids.length,
      task_contracts: input.context.linked_records.task_contract_ids.length,
      assignments: input.context.linked_records.assignment_ids.length,
      decisions: input.context.linked_records.decision_ids.length,
      evidence_refs: input.context.linked_records.evidence_refs.length,
    },
  };
  snapshots().unshift(snapshot);
  savePMAgentSnapshot(snapshot);
  return snapshot;
}

export function listPMAgentSnapshots(input: {
  runId?: string;
  goalId?: string;
  limit?: number;
} = {}): PMAgentSnapshot[] {
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 200);
  const persisted = listPersistedPMAgentSnapshots(input);
  if (persisted) return persisted;
  return snapshots()
    .filter((snapshot) => !input.runId || snapshot.run_id === input.runId)
    .filter((snapshot) => !input.goalId || snapshot.goal_id === input.goalId)
    .slice(0, limit);
}
