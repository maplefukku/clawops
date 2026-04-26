import { createHash, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import {
  agents as seedAgents,
  auditLogRecords as seedAuditLogRecords,
  approvals as seedApprovals,
  buildHealth,
  claims as seedClaims,
  correlationEdges as seedCorrelationEdges,
  events as seedEvents,
  evidenceRecords as seedEvidenceRecords,
  policyDecisions as seedPolicyDecisions,
  runs as seedRuns,
} from "@/lib/fixtures/seed";
import { buildGovernancePolicy } from "@/lib/governance";
import {
  mockChatReply,
  pmState,
  type ChatMessage,
  type FounderInboxItem,
  type InboxDecisionAction,
  type Mission,
  type PMHealth,
  type PMState,
} from "@/lib/mock-pm-state";
import {
  applyCreatePMOSGoal,
  applyPatchPMOSAutonomy,
  applyPatchPMOSGoal,
  applyPlanPMOSGoal,
  applyRefinePMOSRequirements,
  clonePMOSState,
  getPMOSAssignmentDashboard,
  getPMOSAssignmentDetail,
  getPMOSAutonomyLedger,
  getPMOSGoalAutonomy,
  getPMOSGoalCommandState,
  getPMOSOrgDelegation,
  getPMOSOrgHealth,
  getPMOSSubPMProposals,
  listPMOSAssignments,
  listPMOSGoals,
  pmOsInitialState,
  type PMOSAssignmentFilters,
  type PMOSAutonomyPatchInput,
  type PMOSGoalCreateInput,
  type PMOSGoalPatchInput,
  type PMOSPlanInput,
  type PMOSRefineRequirementsInput,
  type PMOSState,
} from "@/lib/mock-pm-os-state";
import type {
  Agent,
  Approval,
  AuditLogRecord,
  Claim,
  CorrelationEdge,
  Event,
  EvidenceRecord,
  Health,
  PolicyDecisionRecord,
  Run,
} from "@/types/entities";

const SCHEMA_VERSION = 1;
const SEED_KEY = "seed.pm_os_inbox.v2";
const PM_OS_STATE_KEY = "pm_os_state.v1";

export type SQLiteStatement = {
  all(...params: unknown[]): Record<string, unknown>[];
  get(...params: unknown[]): Record<string, unknown> | undefined;
  run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
};

export type SQLiteDatabase = {
  exec(sql: string): void;
  prepare(sql: string): SQLiteStatement;
  close(): void;
};

type DatabaseSyncCtor = new (
  location: string,
  options?: { open?: boolean },
) => SQLiteDatabase;

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

type SessionRow = {
  session_id: string;
  started_at: string;
  ended_at: string | null;
  runs_count: number;
};

type InboxDecisionInput = {
  selectedOptionId: InboxDecisionAction | null;
  reason?: string;
  actor?: string;
  idempotencyKey?: string;
};

type ApprovalDecisionInput = {
  decision: "approve" | "deny";
  actor: string;
  reason?: string;
  idempotencyKey?: string;
};

const INBOX_DECISION_ACTIONS = new Set<InboxDecisionAction>([
  "approve_once",
  "deny",
  "ask_pm_to_replan",
  "delegate_to_human",
  "pause_goal",
]);

let sqlite: SQLiteDatabase | null = null;
let initialized = false;
let databaseSyncCtor: DatabaseSyncCtor | null = null;

export function getLocalStorePaths() {
  const base = process.env.OC_CONTROL_TOWER_HOME || join(homedir(), ".oc-control-tower");
  return {
    base,
    dbPath: join(base, "control_tower.sqlite"),
    evidenceDir: join(base, "evidence"),
  };
}

function nowIso(): string {
  return new Date().toISOString();
}

function hashText(value: string): string {
  return createHash("sha256").update(value).digest("hex");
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

function normalizeInboxAction(
  value: unknown,
  fallback: InboxDecisionAction = "ask_pm_to_replan",
): InboxDecisionAction {
  return typeof value === "string" && INBOX_DECISION_ACTIONS.has(value as InboxDecisionAction)
    ? (value as InboxDecisionAction)
    : fallback;
}

function boolToInt(value: boolean): number {
  return value ? 1 : 0;
}

function intToBool(value: unknown): boolean {
  return Number(value) === 1;
}

function ageSeconds(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return null;
  return Math.max(0, Math.round((Date.now() - time) / 1000));
}

function uniqueStrings(values: Array<string | null | undefined>): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  );
}

function approvalEvidenceRefs(approval: Approval): string[] {
  const refs = uniqueStrings(approval.evidence_refs ?? []);
  return refs.length > 0 ? refs : [`approval:${approval.approval_id}`];
}

function loadDatabaseSync(): DatabaseSyncCtor {
  if (databaseSyncCtor) return databaseSyncCtor;
  const moduleName = ["node", "sqlite"].join(":");
  const sqliteModule = (process as typeof process & {
    getBuiltinModule?: (id: string) => unknown;
  }).getBuiltinModule?.(moduleName);
  if (!sqliteModule) {
    throw new Error("node:sqlite is not available in this Node.js runtime.");
  }
  databaseSyncCtor = (sqliteModule as { DatabaseSync: DatabaseSyncCtor }).DatabaseSync;
  return databaseSyncCtor;
}

function openDatabase(): SQLiteDatabase {
  if (sqlite) return sqlite;
  const paths = getLocalStorePaths();
  mkdirSync(paths.base, { recursive: true });
  mkdirSync(paths.evidenceDir, { recursive: true });
  const DatabaseSync = loadDatabaseSync();
  sqlite = new DatabaseSync(paths.dbPath);
  sqlite.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
  `);
  return sqlite;
}

function getDatabase(): SQLiteDatabase {
  const db = openDatabase();
  if (!initialized) {
    migrate(db);
    seed(db);
    initialized = true;
  }
  return db;
}

export function getLocalStoreDatabase(): SQLiteDatabase {
  return getDatabase();
}

function migrate(db: SQLiteDatabase) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_state (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agents (
      agent_id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL,
      owner_ref_json TEXT NOT NULL,
      risk_tier TEXT NOT NULL,
      status TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      session_id TEXT PRIMARY KEY,
      agent_id TEXT NOT NULL,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      runs_count INTEGER NOT NULL,
      payload_json TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS runs (
      run_id TEXT PRIMARY KEY,
      task_id TEXT,
      agent_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      status TEXT NOT NULL,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      risk_tier TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      event_id TEXT PRIMARY KEY,
      run_id TEXT NOT NULL,
      agent_id TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      status TEXT NOT NULL,
      occurred_at TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS approvals (
      approval_id TEXT PRIMARY KEY,
      event_id TEXT,
      run_id TEXT,
      agent_id TEXT NOT NULL,
      status TEXT NOT NULL,
      requested_at TEXT NOT NULL,
      decided_at TEXT,
      payload_json TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS policy_decisions (
      policy_decision_id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL,
      agent_id TEXT NOT NULL,
      decision TEXT NOT NULL,
      decided_at TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS correlation_edges (
      correlation_edge_id TEXT PRIMARY KEY,
      from_type TEXT NOT NULL,
      from_id TEXT NOT NULL,
      to_type TEXT NOT NULL,
      to_id TEXT NOT NULL,
      edge_type TEXT NOT NULL,
      confidence TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS claims (
      claim_id TEXT PRIMARY KEY,
      claim_type TEXT NOT NULL,
      subject_type TEXT NOT NULL,
      subject_id TEXT NOT NULL,
      predicate TEXT NOT NULL,
      confidence TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS missions (
      mission_id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      outcome TEXT NOT NULL,
      priority TEXT NOT NULL,
      state TEXT NOT NULL,
      blocker_json TEXT,
      owner_ref_json TEXT NOT NULL,
      agents_json TEXT NOT NULL,
      plan_json TEXT NOT NULL,
      next_checkpoint_at TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS objectives (
      objective_id TEXT PRIMARY KEY,
      parent_objective_id TEXT,
      mission_id TEXT,
      title TEXT NOT NULL,
      description_redacted TEXT NOT NULL,
      owner_ref_json TEXT NOT NULL,
      created_by_actor_id TEXT NOT NULL,
      status TEXT NOT NULL,
      priority TEXT NOT NULL,
      risk_tier TEXT NOT NULL,
      source_kind TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inbox_items (
      inbox_item_id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      why_human_needed TEXT NOT NULL,
      pm_recommendation_json TEXT,
      risk TEXT NOT NULL,
      confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      due_at TEXT,
      if_ignored TEXT,
      status TEXT NOT NULL,
      blocks_json TEXT NOT NULL,
      mission_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      decided_at TEXT,
      source_confidence TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inbox_item_options (
      option_id TEXT NOT NULL,
      inbox_item_id TEXT NOT NULL,
      label TEXT NOT NULL,
      expected_effect TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL,
      PRIMARY KEY (inbox_item_id, option_id)
    );

    CREATE TABLE IF NOT EXISTS pm_messages (
      message_id TEXT PRIMARY KEY,
      role TEXT NOT NULL,
      text TEXT NOT NULL,
      context_used_json TEXT NOT NULL,
      draft_actions_json TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assignments (
      assignment_id TEXT PRIMARY KEY,
      mission_id TEXT,
      objective_id TEXT,
      inbox_item_id TEXT,
      agent_id TEXT,
      owner_ref_json TEXT NOT NULL,
      title TEXT NOT NULL,
      status TEXT NOT NULL,
      due_at TEXT,
      depends_on_json TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS source_records (
      source_record_id TEXT PRIMARY KEY,
      source_kind TEXT NOT NULL,
      source_ref TEXT NOT NULL,
      observed_at TEXT NOT NULL,
      redaction_status TEXT NOT NULL,
      payload_hash TEXT NOT NULL,
      redacted_payload TEXT NOT NULL,
      raw_path TEXT,
      retention_class TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS evidence_records (
      evidence_id TEXT PRIMARY KEY,
      source_record_id TEXT NOT NULL,
      run_id TEXT,
      event_id TEXT,
      action_name TEXT NOT NULL,
      captured_at TEXT NOT NULL,
      redaction_status TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS evidence_refs (
      evidence_ref_id TEXT PRIMARY KEY,
      subject_type TEXT NOT NULL,
      subject_id TEXT NOT NULL,
      source_kind TEXT NOT NULL,
      source_record_id TEXT NOT NULL,
      title TEXT NOT NULL,
      redaction_status TEXT NOT NULL,
      redacted_payload TEXT NOT NULL,
      payload_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS approval_decisions (
      decision_id TEXT PRIMARY KEY,
      approval_id TEXT,
      inbox_item_id TEXT,
      decision TEXT NOT NULL,
      selected_option_id TEXT,
      reason TEXT,
      decided_by_actor_id TEXT NOT NULL,
      decided_at TEXT NOT NULL,
      idempotency_key TEXT,
      constraints_json TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      source_confidence TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS precedents (
      precedent_id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      decision_ref TEXT NOT NULL,
      applies_to_json TEXT NOT NULL,
      risk_tier TEXT NOT NULL,
      confidence TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      audit_id TEXT PRIMARY KEY,
      occurred_at TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      actor_mode TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      outcome TEXT NOT NULL,
      policy_version TEXT NOT NULL,
      reason TEXT NOT NULL,
      redaction_applied INTEGER NOT NULL,
      request_id TEXT NOT NULL,
      evidence_refs_json TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pm_agent_traces (
      trace_id TEXT PRIMARY KEY,
      run_id TEXT NOT NULL,
      goal_id TEXT NOT NULL,
      intent TEXT NOT NULL,
      action_type TEXT,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      status TEXT NOT NULL,
      linked_records_json TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pm_agent_trace_steps (
      trace_id TEXT NOT NULL,
      step_index INTEGER NOT NULL,
      run_id TEXT NOT NULL,
      goal_id TEXT NOT NULL,
      step TEXT NOT NULL,
      status TEXT NOT NULL,
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL,
      summary TEXT NOT NULL,
      linked_records_json TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL,
      PRIMARY KEY (trace_id, step_index)
    );

    CREATE TABLE IF NOT EXISTS pm_agent_snapshots (
      snapshot_id TEXT PRIMARY KEY,
      run_id TEXT NOT NULL,
      goal_id TEXT NOT NULL,
      snapshot_type TEXT NOT NULL,
      captured_at TEXT NOT NULL,
      summary TEXT NOT NULL,
      linked_records_json TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pm_agent_vector_memories (
      memory_id TEXT PRIMARY KEY,
      run_id TEXT,
      goal_id TEXT NOT NULL,
      trace_id TEXT,
      snapshot_id TEXT,
      text TEXT NOT NULL,
      tokens_json TEXT NOT NULL,
      metadata_json TEXT NOT NULL,
      embedding_model TEXT NOT NULL,
      linked_records_json TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      schema_version INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_runs_agent_id ON runs(agent_id);
    CREATE INDEX IF NOT EXISTS idx_events_run_id ON events(run_id);
    CREATE INDEX IF NOT EXISTS idx_approvals_status ON approvals(status);
    CREATE INDEX IF NOT EXISTS idx_claims_subject ON claims(subject_type, subject_id);
    CREATE INDEX IF NOT EXISTS idx_pm_messages_created_at ON pm_messages(created_at);
    CREATE INDEX IF NOT EXISTS idx_assignments_mission_id ON assignments(mission_id);
    CREATE INDEX IF NOT EXISTS idx_evidence_records_source ON evidence_records(source_record_id);
    CREATE INDEX IF NOT EXISTS idx_evidence_refs_subject ON evidence_refs(subject_type, subject_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_traces_goal_id ON pm_agent_traces(goal_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_traces_run_id ON pm_agent_traces(run_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_traces_trace_id ON pm_agent_traces(trace_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_trace_steps_goal_id ON pm_agent_trace_steps(goal_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_trace_steps_run_id ON pm_agent_trace_steps(run_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_trace_steps_trace_id ON pm_agent_trace_steps(trace_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_snapshots_goal_id ON pm_agent_snapshots(goal_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_snapshots_run_id ON pm_agent_snapshots(run_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_snapshots_snapshot_id ON pm_agent_snapshots(snapshot_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_vector_memories_goal_id ON pm_agent_vector_memories(goal_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_vector_memories_run_id ON pm_agent_vector_memories(run_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_vector_memories_trace_id ON pm_agent_vector_memories(trace_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_vector_memories_snapshot_id ON pm_agent_vector_memories(snapshot_id);
    CREATE INDEX IF NOT EXISTS idx_pm_agent_vector_memories_memory_id ON pm_agent_vector_memories(memory_id);
  `);

  db.exec(`
    UPDATE inbox_items SET type = 'decision' WHERE type = 'require_decision';
    UPDATE inbox_items SET type = 'human_task' WHERE type = 'do';
    UPDATE inbox_items SET type = 'blocked' WHERE type = 'waiting_on_pm';
    UPDATE inbox_items SET type = 'approval' WHERE type = 'done';
  `);

  db.prepare(
    "INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)",
  ).run(SCHEMA_VERSION, nowIso());
}

function seed(db: SQLiteDatabase) {
  const seeded = db.prepare("SELECT value_json FROM app_state WHERE key = ?").get(SEED_KEY);
  if (seeded) return;

  db.exec("BEGIN IMMEDIATE");
  try {
    seedAppState(db);
    seedAdvancedData(db);
    seedFounderData(db);
    seedPrecedents(db);
    setAppState(db, SEED_KEY, { seeded_at: nowIso(), schema_version: SCHEMA_VERSION });
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function setAppState(db: SQLiteDatabase, key: string, value: unknown) {
  const ts = nowIso();
  db.prepare(`
    INSERT INTO app_state (key, value_json, created_at, updated_at, schema_version)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value_json = excluded.value_json,
      updated_at = excluded.updated_at,
      schema_version = excluded.schema_version
  `).run(key, json(value), ts, ts, SCHEMA_VERSION);
}

function getAppState<T>(db: SQLiteDatabase, key: string, fallback: T): T {
  const row = db.prepare("SELECT value_json FROM app_state WHERE key = ?").get(key);
  return parseJson<T>(row?.value_json, fallback);
}

function getPMOSState(db: SQLiteDatabase): PMOSState {
  return clonePMOSState(getAppState<PMOSState>(db, PM_OS_STATE_KEY, pmOsInitialState));
}

function setPMOSState(db: SQLiteDatabase, state: PMOSState) {
  setAppState(db, PM_OS_STATE_KEY, state);
}

function seedAppState(db: SQLiteDatabase) {
  setAppState(db, "pm_health", pmState.pmHealth);
  setAppState(db, "pm_briefing", pmState.briefing);
  setAppState(db, "goals", pmState.goals);
  setAppState(db, "requirements", pmState.requirements);
  setAppState(db, "task_contracts", pmState.taskContracts);
  setAppState(db, "operational_assignments", pmState.assignments);
  setAppState(db, "review_contracts", pmState.reviewContracts);
  setAppState(db, "review_results", pmState.reviewResults);
  setAppState(db, "founder_agents", pmState.agents);
  setAppState(db, "running_without_you", pmState.runningWithoutYou);
  setAppState(db, "org_intelligence", pmState.org);
}

function seedAdvancedData(db: SQLiteDatabase) {
  for (const agent of seedAgents) insertAgent(db, agent);
  for (const agent of seedAgents) {
    for (const session of buildSeedSessions(agent)) insertSession(db, agent.agent_id, session);
  }
  for (const run of seedRuns) insertRun(db, run);
  for (const event of seedEvents) insertEvent(db, event);
  for (const approval of seedApprovals) insertApproval(db, approval);
  for (const edge of seedCorrelationEdges) insertCorrelationEdge(db, edge);
  for (const claim of seedClaims) insertClaim(db, claim);
  for (const decision of seedPolicyDecisions) insertPolicyDecision(db, decision);
  for (const evidence of seedEvidenceRecords) insertEvidenceRecord(db, evidence);
  for (const audit of seedAuditLogRecords) insertAuditLogRecord(db, audit);

  for (const approval of seedApprovals.filter((item) => item.status !== "pending")) {
    insertApprovalDecision(db, {
      decisionId: `decision_${approval.approval_id}`,
      approvalId: approval.approval_id,
      inboxItemId: null,
      decision: approval.status === "denied" ? "deny" : "approve",
      selectedOptionId: null,
      reason: approval.policy_reason,
      actor: approval.decided_by_actor_id ?? "operator",
      decidedAt: approval.decided_at ?? nowIso(),
      idempotencyKey: `seed:${approval.approval_id}`,
      constraints: {},
      evidenceRefs: [`approval:${approval.approval_id}`],
    });
  }
}

function seedFounderData(db: SQLiteDatabase) {
  for (const mission of pmState.missions) {
    insertMission(db, mission);
    insertObjectiveForMission(db, mission);
    insertAssignmentsForMission(db, mission);
  }

  for (const item of pmState.inbox) {
    insertInboxItem(db, item);
    for (const ref of item.evidence_refs) {
      insertEvidenceRef(db, {
        evidenceRefId: ref,
        subjectType: "inbox_item",
        subjectId: item.id,
        title: ref.replace(/-/g, " "),
        sourceKind: "seed_redacted_preview",
        redactionStatus: item.confidence === "exact" ? "clean" : "redacted",
        redactedPayload: buildEvidencePreviewText(item, ref),
        sourceConfidence: item.confidence,
      });
    }
    if (item.status === "done" && item.decided_at) {
      insertApprovalDecision(db, {
        decisionId: `decision_${item.id}`,
        approvalId: null,
        inboxItemId: item.id,
        decision: "approve",
        selectedOptionId: item.pm_recommendation?.option_id ?? null,
        reason: "seeded completed founder inbox item",
        actor: "founder",
        decidedAt: item.decided_at,
        idempotencyKey: `seed:${item.id}`,
        constraints: {},
        evidenceRefs: item.evidence_refs,
      });
    }
  }

  for (const message of pmState.chatTranscript) insertPMMessage(db, message);

  for (const event of seedEvents) {
    for (let i = 0; i < event.evidence_count; i += 1) {
      insertEvidenceRef(db, {
        evidenceRefId: `${event.event_id}:evidence:${i + 1}`,
        subjectType: "event",
        subjectId: event.event_id,
        title: `${event.action_name} の証跡 ${i + 1}`,
        sourceKind: "gateway_event",
        redactionStatus: event.redaction_status,
        redactedPayload: `${event.summary}\n\nペイロードのプレビューはローカルポリシーにより秘匿されています。`,
        sourceConfidence: event.policy_decision ? "derived" : "exact",
      });
    }
  }

  for (const claim of seedClaims) {
    for (let i = 0; i < claim.evidence_count; i += 1) {
      insertEvidenceRef(db, {
        evidenceRefId: `${claim.claim_id}:evidence:${i + 1}`,
        subjectType: "claim",
        subjectId: claim.claim_id,
        title: `${claim.predicate} の裏付け ${i + 1}`,
        sourceKind: "derived_claim",
        redactionStatus: "redacted",
        redactedPayload: `${claim.object_text}\n\n${claim.derived_by} により導出されました。`,
        sourceConfidence: claim.confidence,
      });
    }
  }
}

function seedPrecedents(db: SQLiteDatabase) {
  const ts = nowIso();
  const precedents = [
    {
      precedent_id: "precedent_pricing_founder_decision",
      title: "料金戦略の変更は創業者が判断する",
      summary:
        "料金判断が公開作業をブロックする場合、PMは選択肢を推奨できますが、最終的な創業者判断を正として保存します。",
      decision_ref: "inbox-001",
      applies_to: ["pricing", "launch", "human_decision"],
      risk_tier: "red",
      confidence: "derived",
      evidence_refs: ["competitor-pricing-scan-2025-04-24", "qa-pricing-audit-001"],
    },
    {
      precedent_id: "precedent_prod_deploy_human_approval",
      title: "本番デプロイには明示的な承認が必要",
      summary:
        "外部副作用を伴うデプロイ操作には、保存済みの承認判断と監査記録が必要です。",
      decision_ref: "appr_006",
      applies_to: ["deploy", "production", "approval"],
      risk_tier: "red",
      confidence: "exact",
      evidence_refs: ["approval:appr_006"],
    },
  ];

  for (const precedent of precedents) {
    db.prepare(`
      INSERT OR IGNORE INTO precedents (
        precedent_id, title, summary, decision_ref, applies_to_json, risk_tier,
        confidence, evidence_refs_json, created_at, updated_at, schema_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      precedent.precedent_id,
      precedent.title,
      precedent.summary,
      precedent.decision_ref,
      json(precedent.applies_to),
      precedent.risk_tier,
      precedent.confidence,
      json(precedent.evidence_refs),
      ts,
      ts,
      SCHEMA_VERSION,
    );
  }
}

function buildSeedSessions(agent: Agent): SessionRow[] {
  return Array.from({ length: Math.min(agent.sessions_count, 8) }, (_, i) => ({
    session_id: `sess_${agent.agent_id}_${i}`,
    started_at: new Date(Date.now() - (i + 1) * 3_600_000).toISOString(),
    ended_at:
      i === 0
        ? null
        : new Date(Date.now() - (i + 1) * 3_600_000 + 600_000).toISOString(),
    runs_count: Math.max(1, Math.floor((agent.runs_count / 10) * (i + 1))),
  }));
}

function insertAgent(db: SQLiteDatabase, agent: Agent) {
  const ts = nowIso();
  db.prepare(`
    INSERT OR IGNORE INTO agents (
      agent_id, display_name, role, owner_ref_json, risk_tier, status, payload_json,
      source_confidence, evidence_refs_json, created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    agent.agent_id,
    agent.display_name,
    agent.role,
    json({
      owner_type: agent.owner ? "control_tower_user" : "unknown",
      owner_id: agent.owner,
      display_name: agent.owner,
      source_kind: "seed",
      confidence: agent.owner ? "derived" : "unknown",
    }),
    agent.risk_tier,
    agent.status,
    json(agent),
    "derived",
    json([]),
    ts,
    ts,
    SCHEMA_VERSION,
  );
}

function insertSession(db: SQLiteDatabase, agentId: string, session: SessionRow) {
  const ts = nowIso();
  db.prepare(`
    INSERT OR IGNORE INTO sessions (
      session_id, agent_id, started_at, ended_at, runs_count, payload_json,
      source_confidence, evidence_refs_json, created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    session.session_id,
    agentId,
    session.started_at,
    session.ended_at,
    session.runs_count,
    json(session),
    "derived",
    json([]),
    ts,
    ts,
    SCHEMA_VERSION,
  );
}

function insertRun(db: SQLiteDatabase, run: Run) {
  const ts = nowIso();
  db.prepare(`
    INSERT OR IGNORE INTO runs (
      run_id, task_id, agent_id, session_id, status, started_at, ended_at, risk_tier,
      payload_json, source_confidence, evidence_refs_json, created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    run.run_id,
    run.task_id,
    run.agent_id,
    run.session_id,
    run.status,
    run.started_at,
    run.ended_at,
    run.risk_tier,
    json(run),
    run.correlation_confidence,
    json([]),
    ts,
    ts,
    SCHEMA_VERSION,
  );
}

function insertEvent(db: SQLiteDatabase, event: Event) {
  const ts = nowIso();
  db.prepare(`
    INSERT OR IGNORE INTO events (
      event_id, run_id, agent_id, actor_id, event_type, status, occurred_at,
      payload_json, source_confidence, evidence_refs_json, created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    event.event_id,
    event.run_id,
    event.agent_id,
    event.actor_id,
    event.event_type,
    event.status,
    event.occurred_at,
    json(event),
    event.policy_decision ? "derived" : "exact",
    json(Array.from({ length: event.evidence_count }, (_, i) => `${event.event_id}:evidence:${i + 1}`)),
    ts,
    ts,
    SCHEMA_VERSION,
  );
}

function insertApproval(db: SQLiteDatabase, approval: Approval) {
  const ts = nowIso();
  db.prepare(`
    INSERT OR IGNORE INTO approvals (
      approval_id, event_id, run_id, agent_id, status, requested_at, decided_at,
      payload_json, source_confidence, evidence_refs_json, created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    approval.approval_id,
    approval.event_id,
    approval.run_id,
    approval.agent_id,
    approval.status,
    approval.requested_at,
    approval.decided_at,
    json(approval),
    approval.critical_relationship_confidence,
    json(approvalEvidenceRefs(approval)),
    ts,
    ts,
    SCHEMA_VERSION,
  );
}

function updateApproval(db: SQLiteDatabase, approval: Approval, updatedAt: string) {
  db.prepare(`
    UPDATE approvals
    SET
      event_id = ?,
      run_id = ?,
      agent_id = ?,
      status = ?,
      requested_at = ?,
      decided_at = ?,
      payload_json = ?,
      source_confidence = ?,
      evidence_refs_json = ?,
      updated_at = ?,
      schema_version = ?
    WHERE approval_id = ?
  `).run(
    approval.event_id,
    approval.run_id,
    approval.agent_id,
    approval.status,
    approval.requested_at,
    approval.decided_at,
    json(approval),
    approval.critical_relationship_confidence,
    json(approvalEvidenceRefs(approval)),
    updatedAt,
    SCHEMA_VERSION,
    approval.approval_id,
  );
}

function upsertApprovalRecord(db: SQLiteDatabase, approval: Approval): Approval {
  const row = db.prepare(
    "SELECT payload_json FROM approvals WHERE approval_id = ?",
  ).get(approval.approval_id);
  const existing = parseJson<Approval | null>(row?.payload_json, null);

  if (!existing) {
    insertApproval(db, approval);
    updatePMHealthSync(db, approval.requested_at);
    return approval;
  }

  const illicitPMAgentDecision =
    existing.requested_by_actor_id === "pm-agent" &&
    existing.decided_by_actor_id === "pm-agent";

  if (existing.status !== "pending" && !illicitPMAgentDecision) {
    return existing;
  }

  const updatedAt = nowIso();
  const next: Approval = {
    ...existing,
    ...approval,
    status: "pending",
    requested_at: existing.requested_at,
    decided_by_actor_id: null,
    decided_at: null,
    approver_ref: null,
    pm_agent_metadata:
      approval.pm_agent_metadata && existing.pm_agent_metadata
        ? {
            ...approval.pm_agent_metadata,
            created_by_run_id: existing.pm_agent_metadata.created_by_run_id,
          }
        : approval.pm_agent_metadata,
  };
  updateApproval(db, next, updatedAt);
  updatePMHealthSync(db, updatedAt);
  return next;
}

function insertPolicyDecision(db: SQLiteDatabase, decision: PolicyDecisionRecord) {
  const ts = nowIso();
  db.prepare(`
    INSERT OR IGNORE INTO policy_decisions (
      policy_decision_id, event_id, agent_id, decision, decided_at, payload_json,
      source_confidence, evidence_refs_json, created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    decision.policy_decision_id,
    decision.event_id,
    decision.agent_id,
    decision.decision,
    decision.decided_at,
    json(decision),
    "exact",
    json([`policy:${decision.policy_decision_id}`]),
    ts,
    ts,
    SCHEMA_VERSION,
  );
}

function insertCorrelationEdge(db: SQLiteDatabase, edge: CorrelationEdge) {
  const ts = nowIso();
  db.prepare(`
    INSERT OR IGNORE INTO correlation_edges (
      correlation_edge_id, from_type, from_id, to_type, to_id, edge_type, confidence,
      payload_json, source_confidence, evidence_refs_json, created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    edge.correlation_edge_id,
    edge.from_type,
    edge.from_id,
    edge.to_type,
    edge.to_id,
    edge.edge_type,
    edge.confidence,
    json(edge),
    edge.confidence,
    json([]),
    ts,
    ts,
    SCHEMA_VERSION,
  );
}

function insertClaim(db: SQLiteDatabase, claim: Claim) {
  const ts = nowIso();
  db.prepare(`
    INSERT OR IGNORE INTO claims (
      claim_id, claim_type, subject_type, subject_id, predicate, confidence,
      payload_json, source_confidence, evidence_refs_json, created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    claim.claim_id,
    claim.claim_type,
    claim.subject_type,
    claim.subject_id,
    claim.predicate,
    claim.confidence,
    json(claim),
    claim.confidence,
    json(Array.from({ length: claim.evidence_count }, (_, i) => `${claim.claim_id}:evidence:${i + 1}`)),
    ts,
    ts,
    SCHEMA_VERSION,
  );
}

function insertMission(db: SQLiteDatabase, mission: Mission) {
  const ts = nowIso();
  db.prepare(`
    INSERT OR IGNORE INTO missions (
      mission_id, title, outcome, priority, state, blocker_json, owner_ref_json,
      agents_json, plan_json, next_checkpoint_at, source_confidence, evidence_refs_json,
      created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    mission.id,
    mission.title,
    mission.outcome,
    mission.priority,
    mission.state,
    mission.blocker ? json(mission.blocker) : null,
    json({
      owner_type: mission.owner === "pm" ? "control_tower_user" : "local_user",
      owner_id: mission.owner,
      display_name: mission.owner,
      source_kind: "seed",
      confidence: "derived",
    }),
    json(mission.agents),
    json(mission.plan),
    mission.next_checkpoint_at,
    "derived",
    json(mission.plan.flatMap((step) => step.depends_on ?? [])),
    ts,
    ts,
    SCHEMA_VERSION,
  );
}

function objectiveIdForMission(missionId: string): string {
  return `objective_${missionId.replace(/^mission-/, "")}`;
}

function riskForPriority(priority: Mission["priority"]): string {
  if (priority === "p0") return "red";
  if (priority === "p1") return "yellow";
  return "green";
}

function insertObjectiveForMission(db: SQLiteDatabase, mission: Mission) {
  const ts = nowIso();
  db.prepare(`
    INSERT OR IGNORE INTO objectives (
      objective_id, parent_objective_id, mission_id, title, description_redacted,
      owner_ref_json, created_by_actor_id, status, priority, risk_tier, source_kind,
      source_confidence, evidence_refs_json, created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    objectiveIdForMission(mission.id),
    null,
    mission.id,
    mission.title,
    mission.outcome,
    json({
      owner_type: "control_tower_user",
      owner_id: mission.owner,
      display_name: mission.owner,
      source_kind: "seed",
      confidence: "derived",
    }),
    "pm",
    mission.state,
    mission.priority,
    riskForPriority(mission.priority),
    "founder_hq_seed",
    "derived",
    json([]),
    ts,
    ts,
    SCHEMA_VERSION,
  );
}

function insertAssignmentsForMission(db: SQLiteDatabase, mission: Mission) {
  const ts = nowIso();
  for (const step of mission.plan) {
    db.prepare(`
      INSERT OR IGNORE INTO assignments (
        assignment_id, mission_id, objective_id, inbox_item_id, agent_id, owner_ref_json,
        title, status, due_at, depends_on_json, source_confidence, evidence_refs_json,
        created_at, updated_at, schema_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      `${mission.id}:${step.id}`,
      mission.id,
      objectiveIdForMission(mission.id),
      null,
      step.owner.startsWith("clawops-") ? step.owner : null,
      json({
        owner_type: step.owner === "founder" ? "local_user" : "control_tower_user",
        owner_id: step.owner,
        display_name: step.owner,
        source_kind: "mission_plan",
        confidence: "derived",
      }),
      step.title,
      step.state,
      step.due_at ?? null,
      json(step.depends_on ?? []),
      "derived",
      json([]),
      ts,
      ts,
      SCHEMA_VERSION,
    );
  }
}

function insertInboxItem(db: SQLiteDatabase, item: FounderInboxItem) {
  const ts = nowIso();
  db.prepare(`
    INSERT INTO inbox_items (
      inbox_item_id, type, title, why_human_needed, pm_recommendation_json, risk,
      confidence, evidence_refs_json, due_at, if_ignored, status, blocks_json,
      mission_id, created_at, updated_at, decided_at, source_confidence, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(inbox_item_id) DO UPDATE SET
      type = excluded.type,
      title = excluded.title,
      why_human_needed = excluded.why_human_needed,
      pm_recommendation_json = excluded.pm_recommendation_json,
      risk = excluded.risk,
      confidence = excluded.confidence,
      evidence_refs_json = excluded.evidence_refs_json,
      due_at = excluded.due_at,
      if_ignored = excluded.if_ignored,
      status = excluded.status,
      blocks_json = excluded.blocks_json,
      mission_id = excluded.mission_id,
      updated_at = excluded.updated_at,
      decided_at = excluded.decided_at,
      source_confidence = excluded.source_confidence,
      schema_version = excluded.schema_version
  `).run(
    item.id,
    item.type,
    item.title,
    item.why_human_needed,
    item.pm_recommendation ? json(item.pm_recommendation) : null,
    item.risk,
    item.confidence,
    json(item.evidence_refs),
    item.due_at ?? null,
    item.if_ignored ?? null,
    item.status,
    json(item.blocks),
    item.mission_id ?? null,
    item.created_at,
    ts,
    item.decided_at ?? null,
    item.confidence,
    SCHEMA_VERSION,
  );

  db.prepare("DELETE FROM inbox_item_options WHERE inbox_item_id = ?").run(item.id);

  for (const [index, option] of item.options.entries()) {
    db.prepare(`
      INSERT INTO inbox_item_options (
        option_id, inbox_item_id, label, expected_effect, sort_order,
        created_at, updated_at, schema_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(inbox_item_id, option_id) DO UPDATE SET
        label = excluded.label,
        expected_effect = excluded.expected_effect,
        sort_order = excluded.sort_order,
        updated_at = excluded.updated_at,
        schema_version = excluded.schema_version
    `).run(
      option.id,
      item.id,
      option.label,
      option.expected_effect,
      index,
      ts,
      ts,
      SCHEMA_VERSION,
    );
  }
}

function insertPMMessage(db: SQLiteDatabase, message: ChatMessage) {
  db.prepare(`
    INSERT OR REPLACE INTO pm_messages (
      message_id, role, text, context_used_json, draft_actions_json, evidence_refs_json,
      source_confidence, created_at, updated_at, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    message.id,
    message.role,
    message.text,
    json(message.context_used ?? []),
    json(message.draft_actions ?? []),
    json(message.context_used ?? []),
    message.role === "pm" ? "derived" : "exact",
    message.created_at,
    nowIso(),
    SCHEMA_VERSION,
  );
}

function buildEvidencePreviewText(item: FounderInboxItem, ref: string): string {
  const summary = item.pm_recommendation?.summary ?? item.title;
  return [
    `証跡参照: ${ref}`,
    `対象: ${item.title}`,
    `要約: ${summary}`,
    "Inspectorモードでは生ペイロードを表示しません。",
  ].join("\n");
}

function insertEvidenceRef(
  db: SQLiteDatabase,
  input: {
    evidenceRefId: string;
    subjectType: string;
    subjectId: string;
    title: string;
    sourceKind: string;
    redactionStatus: string;
    redactedPayload: string;
    sourceConfidence: string;
  },
) {
  const ts = nowIso();
  const payloadHash = hashText(input.redactedPayload);
  const sourceRecordId = `src_${hashText(`${input.sourceKind}:${input.evidenceRefId}`).slice(0, 16)}`;

  db.prepare(`
    INSERT OR IGNORE INTO source_records (
      source_record_id, source_kind, source_ref, observed_at, redaction_status,
      payload_hash, redacted_payload, raw_path, retention_class, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    sourceRecordId,
    input.sourceKind,
    input.evidenceRefId,
    ts,
    input.redactionStatus,
    payloadHash,
    input.redactedPayload,
    null,
    "redacted_preview",
    SCHEMA_VERSION,
  );

  db.prepare(`
    INSERT OR IGNORE INTO evidence_refs (
      evidence_ref_id, subject_type, subject_id, source_kind, source_record_id,
      title, redaction_status, redacted_payload, payload_hash, created_at, updated_at,
      source_confidence, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    input.evidenceRefId,
    input.subjectType,
    input.subjectId,
    input.sourceKind,
    sourceRecordId,
    input.title,
    input.redactionStatus,
    input.redactedPayload,
    payloadHash,
    ts,
    ts,
    input.sourceConfidence,
    SCHEMA_VERSION,
  );

  insertEvidenceRecord(db, {
    evidence_id: input.evidenceRefId,
    source_record_id: sourceRecordId,
    run_id: null,
    event_id: input.subjectType === "event" ? input.subjectId : null,
    action_name: `${input.sourceKind}:${input.title}`,
    captured_at: ts,
    redaction_status: input.redactionStatus as EvidenceRecord["redaction_status"],
    redacted_payload: input.redactedPayload,
    raw_payload: input.redactedPayload,
    raw_access_reason: "この証跡レコードでは、ローカルの秘匿済みプレビューのみ利用できます。",
    refs: [input.subjectId, input.evidenceRefId],
  });
}

function insertEvidenceRecord(db: SQLiteDatabase, record: EvidenceRecord) {
  const ts = nowIso();
  const payloadHash = hashText(record.raw_payload);

  db.prepare(`
    INSERT OR IGNORE INTO source_records (
      source_record_id, source_kind, source_ref, observed_at, redaction_status,
      payload_hash, redacted_payload, raw_path, retention_class, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.source_record_id,
    "evidence_record",
    record.evidence_id,
    record.captured_at,
    record.redaction_status,
    payloadHash,
    record.redacted_payload,
    null,
    "redacted_preview",
    SCHEMA_VERSION,
  );

  db.prepare(`
    INSERT OR IGNORE INTO evidence_records (
      evidence_id, source_record_id, run_id, event_id, action_name, captured_at,
      redaction_status, payload_json, source_confidence, created_at, updated_at,
      schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.evidence_id,
    record.source_record_id,
    record.run_id,
    record.event_id,
    record.action_name,
    record.captured_at,
    record.redaction_status,
    json(record),
    record.redaction_status === "clean" ? "exact" : "derived",
    ts,
    ts,
    SCHEMA_VERSION,
  );
}

function insertApprovalDecision(
  db: SQLiteDatabase,
  input: {
    decisionId: string;
    approvalId: string | null;
    inboxItemId: string | null;
    decision: string;
    selectedOptionId: string | null;
    reason: string | null;
    actor: string;
    decidedAt: string;
    idempotencyKey: string | null;
    constraints: Record<string, JsonValue>;
    evidenceRefs: string[];
  },
) {
  db.prepare(`
    INSERT OR IGNORE INTO approval_decisions (
      decision_id, approval_id, inbox_item_id, decision, selected_option_id, reason,
      decided_by_actor_id, decided_at, idempotency_key, constraints_json,
      evidence_refs_json, source_confidence, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    input.decisionId,
    input.approvalId,
    input.inboxItemId,
    input.decision,
    input.selectedOptionId,
    input.reason,
    input.actor,
    input.decidedAt,
    input.idempotencyKey,
    json(input.constraints),
    json(input.evidenceRefs),
    "exact",
    SCHEMA_VERSION,
  );
}

function insertAuditLogRecord(db: SQLiteDatabase, record: AuditLogRecord, evidenceRefs: string[] = []) {
  db.prepare(`
    INSERT OR IGNORE INTO audit_logs (
      audit_id, occurred_at, actor_id, actor_mode, action, target_type, target_id,
      outcome, policy_version, reason, redaction_applied, request_id,
      evidence_refs_json, schema_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.audit_id,
    record.occurred_at,
    record.actor_id,
    record.actor_mode,
    record.action,
    record.target_type,
    record.target_id,
    record.outcome,
    record.policy_version,
    record.reason,
    boolToInt(record.redaction_applied),
    record.request_id,
    json(evidenceRefs),
    SCHEMA_VERSION,
  );
}

function recordAudit(
  db: SQLiteDatabase,
  input: {
    actor: string;
    action: string;
    subjectType: string;
    subjectId: string;
    summary: string;
    evidenceRefs?: string[];
  },
): AuditLogRecord {
  const record: AuditLogRecord = {
    audit_id: `audit_${randomUUID()}`,
    occurred_at: nowIso(),
    actor_id: input.actor,
    actor_mode: input.actor === "system" ? "system" : "operator",
    action: input.action,
    target_type: input.subjectType === "approval" || input.subjectType === "evidence" ? input.subjectType : "run",
    target_id: input.subjectId,
    outcome: "allowed",
    policy_version: "local-store@phase-c",
    reason: input.summary,
    redaction_applied: true,
    request_id: `local_${randomUUID()}`,
  };
  insertAuditLogRecord(db, record, input.evidenceRefs ?? []);
  return record;
}

function listJsonPayloads<T>(db: SQLiteDatabase, table: string, orderBy: string): T[] {
  const rows = db.prepare(`SELECT payload_json FROM ${table} ORDER BY ${orderBy}`).all();
  return rows
    .map((row) => parseJson<T | null>(row.payload_json, null))
    .filter((value): value is T => value !== null);
}

function getJsonPayload<T>(
  db: SQLiteDatabase,
  table: string,
  idColumn: string,
  id: string,
): T | null {
  const row = db.prepare(`SELECT payload_json FROM ${table} WHERE ${idColumn} = ?`).get(id);
  return parseJson<T | null>(row?.payload_json, null);
}

function listInboxItems(db: SQLiteDatabase): FounderInboxItem[] {
  const rows = db.prepare(`
    SELECT * FROM inbox_items
    ORDER BY
      CASE status
        WHEN 'open' THEN 0
        WHEN 'waiting_on_pm' THEN 1
        WHEN 'deferred' THEN 2
        ELSE 3
      END,
      COALESCE(due_at, created_at) ASC
  `).all();

  return rows.map((row) => {
    const optionRows = db.prepare(`
      SELECT option_id, label, expected_effect
      FROM inbox_item_options
      WHERE inbox_item_id = ?
      ORDER BY sort_order ASC
    `).all(String(row.inbox_item_id));
    const options: FounderInboxItem["options"] = optionRows.map((option) => ({
      id: normalizeInboxAction(option.option_id, "approve_once"),
      label: String(option.label),
      expected_effect: String(option.expected_effect),
    }));
    const rawRecommendation = parseJson<Partial<FounderInboxItem["pm_recommendation"]> | null>(
      row.pm_recommendation_json,
      null,
    );
    const fallbackOption: FounderInboxItem["options"][number] = {
      id: "ask_pm_to_replan",
      label: "PMに再計画させる",
      expected_effect: "PMが人間の判断に必要な選択肢と根拠を作り直します",
    };
    const firstOption = options[0] ?? fallbackOption;
    const recommendation: FounderInboxItem["pm_recommendation"] = rawRecommendation
      ? {
          option_id: normalizeInboxAction(rawRecommendation.option_id, firstOption.id),
          summary: rawRecommendation.summary ?? firstOption.label,
          rationale:
            rawRecommendation.rationale ??
            "この項目は人間判断が必要なため、PMは次の明示的な選択を待っています。",
        }
      : {
          option_id: fallbackOption.id,
          summary: fallbackOption.label,
          rationale:
            "保存済みデータにPM推奨がないため、PMへ再計画を依頼する安全側の選択肢を表示しています。",
        };
    const item: FounderInboxItem = {
      id: String(row.inbox_item_id),
      type: row.type as FounderInboxItem["type"],
      title: String(row.title),
      why_human_needed: String(row.why_human_needed),
      pm_recommendation: recommendation,
      options: options.length > 0 ? options : [fallbackOption],
      risk: row.risk as FounderInboxItem["risk"],
      confidence: row.confidence as FounderInboxItem["confidence"],
      evidence_refs: parseJson<string[]>(row.evidence_refs_json, []),
      status: row.status as FounderInboxItem["status"],
      blocks: parseJson<string[]>(row.blocks_json, []),
      created_at: String(row.created_at),
    };
    if (row.due_at) item.due_at = String(row.due_at);
    if (row.if_ignored) item.if_ignored = String(row.if_ignored);
    if (row.mission_id) item.mission_id = String(row.mission_id);
    if (row.decided_at) item.decided_at = String(row.decided_at);
    return item;
  });
}

function getInboxItem(db: SQLiteDatabase, id: string): FounderInboxItem | null {
  return listInboxItems(db).find((item) => item.id === id) ?? null;
}

function listMissions(db: SQLiteDatabase): Mission[] {
  const rows = db.prepare("SELECT * FROM missions ORDER BY priority ASC, next_checkpoint_at ASC").all();
  return rows.map((row) => {
    const blocker = parseJson<Mission["blocker"] | null>(row.blocker_json, null);
    const mission: Mission = {
      id: String(row.mission_id),
      title: String(row.title),
      outcome: String(row.outcome),
      priority: row.priority as Mission["priority"],
      state: row.state as Mission["state"],
      owner: parseJson<{ owner_id?: string }>(row.owner_ref_json, {}).owner_id ?? "pm",
      agents: parseJson<string[]>(row.agents_json, []),
      next_checkpoint_at: String(row.next_checkpoint_at),
      plan: parseJson<Mission["plan"]>(row.plan_json, []),
    };
    if (blocker) mission.blocker = blocker;
    return mission;
  });
}

function listPMMessages(db: SQLiteDatabase): ChatMessage[] {
  const rows = db.prepare("SELECT * FROM pm_messages ORDER BY created_at ASC, rowid ASC").all();
  return rows.map((row) => {
    const message: ChatMessage = {
      id: String(row.message_id),
      role: row.role as ChatMessage["role"],
      text: String(row.text),
      created_at: String(row.created_at),
    };
    const context = parseJson<string[]>(row.context_used_json, []);
    const draftActions = parseJson<ChatMessage["draft_actions"]>(row.draft_actions_json, []);
    if (context.length > 0) message.context_used = context;
    if (draftActions && draftActions.length > 0) message.draft_actions = draftActions;
    return message;
  });
}

function updatePMHealthSync(db: SQLiteDatabase, syncedAt: string) {
  const current = getAppState<PMHealth>(db, "pm_health", pmState.pmHealth);
  setAppState(db, "pm_health", { ...current, last_sync_at: syncedAt });
}

function updateMissionAfterInboxDecision(
  db: SQLiteDatabase,
  item: FounderInboxItem,
  decisionAction: InboxDecisionAction,
) {
  if (!item.mission_id) return;
  const row = db.prepare("SELECT * FROM missions WHERE mission_id = ?").get(item.mission_id);
  if (!row) return;

  if (decisionAction === "pause_goal") {
    db.prepare(`
      UPDATE missions
      SET state = 'paused', updated_at = ?
      WHERE mission_id = ?
    `).run(nowIso(), item.mission_id);
    return;
  }

  const plan = parseJson<Mission["plan"]>(row.plan_json, []);
  const completed = new Set<string>();
  const nextPlan = plan.map((step) => {
    const isFounderStep =
      step.owner === "founder" ||
      step.owner === "human_founder_001" ||
      item.blocks.includes(step.id) ||
      (item.title.includes("料金") && step.title.includes("料金"));
    if (isFounderStep && step.state !== "done") {
      completed.add(step.id);
      return { ...step, state: "done" as const };
    }
    return step;
  }).map((step) => {
    if (step.state !== "waiting") return step;
    const deps = step.depends_on ?? [];
    if (deps.length > 0 && deps.every((dep) => completed.has(dep))) {
      return { ...step, state: "pending" as const };
    }
    return step;
  });

  const blocker = parseJson<Mission["blocker"] | null>(row.blocker_json, null);
  const nextState =
    decisionAction === "deny"
      ? String(row.state)
      : blocker?.type === "inbox" && blocker.ref === item.id
        ? "running"
        : String(row.state);
  const evidenceRefs = parseJson<string[]>(row.evidence_refs_json, []);
  const decisionRef = `${item.id}:${decisionAction}`;
  const nextEvidenceRefs = Array.from(new Set([...evidenceRefs, decisionRef]));

  db.prepare(`
    UPDATE missions
    SET state = ?, blocker_json = ?, plan_json = ?, evidence_refs_json = ?, updated_at = ?
    WHERE mission_id = ?
  `).run(
    nextState,
    nextState === "running" ? null : row.blocker_json ?? null,
    json(nextPlan),
    json(nextEvidenceRefs),
    nowIso(),
    item.mission_id,
  );

  for (const step of nextPlan) {
    db.prepare(`
      UPDATE assignments
      SET status = ?, updated_at = ?
      WHERE assignment_id = ?
    `).run(step.state, nowIso(), `${item.mission_id}:${step.id}`);
  }
}

function listAuditLog(db: SQLiteDatabase): AuditLogRecord[] {
  return db.prepare("SELECT * FROM audit_logs ORDER BY occurred_at ASC, rowid ASC").all().map((row) => ({
    audit_id: String(row.audit_id),
    occurred_at: String(row.occurred_at),
    actor_id: String(row.actor_id),
    actor_mode: row.actor_mode as AuditLogRecord["actor_mode"],
    action: String(row.action),
    target_type: row.target_type as AuditLogRecord["target_type"],
    target_id: String(row.target_id),
    outcome: row.outcome as AuditLogRecord["outcome"],
    policy_version: String(row.policy_version),
    reason: String(row.reason),
    redaction_applied: intToBool(row.redaction_applied),
    request_id: String(row.request_id),
  }));
}

export const localStore = {
  listAgents: (): Agent[] => listJsonPayloads<Agent>(getDatabase(), "agents", "display_name ASC"),

  getAgent: (id: string): Agent | null => getJsonPayload<Agent>(getDatabase(), "agents", "agent_id", id),

  agentSessions: (id: string): SessionRow[] => {
    const rows = getDatabase().prepare(`
      SELECT session_id, started_at, ended_at, runs_count
      FROM sessions
      WHERE agent_id = ?
      ORDER BY started_at DESC
    `).all(id);
    return rows.map((row) => ({
      session_id: String(row.session_id),
      started_at: String(row.started_at),
      ended_at: row.ended_at ? String(row.ended_at) : null,
      runs_count: Number(row.runs_count),
    }));
  },

  agentRuns: (id: string): Run[] =>
    listJsonPayloads<Run>(getDatabase(), "runs", "started_at DESC").filter((run) => run.agent_id === id),

  listRuns: (): Run[] => listJsonPayloads<Run>(getDatabase(), "runs", "started_at DESC"),

  getRun: (id: string): Run | null => getJsonPayload<Run>(getDatabase(), "runs", "run_id", id),

  runEvents: (id: string): Event[] =>
    listJsonPayloads<Event>(getDatabase(), "events", "occurred_at ASC").filter((event) => event.run_id === id),

  runClaims: (id: string): Claim[] => {
    const db = getDatabase();
    const events = localStore.runEvents(id);
    const eventIds = new Set(events.map((event) => event.event_id));
    return listJsonPayloads<Claim>(db, "claims", "claim_id ASC").filter(
      (claim) =>
        (claim.subject_type === "run" && claim.subject_id === id) ||
        eventIds.has(claim.subject_id),
    );
  },

  runEdges: (id: string): CorrelationEdge[] => {
    const db = getDatabase();
    const events = localStore.runEvents(id);
    const eventIds = new Set(events.map((event) => event.event_id));
    return listJsonPayloads<CorrelationEdge>(db, "correlation_edges", "correlation_edge_id ASC").filter(
      (edge) =>
        (edge.from_type === "run" && edge.from_id === id) ||
        (edge.to_type === "run" && edge.to_id === id) ||
        eventIds.has(edge.from_id) ||
        eventIds.has(edge.to_id),
    );
  },

  runPolicyDecisions: (id: string): PolicyDecisionRecord[] => {
    const db = getDatabase();
    const eventIds = new Set(localStore.runEvents(id).map((event) => event.event_id));
    return listJsonPayloads<PolicyDecisionRecord>(
      db,
      "policy_decisions",
      "decided_at ASC",
    ).filter((decision) => eventIds.has(decision.event_id));
  },

  listApprovals: (): Approval[] =>
    listJsonPayloads<Approval>(getDatabase(), "approvals", "requested_at DESC"),

  getApproval: (id: string): Approval | null =>
    getJsonPayload<Approval>(getDatabase(), "approvals", "approval_id", id),

  upsertApproval: (approval: Approval): Approval =>
    upsertApprovalRecord(getDatabase(), approval),

  decideApproval: (
    id: string,
    inputOrDecision: ApprovalDecisionInput | "approve" | "deny",
    maybeActor?: string,
  ): Approval | null => {
    const db = getDatabase();
    const current = localStore.getApproval(id);
    if (!current) return null;
    if (current.status !== "pending") return current;

    const input: ApprovalDecisionInput =
      typeof inputOrDecision === "string"
        ? { decision: inputOrDecision, actor: maybeActor ?? "operator" }
        : inputOrDecision;
    const decidedAt = nowIso();
    const next: Approval = {
      ...current,
      status: input.decision === "approve" ? "approved" : "denied",
      decided_by_actor_id: input.actor,
      decided_at: decidedAt,
      approver_ref: `${input.actor}@${decidedAt.slice(0, 19)}`,
    };

    db.prepare(`
      UPDATE approvals
      SET status = ?, decided_at = ?, payload_json = ?, updated_at = ?
      WHERE approval_id = ?
    `).run(next.status, decidedAt, json(next), decidedAt, id);

    insertApprovalDecision(db, {
      decisionId: `decision_${id}_${hashText(`${input.decision}:${input.idempotencyKey ?? decidedAt}`).slice(0, 10)}`,
      approvalId: id,
      inboxItemId: null,
      decision: input.decision,
      selectedOptionId: null,
      reason: input.reason ?? null,
      actor: input.actor,
      decidedAt,
      idempotencyKey: input.idempotencyKey ?? null,
      constraints: {},
      evidenceRefs: [`approval:${id}`],
    });
    recordAudit(db, {
      actor: input.actor,
      action: "approval.decide",
      subjectType: "approval",
      subjectId: id,
      summary: `${input.decision} ${current.action_summary}`,
      evidenceRefs: [`approval:${id}`],
    });
    updatePMHealthSync(db, decidedAt);
    return next;
  },

  health: (): Health => {
    const db = getDatabase();
    const pending = Number(
      db.prepare("SELECT COUNT(*) AS count FROM approvals WHERE status = 'pending'").get()?.count ?? 0,
    );
    const conflictedAgents = localStore.listAgents().filter((agent) => agent.conflict.has).length;
    const health = buildHealth({
      pendingApprovals: pending,
      unresolvedConflicts: conflictedAgents,
      auditLogCount: Number(db.prepare("SELECT COUNT(*) AS count FROM audit_logs").get()?.count ?? 0),
    });
    const pmHealth = getAppState<PMHealth>(db, "pm_health", pmState.pmHealth);
    health.service.last_sync_at = pmHealth.last_sync_at;
    health.inventory.sessions_indexed = Number(
      db.prepare("SELECT COUNT(*) AS count FROM sessions").get()?.count ?? health.inventory.sessions_indexed,
    );
    health.totals.pending_approvals = pending;
    health.totals.unresolved_conflicts = conflictedAgents;
    health.data_freshness.live_state_seconds = ageSeconds(pmHealth.last_sync_at);
    return health;
  },

  auditLog: (): AuditLogRecord[] => listAuditLog(getDatabase()),

  listAuditLog: (): AuditLogRecord[] => listAuditLog(getDatabase()),

  recordAudit: (input: {
    actor_id: string;
    actor_mode: AuditLogRecord["actor_mode"];
    action: string;
    target_type: AuditLogRecord["target_type"];
    target_id: string;
    outcome: AuditLogRecord["outcome"];
    policy_version: string;
    reason: string;
    redaction_applied: boolean;
    request_id: string;
  }): AuditLogRecord => {
    const db = getDatabase();
    const record: AuditLogRecord = {
      audit_id: `audit_${randomUUID()}`,
      occurred_at: nowIso(),
      actor_id: input.actor_id,
      actor_mode: input.actor_mode,
      action: input.action,
      target_type: input.target_type,
      target_id: input.target_id,
      outcome: input.outcome,
      policy_version: input.policy_version,
      reason: input.reason,
      redaction_applied: input.redaction_applied,
      request_id: input.request_id,
    };
    insertAuditLogRecord(db, record);
    return record;
  },

  governancePolicy: () => buildGovernancePolicy({ auditLog: listAuditLog(getDatabase()) }),

  governanceMatrix: () =>
    localStore.listAgents().map((agent) => ({
      agent_id: agent.agent_id,
      display_name: agent.display_name,
      permissions: {
        read: true,
        write: agent.effective_tools.includes("file_write"),
        exec_sandbox: agent.effective_tools.includes("exec_sandbox"),
        exec_host: agent.effective_tools.includes("exec_host"),
        external_send: agent.effective_tools.includes("external_send"),
        deploy: agent.effective_tools.includes("deploy"),
        skill_install: agent.effective_tools.includes("skill_install"),
        permission_change: agent.effective_tools.includes("permission_change"),
      },
      risk: agent.risk_tier,
    })),

  founderHQ: (): PMState => {
    const db = getDatabase();
    return {
      ...pmState,
      pmHealth: getAppState<PMHealth>(db, "pm_health", pmState.pmHealth),
      briefing: getAppState(db, "pm_briefing", pmState.briefing),
      inbox: listInboxItems(db),
      goals: getAppState(db, "goals", pmState.goals),
      requirements: getAppState(db, "requirements", pmState.requirements),
      missions: listMissions(db),
      taskContracts: getAppState(db, "task_contracts", pmState.taskContracts),
      assignments: getAppState(db, "operational_assignments", pmState.assignments),
      reviewContracts: getAppState(db, "review_contracts", pmState.reviewContracts),
      reviewResults: getAppState(db, "review_results", pmState.reviewResults),
      agents: getAppState(db, "founder_agents", pmState.agents),
      runningWithoutYou: getAppState(db, "running_without_you", pmState.runningWithoutYou),
      org: getAppState(db, "org_intelligence", pmState.org),
      chatTranscript: listPMMessages(db),
    };
  },

  decideInboxItem: (id: string, input: InboxDecisionInput): FounderInboxItem | null => {
    const db = getDatabase();
    const item = getInboxItem(db, id);
    if (!item) return null;
    if (item.status !== "open") return item;

    const decidedAt = nowIso();
    const actor = input.actor ?? "founder";
    const decisionAction = normalizeInboxAction(input.selectedOptionId, item.pm_recommendation.option_id);
    db.prepare(`
      UPDATE inbox_items
      SET status = 'done', decided_at = ?, updated_at = ?
      WHERE inbox_item_id = ?
    `).run(decidedAt, decidedAt, id);

    updateMissionAfterInboxDecision(db, item, decisionAction);
    insertApprovalDecision(db, {
      decisionId: `decision_${id}_${hashText(`${decisionAction}:${input.idempotencyKey ?? decidedAt}`).slice(0, 10)}`,
      approvalId: null,
      inboxItemId: id,
      decision: decisionAction,
      selectedOptionId: decisionAction,
      reason: input.reason ?? null,
      actor,
      decidedAt,
      idempotencyKey: input.idempotencyKey ?? null,
      constraints: {},
      evidenceRefs: item.evidence_refs,
    });
    recordAudit(db, {
      actor,
      action: "inbox.decide",
      subjectType: "inbox_item",
      subjectId: id,
      summary: `${item.title} decided`,
      evidenceRefs: item.evidence_refs,
    });
    updatePMHealthSync(db, decidedAt);
    return getInboxItem(db, id);
  },

  appendPMConversation: (promptText: string): ChatMessage => {
    const db = getDatabase();
    const founderCreatedAt = nowIso();
    const founderMessage: ChatMessage = {
      id: `msg_founder_${randomUUID()}`,
      role: "founder",
      text: promptText,
      created_at: founderCreatedAt,
    };
    insertPMMessage(db, founderMessage);

    const generated = mockChatReply(promptText);
    const reply: ChatMessage = {
      ...generated,
      id: `msg_pm_${randomUUID()}`,
      created_at: new Date(Date.parse(founderCreatedAt) + 1).toISOString(),
    };
    insertPMMessage(db, reply);
    updatePMHealthSync(db, reply.created_at);
    return reply;
  },

  listPMOSGoals: () => listPMOSGoals(getPMOSState(getDatabase())),

  createPMOSGoal: (input: PMOSGoalCreateInput) => {
    const db = getDatabase();
    const result = applyCreatePMOSGoal(getPMOSState(db), input);
    setPMOSState(db, result.state);
    return result.data;
  },

  getPMOSGoal: (id: string) => getPMOSGoalCommandState(getPMOSState(getDatabase()), id),

  patchPMOSGoal: (id: string, input: PMOSGoalPatchInput) => {
    const db = getDatabase();
    const result = applyPatchPMOSGoal(getPMOSState(db), id, input);
    setPMOSState(db, result.state);
    return result.data;
  },

  refinePMOSRequirements: (id: string, input: PMOSRefineRequirementsInput) => {
    const db = getDatabase();
    const result = applyRefinePMOSRequirements(getPMOSState(db), id, input);
    setPMOSState(db, result.state);
    return result.data;
  },

  planPMOSGoal: (id: string, input: PMOSPlanInput) => {
    const db = getDatabase();
    const result = applyPlanPMOSGoal(getPMOSState(db), id, input);
    setPMOSState(db, result.state);
    return result.data;
  },

  listPMOSAssignments: (filters?: PMOSAssignmentFilters) =>
    listPMOSAssignments(getPMOSState(getDatabase()), filters),

  getPMOSAssignment: (id: string) =>
    getPMOSAssignmentDetail(getPMOSState(getDatabase()), id),

  getPMOSAssignmentDashboard: () =>
    getPMOSAssignmentDashboard(getPMOSState(getDatabase())),

  getPMOSGoalAutonomy: (goalId: string) =>
    getPMOSGoalAutonomy(getPMOSState(getDatabase()), goalId),

  patchPMOSGoalAutonomy: (goalId: string, input: PMOSAutonomyPatchInput) => {
    const db = getDatabase();
    const result = applyPatchPMOSAutonomy(getPMOSState(db), goalId, input);
    setPMOSState(db, result.state);
    return result.data;
  },

  getPMOSAutonomyLedger: (goalId?: string) =>
    getPMOSAutonomyLedger(getPMOSState(getDatabase()), goalId),

  getPMOSOrgHealth: () => getPMOSOrgHealth(getPMOSState(getDatabase())),

  getPMOSOrgDelegation: () => getPMOSOrgDelegation(getPMOSState(getDatabase())),

  getPMOSSubPMProposals: () => getPMOSSubPMProposals(getPMOSState(getDatabase())),

  getEvidence: (id: string): EvidenceRecord | null => {
    const db = getDatabase();
    const record = getJsonPayload<EvidenceRecord>(
      db,
      "evidence_records",
      "evidence_id",
      id,
    );
    if (record) return record;

    const bySource = db.prepare(`
      SELECT payload_json
      FROM evidence_records
      WHERE source_record_id = ?
      LIMIT 1
    `).get(id);
    const sourceRecord = parseJson<EvidenceRecord | null>(bySource?.payload_json, null);
    if (sourceRecord) return sourceRecord;

    const row = db.prepare("SELECT * FROM evidence_refs WHERE evidence_ref_id = ? LIMIT 1").get(id);

    if (!row) {
      return null;
    }

    return {
      evidence_id: String(row.evidence_ref_id),
      source_record_id: String(row.source_record_id),
      run_id: null,
      event_id: row.subject_type === "event" ? String(row.subject_id) : null,
      action_name: String(row.title),
      captured_at: String(row.created_at),
      redaction_status: row.redaction_status as EvidenceRecord["redaction_status"],
      redacted_payload: String(row.redacted_payload),
      raw_payload: String(row.redacted_payload),
      raw_access_reason: "この証跡レコードでは、ローカルの秘匿済みプレビューのみ利用できます。",
      refs: [String(row.subject_id), String(row.evidence_ref_id)],
    };
  },

  sync: () => {
    const db = getDatabase();
    const syncedAt = nowIso();
    updatePMHealthSync(db, syncedAt);
    recordAudit(db, {
      actor: "system",
      action: "sync.local_store",
      subjectType: "local_store",
      subjectId: getLocalStorePaths().dbPath,
      summary: "ローカル状態の更新が完了しました",
    });
    return { synced_at: syncedAt, db_path: getLocalStorePaths().dbPath };
  },

  diagnostics: () => {
    const db = getDatabase();
    const tables = [
      "missions",
      "objectives",
      "inbox_items",
      "pm_messages",
      "assignments",
      "claims",
      "evidence_refs",
      "approval_decisions",
      "precedents",
      "pm_agent_traces",
      "pm_agent_trace_steps",
      "pm_agent_snapshots",
      "pm_agent_vector_memories",
    ];
    return Object.fromEntries(
      tables.map((table) => [
        table,
        Number(db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get()?.count ?? 0),
      ]),
    );
  },
};
