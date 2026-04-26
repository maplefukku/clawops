import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  getLocalStoreDatabase,
  localStore,
  type SQLiteDatabase,
} from "@/lib/local-store";
import type {
  PMAgentApprovalDraft,
  PMAgentLinkedRecords,
  PMAgentLoopStep,
  PMAgentRunStatus,
  PMAgentSnapshot,
  PMAgentTrace,
  PMAgentVectorMemoryRecord,
} from "@/lib/pm-agent/types";
import type { Approval } from "@/types/entities";

type PMAgentPersistenceState = {
  sequences: Record<string, number>;
  traces: PMAgentTrace[];
  snapshots: PMAgentSnapshot[];
  vector_memories: PMAgentVectorMemoryRecord[];
  approval_drafts: PMAgentApprovalDraft[];
  approvals: Approval[];
};

type Row = Record<string, unknown>;

type DbResult<T> =
  | { available: true; value: T }
  | { available: false };

const SCHEMA_VERSION = 1;

const globalForPMAgentPersistence = globalThis as typeof globalThis & {
  __pmAgentPersistenceState?: PMAgentPersistenceState;
};

function emptyState(): PMAgentPersistenceState {
  return {
    sequences: {},
    traces: [],
    snapshots: [],
    vector_memories: [],
    approval_drafts: [],
    approvals: [],
  };
}

function nowIso(): string {
  return new Date().toISOString();
}

function json(value: unknown): string {
  return JSON.stringify(value ?? null);
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string" || value.length === 0) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLocalStoreUnavailable(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";

  return (
    message.includes("node:sqlite") ||
    message.includes("require is not defined") ||
    message.includes("expression is too dynamic") ||
    code === "ENOENT" ||
    code === "EACCES" ||
    code === "EPERM" ||
    code === "EROFS"
  );
}

function tryDb<T>(operation: (db: SQLiteDatabase) => T): DbResult<T> {
  try {
    return { available: true, value: operation(getLocalStoreDatabase()) };
  } catch (error) {
    if (isLocalStoreUnavailable(error)) return { available: false };
    throw error;
  }
}

function persistencePath(): string {
  return join(process.cwd(), ".clawops", "pm-agent-artifacts.json");
}

function readState(): PMAgentPersistenceState {
  if (globalForPMAgentPersistence.__pmAgentPersistenceState) {
    return globalForPMAgentPersistence.__pmAgentPersistenceState;
  }

  const path = persistencePath();
  if (!existsSync(path)) {
    globalForPMAgentPersistence.__pmAgentPersistenceState = emptyState();
    return globalForPMAgentPersistence.__pmAgentPersistenceState;
  }

  try {
    const parsed = JSON.parse(readFileSync(path, "utf8")) as Partial<PMAgentPersistenceState>;
    globalForPMAgentPersistence.__pmAgentPersistenceState = {
      ...emptyState(),
      ...parsed,
      sequences: parsed.sequences ?? {},
      traces: parsed.traces ?? [],
      snapshots: parsed.snapshots ?? [],
      vector_memories: parsed.vector_memories ?? [],
      approval_drafts: parsed.approval_drafts ?? [],
      approvals: parsed.approvals ?? [],
    };
  } catch {
    globalForPMAgentPersistence.__pmAgentPersistenceState = emptyState();
  }

  return globalForPMAgentPersistence.__pmAgentPersistenceState;
}

function writeState(state: PMAgentPersistenceState) {
  const path = persistencePath();
  try {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${JSON.stringify(state, null, 2)}\n`);
  } catch {
    // The JSON state is only a fallback when local SQLite is unavailable.
  }
}

function upsertById<T>(
  items: T[],
  getId: (item: T) => string,
  item: T,
): T[] {
  const id = getId(item);
  const index = items.findIndex((existing) => getId(existing) === id);
  if (index === -1) return [item, ...items];
  return items.map((existing, existingIndex) => (existingIndex === index ? item : existing));
}

function boundedLimit(input: number | undefined, fallback: number, max: number): number {
  return Math.min(Math.max(input ?? fallback, 1), max);
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function normalizeLinkedRecords(value: unknown): PMAgentLinkedRecords | null {
  if (!isRecord(value)) return null;
  const linked: PMAgentLinkedRecords = {
    goal_id: typeof value.goal_id === "string" ? value.goal_id : "",
    mission_ids: stringArray(value.mission_ids),
    requirement_ids: stringArray(value.requirement_ids),
    task_contract_ids: stringArray(value.task_contract_ids),
    assignment_ids: stringArray(value.assignment_ids),
    decision_ids: stringArray(value.decision_ids),
    deliverable_ids: stringArray(value.deliverable_ids),
    evidence_refs: stringArray(value.evidence_refs),
  };
  const hasReferences =
    linked.goal_id.length > 0 ||
    linked.mission_ids.length > 0 ||
    linked.requirement_ids.length > 0 ||
    linked.task_contract_ids.length > 0 ||
    linked.assignment_ids.length > 0 ||
    linked.decision_ids.length > 0 ||
    linked.deliverable_ids.length > 0 ||
    linked.evidence_refs.length > 0;
  return hasReferences ? linked : null;
}

function findLinkedRecords(value: unknown, depth = 0): PMAgentLinkedRecords | null {
  if (!value || typeof value !== "object" || depth > 5) return null;
  const direct = normalizeLinkedRecords(value);
  if (direct) return direct;

  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findLinkedRecords(item, depth + 1);
      if (found) return found;
    }
    return null;
  }

  const record = value as Record<string, unknown>;
  for (const item of [
    record.linked_records,
    record.context,
    record.metadata,
    record.output,
    ...Object.values(record),
  ]) {
    const found = findLinkedRecords(item, depth + 1);
    if (found) return found;
  }
  return null;
}

function linkedRecordsJson(value: unknown): string {
  return json(findLinkedRecords(value));
}

function metadataString(record: PMAgentVectorMemoryRecord, key: string): string | null {
  const value = record.metadata[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function traceStepFromRow(row: Row): PMAgentLoopStep | null {
  const payload = parseJson<PMAgentLoopStep | null>(row.payload_json, null);
  if (payload) return payload;
  if (
    typeof row.step !== "string" ||
    typeof row.status !== "string" ||
    typeof row.started_at !== "string" ||
    typeof row.ended_at !== "string" ||
    typeof row.summary !== "string"
  ) {
    return null;
  }
  return {
    step: row.step as PMAgentLoopStep["step"],
    status: row.status as PMAgentLoopStep["status"],
    started_at: row.started_at,
    ended_at: row.ended_at,
    summary: row.summary,
  };
}

function listTraceSteps(db: SQLiteDatabase, traceId: string): PMAgentLoopStep[] {
  return db
    .prepare(`
      SELECT *
      FROM pm_agent_trace_steps
      WHERE trace_id = ?
      ORDER BY step_index ASC
    `)
    .all(traceId)
    .map(traceStepFromRow)
    .filter((step): step is PMAgentLoopStep => step !== null);
}

function traceFromRow(db: SQLiteDatabase, row: Row): PMAgentTrace | null {
  const payload = parseJson<PMAgentTrace | null>(row.payload_json, null);
  const steps = listTraceSteps(db, String(row.trace_id));
  if (payload) return { ...payload, steps };
  if (
    typeof row.trace_id !== "string" ||
    typeof row.run_id !== "string" ||
    typeof row.goal_id !== "string" ||
    typeof row.intent !== "string" ||
    typeof row.started_at !== "string" ||
    typeof row.status !== "string"
  ) {
    return null;
  }
  return {
    trace_id: row.trace_id,
    run_id: row.run_id,
    goal_id: row.goal_id,
    intent: row.intent,
    action_type: typeof row.action_type === "string" ? row.action_type : null,
    started_at: row.started_at,
    ended_at: typeof row.ended_at === "string" ? row.ended_at : null,
    status: row.status as PMAgentTrace["status"],
    steps,
  };
}

function snapshotFromRow(row: Row): PMAgentSnapshot | null {
  const payload = parseJson<PMAgentSnapshot | null>(row.payload_json, null);
  if (payload) return payload;
  const linkedRecords = parseJson<PMAgentLinkedRecords | null>(
    row.linked_records_json,
    null,
  );
  if (
    !linkedRecords ||
    typeof row.snapshot_id !== "string" ||
    typeof row.run_id !== "string" ||
    typeof row.goal_id !== "string" ||
    typeof row.captured_at !== "string" ||
    typeof row.summary !== "string"
  ) {
    return null;
  }
  return {
    snapshot_id: row.snapshot_id,
    run_id: row.run_id,
    goal_id: row.goal_id,
    snapshot_type: "pm_agent_goal_context",
    captured_at: row.captured_at,
    summary: row.summary,
    linked_records: linkedRecords,
    counts: {
      missions: linkedRecords.mission_ids.length,
      task_contracts: linkedRecords.task_contract_ids.length,
      assignments: linkedRecords.assignment_ids.length,
      decisions: linkedRecords.decision_ids.length,
      evidence_refs: linkedRecords.evidence_refs.length,
    },
  };
}

function vectorMemoryFromRow(row: Row): PMAgentVectorMemoryRecord | null {
  const payload = parseJson<PMAgentVectorMemoryRecord | null>(row.payload_json, null);
  if (payload) return payload;
  if (
    typeof row.memory_id !== "string" ||
    typeof row.goal_id !== "string" ||
    typeof row.text !== "string" ||
    typeof row.created_at !== "string"
  ) {
    return null;
  }
  return {
    memory_id: row.memory_id,
    goal_id: row.goal_id,
    run_id: typeof row.run_id === "string" ? row.run_id : null,
    text: row.text,
    tokens: parseJson<string[]>(row.tokens_json, []),
    metadata: parseJson<Record<string, unknown>>(row.metadata_json, {}),
    embedding_model: "deterministic-token-index-v0",
    created_at: row.created_at,
  };
}

function upsertTraceStep(
  db: SQLiteDatabase,
  trace: PMAgentTrace,
  step: PMAgentLoopStep,
  stepIndex: number,
) {
  const ts = nowIso();
  db.prepare(`
    INSERT INTO pm_agent_trace_steps (
      trace_id, step_index, run_id, goal_id, step, status, started_at, ended_at,
      summary, linked_records_json, payload_json, created_at, updated_at,
      schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(trace_id, step_index) DO UPDATE SET
      run_id = excluded.run_id,
      goal_id = excluded.goal_id,
      step = excluded.step,
      status = excluded.status,
      started_at = excluded.started_at,
      ended_at = excluded.ended_at,
      summary = excluded.summary,
      linked_records_json = excluded.linked_records_json,
      payload_json = excluded.payload_json,
      updated_at = excluded.updated_at,
      schema_version = excluded.schema_version
  `).run(
    trace.trace_id,
    stepIndex,
    trace.run_id,
    trace.goal_id,
    step.step,
    step.status,
    step.started_at,
    step.ended_at,
    step.summary,
    linkedRecordsJson(step),
    json(step),
    ts,
    ts,
    SCHEMA_VERSION,
  );
}

function saveTraceToDb(db: SQLiteDatabase, trace: PMAgentTrace): PMAgentTrace {
  const ts = nowIso();
  db.prepare(`
    INSERT INTO pm_agent_traces (
      trace_id, run_id, goal_id, intent, action_type, started_at, ended_at,
      status, linked_records_json, payload_json, created_at, updated_at,
      schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(trace_id) DO UPDATE SET
      run_id = excluded.run_id,
      goal_id = excluded.goal_id,
      intent = excluded.intent,
      action_type = excluded.action_type,
      started_at = excluded.started_at,
      ended_at = excluded.ended_at,
      status = excluded.status,
      linked_records_json = excluded.linked_records_json,
      payload_json = excluded.payload_json,
      updated_at = excluded.updated_at,
      schema_version = excluded.schema_version
  `).run(
    trace.trace_id,
    trace.run_id,
    trace.goal_id,
    trace.intent,
    trace.action_type,
    trace.started_at,
    trace.ended_at,
    trace.status,
    linkedRecordsJson(trace),
    json(trace),
    ts,
    ts,
    SCHEMA_VERSION,
  );

  for (const [index, step] of trace.steps.entries()) {
    upsertTraceStep(db, trace, step, index);
  }
  return trace;
}

function saveSnapshotToDb(db: SQLiteDatabase, snapshot: PMAgentSnapshot): PMAgentSnapshot {
  const ts = nowIso();
  db.prepare(`
    INSERT INTO pm_agent_snapshots (
      snapshot_id, run_id, goal_id, snapshot_type, captured_at, summary,
      linked_records_json, payload_json, created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(snapshot_id) DO UPDATE SET
      run_id = excluded.run_id,
      goal_id = excluded.goal_id,
      snapshot_type = excluded.snapshot_type,
      captured_at = excluded.captured_at,
      summary = excluded.summary,
      linked_records_json = excluded.linked_records_json,
      payload_json = excluded.payload_json,
      updated_at = excluded.updated_at,
      schema_version = excluded.schema_version
  `).run(
    snapshot.snapshot_id,
    snapshot.run_id,
    snapshot.goal_id,
    snapshot.snapshot_type,
    snapshot.captured_at,
    snapshot.summary,
    linkedRecordsJson(snapshot),
    json(snapshot),
    ts,
    ts,
    SCHEMA_VERSION,
  );
  return snapshot;
}

function saveVectorMemoryToDb(
  db: SQLiteDatabase,
  record: PMAgentVectorMemoryRecord,
): PMAgentVectorMemoryRecord {
  const ts = nowIso();
  db.prepare(`
    INSERT INTO pm_agent_vector_memories (
      memory_id, run_id, goal_id, trace_id, snapshot_id, text, tokens_json,
      metadata_json, embedding_model, linked_records_json, payload_json,
      created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(memory_id) DO UPDATE SET
      run_id = excluded.run_id,
      goal_id = excluded.goal_id,
      trace_id = excluded.trace_id,
      snapshot_id = excluded.snapshot_id,
      text = excluded.text,
      tokens_json = excluded.tokens_json,
      metadata_json = excluded.metadata_json,
      embedding_model = excluded.embedding_model,
      linked_records_json = excluded.linked_records_json,
      payload_json = excluded.payload_json,
      updated_at = excluded.updated_at,
      schema_version = excluded.schema_version
  `).run(
    record.memory_id,
    record.run_id,
    record.goal_id,
    metadataString(record, "trace_id"),
    metadataString(record, "snapshot_id"),
    record.text,
    json(record.tokens),
    json(record.metadata),
    record.embedding_model,
    linkedRecordsJson(record),
    json(record),
    record.created_at,
    ts,
    SCHEMA_VERSION,
  );
  return record;
}

function saveTraceToFallback(trace: PMAgentTrace): PMAgentTrace {
  const state = readState();
  state.traces = upsertById(state.traces, (item) => item.trace_id, trace);
  writeState(state);
  return trace;
}

function saveSnapshotToFallback(snapshot: PMAgentSnapshot): PMAgentSnapshot {
  const state = readState();
  state.snapshots = upsertById(
    state.snapshots,
    (item) => item.snapshot_id,
    snapshot,
  );
  writeState(state);
  return snapshot;
}

function saveVectorMemoryToFallback(
  record: PMAgentVectorMemoryRecord,
): PMAgentVectorMemoryRecord {
  const state = readState();
  state.vector_memories = upsertById(
    state.vector_memories,
    (item) => item.memory_id,
    record,
  );
  writeState(state);
  return record;
}

export function safePMAgentIdPart(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 64) || "unknown";
}

export function nextPMAgentId(prefix: string, goalId: string): string {
  const state = readState();
  const safeGoal = safePMAgentIdPart(goalId);
  const key = `${prefix}:${safeGoal}`;
  const nextSequence = (state.sequences[key] ?? 0) + 1;
  state.sequences[key] = nextSequence;
  writeState(state);
  return `${prefix}_${safeGoal}_${nextSequence.toString().padStart(4, "0")}_${randomUUID().slice(0, 8)}`;
}

export function savePMAgentTrace(trace: PMAgentTrace): PMAgentTrace {
  const saved = tryDb((db) => saveTraceToDb(db, trace));
  return saved.available ? saved.value : saveTraceToFallback(trace);
}

export function getPMAgentTrace(traceId: string): PMAgentTrace | null {
  const found = tryDb((db) => {
    const row = db
      .prepare("SELECT * FROM pm_agent_traces WHERE trace_id = ? LIMIT 1")
      .get(traceId);
    return row ? traceFromRow(db, row) : null;
  });
  if (found.available) return found.value;
  return readState().traces.find((trace) => trace.trace_id === traceId) ?? null;
}

export function updatePMAgentTraceStatus(
  traceId: string,
  status: PMAgentRunStatus,
): PMAgentTrace | null {
  const updated = tryDb((db) => {
    const row = db
      .prepare("SELECT * FROM pm_agent_traces WHERE trace_id = ? LIMIT 1")
      .get(traceId);
    const trace = row ? traceFromRow(db, row) : null;
    if (!trace) return null;
    return saveTraceToDb(db, {
      ...trace,
      status,
      ended_at: nowIso(),
    });
  });
  if (updated.available) return updated.value;

  const state = readState();
  const trace = state.traces.find((item) => item.trace_id === traceId);
  if (!trace) return null;
  const next: PMAgentTrace = {
    ...trace,
    status,
    ended_at: nowIso(),
  };
  state.traces = upsertById(state.traces, (item) => item.trace_id, next);
  writeState(state);
  return next;
}

export function listPersistedPMAgentTraces(input: {
  runId?: string;
  goalId?: string;
  limit?: number;
} = {}): PMAgentTrace[] {
  const persisted = tryDb((db) => {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (input.runId) {
      clauses.push("run_id = ?");
      params.push(input.runId);
    }
    if (input.goalId) {
      clauses.push("goal_id = ?");
      params.push(input.goalId);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = db
      .prepare(`
        SELECT *
        FROM pm_agent_traces
        ${where}
        ORDER BY started_at DESC, created_at DESC
        LIMIT ?
      `)
      .all(...params, boundedLimit(input.limit, 50, 200));
    return rows
      .map((row) => traceFromRow(db, row))
      .filter((trace): trace is PMAgentTrace => trace !== null);
  });
  if (persisted.available) return persisted.value;

  const limit = boundedLimit(input.limit, 50, 200);
  return readState().traces
    .filter((trace) => !input.runId || trace.run_id === input.runId)
    .filter((trace) => !input.goalId || trace.goal_id === input.goalId)
    .slice(0, limit);
}

export function savePMAgentSnapshot(snapshot: PMAgentSnapshot): PMAgentSnapshot {
  const saved = tryDb((db) => saveSnapshotToDb(db, snapshot));
  return saved.available ? saved.value : saveSnapshotToFallback(snapshot);
}

export function listPersistedPMAgentSnapshots(input: {
  runId?: string;
  goalId?: string;
  limit?: number;
} = {}): PMAgentSnapshot[] {
  const persisted = tryDb((db) => {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (input.runId) {
      clauses.push("run_id = ?");
      params.push(input.runId);
    }
    if (input.goalId) {
      clauses.push("goal_id = ?");
      params.push(input.goalId);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = db
      .prepare(`
        SELECT *
        FROM pm_agent_snapshots
        ${where}
        ORDER BY captured_at DESC, created_at DESC
        LIMIT ?
      `)
      .all(...params, boundedLimit(input.limit, 50, 200));
    return rows
      .map(snapshotFromRow)
      .filter((snapshot): snapshot is PMAgentSnapshot => snapshot !== null);
  });
  if (persisted.available) return persisted.value;

  const limit = boundedLimit(input.limit, 50, 200);
  return readState().snapshots
    .filter((snapshot) => !input.runId || snapshot.run_id === input.runId)
    .filter((snapshot) => !input.goalId || snapshot.goal_id === input.goalId)
    .slice(0, limit);
}

export function savePMAgentVectorMemory(
  record: PMAgentVectorMemoryRecord,
): PMAgentVectorMemoryRecord {
  const saved = tryDb((db) => saveVectorMemoryToDb(db, record));
  return saved.available ? saved.value : saveVectorMemoryToFallback(record);
}

export function listPersistedPMAgentVectorMemories(input: {
  goalId?: string;
  runId?: string;
  limit?: number;
} = {}): PMAgentVectorMemoryRecord[] {
  const persisted = tryDb((db) => {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (input.runId) {
      clauses.push("run_id = ?");
      params.push(input.runId);
    }
    if (input.goalId) {
      clauses.push("goal_id = ?");
      params.push(input.goalId);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = db
      .prepare(`
        SELECT *
        FROM pm_agent_vector_memories
        ${where}
        ORDER BY created_at DESC
        LIMIT ?
      `)
      .all(...params, boundedLimit(input.limit, 50, 500));
    return rows
      .map(vectorMemoryFromRow)
      .filter((record): record is PMAgentVectorMemoryRecord => record !== null);
  });
  if (persisted.available) return persisted.value;

  const limit = boundedLimit(input.limit, 50, 500);
  return readState().vector_memories
    .filter((record) => !input.runId || record.run_id === input.runId)
    .filter((record) => !input.goalId || record.goal_id === input.goalId)
    .slice(0, limit);
}

export function savePMAgentApprovalDraft(
  draft: PMAgentApprovalDraft,
): PMAgentApprovalDraft {
  const state = readState();
  state.approval_drafts = upsertById(
    state.approval_drafts,
    (item) => item.draft_id,
    draft,
  );
  writeState(state);
  return draft;
}

export function savePMAgentApproval(approval: Approval): Approval {
  const saved = tryDb(() => localStore.upsertApproval(approval));
  const persisted = saved.available ? saved.value : approval;
  const state = readState();
  state.approvals = upsertById(
    state.approvals,
    (item) => item.approval_id,
    persisted,
  );
  writeState(state);
  return persisted;
}

export function listPMAgentApprovals(): Approval[] {
  return readState().approvals.slice();
}
