import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type {
  Agent,
  Claim,
  CorrelationEdge,
  Event,
  Health,
  PolicyDecisionRecord,
  Run,
} from "@/types/entities";

type SessionRow = {
  session_id: string;
  started_at: string;
  ended_at: string | null;
  runs_count: number;
};

type OpenClawAgentConfig = {
  id?: unknown;
  name?: unknown;
  workspace?: unknown;
  agentDir?: unknown;
  model?: unknown;
  sandbox?: unknown;
  tools?: unknown;
  heartbeat?: { enabled?: unknown; every?: unknown } | null;
};

type OpenClawConfig = {
  agents?: {
    defaults?: {
      workspace?: unknown;
      model?: unknown;
    };
    list?: unknown;
  };
  gateway?: {
    port?: unknown;
    bind?: unknown;
    auth?: unknown;
    mode?: unknown;
  };
};

type OpenClawSessionEntry = {
  sessionId?: unknown;
  updatedAt?: unknown;
  model?: unknown;
  modelProvider?: unknown;
  totalTokens?: unknown;
  abortedLastRun?: unknown;
};

type TaskRow = {
  task_id: string;
  runtime: string | null;
  source_id: string | null;
  requester_session_key: string | null;
  owner_key: string | null;
  scope_kind: string | null;
  child_session_key: string | null;
  agent_id: string | null;
  run_id: string | null;
  label: string | null;
  task: string | null;
  status: string | null;
  created_at: number | null;
  started_at: number | null;
  ended_at: number | null;
  last_event_at: number | null;
  error: string | null;
  progress_summary: string | null;
  terminal_summary: string | null;
};

type LiveInventory = {
  agents: Agent[];
  sessionsByAgent: Map<string, SessionRow[]>;
  runs: Run[];
  taskDbStatus: Health["pipeline"]["task_db"];
  taskRowsRead: number;
  newestActivityMs: number | null;
  stateDir: string;
  gatewayUrl: string;
  gatewayReachable: boolean;
  gatewayStatus: string | null;
  gatewayError: string | null;
  gatewayBind: string;
  gatewayAuthMode: Health["gateway"]["auth_mode"];
  gatewayExposure: Health["gateway"]["exposure"];
};

type SQLiteStatement = {
  all(...params: unknown[]): Record<string, unknown>[];
};

type SQLiteDatabase = {
  prepare(sql: string): SQLiteStatement;
  close(): void;
};

type DatabaseSyncCtor = new (
  location: string,
  options?: { readOnly?: boolean; open?: boolean },
) => SQLiteDatabase;

const LIVE_CACHE_TTL_MS = 5000;
const LIVE_STARTED_AT = new Date().toISOString();
const MAX_LIVE_RUNS = 500;

let inventoryCache: { expiresAt: number; value: LiveInventory } | null = null;
let databaseSyncCtor: DatabaseSyncCtor | null = null;

export function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.NEXT_RUNTIME === "edge");
}

export function getClawOpsDataMode(): "auto" | "mock" | "live" {
  const raw = (process.env.CLAWOPS_DATA_MODE ?? "auto").toLowerCase();
  if (raw === "mock" || raw === "live") return raw;
  return "auto";
}

export function getOpenClawStateDir(): string {
  return expandHome(process.env.OPENCLAW_STATE_DIR || "~/.openclaw");
}

export function getOpenClawGatewayUrl(): string {
  const configured =
    process.env.OPENCLAW_GATEWAY_HTTP_URL ||
    process.env.OPENCLAW_GATEWAY_URL ||
    "http://127.0.0.1:18789";
  return normalizeGatewayHttpUrl(configured);
}

export function shouldUseOpenClawLive(): boolean {
  if (isVercelRuntime()) return false;
  const mode = getClawOpsDataMode();
  if (mode === "mock") return false;
  if (mode === "live") return true;
  return existsSync(join(getOpenClawStateDir(), "openclaw.json"));
}

export function clearOpenClawLiveCache() {
  inventoryCache = null;
}

function expandHome(value: string): string {
  if (value === "~") return homedir();
  if (value.startsWith("~/")) return join(homedir(), value.slice(2));
  return value;
}

function normalizeGatewayHttpUrl(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, "");
  if (!trimmed) return "http://127.0.0.1:18789";
  try {
    const url = new URL(trimmed);
    if (url.protocol === "ws:") url.protocol = "http:";
    if (url.protocol === "wss:") url.protocol = "https:";
    url.pathname = "";
    url.search = "";
    url.hash = "";
    return url.toString().replace(/\/+$/, "");
  } catch {
    return "http://127.0.0.1:18789";
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(filePath, "utf8")) as T;
  } catch {
    return fallback;
  }
}

function toStringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function toNumberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function toIso(ms: number | null | undefined): string | null {
  if (!ms || !Number.isFinite(ms)) return null;
  return new Date(ms).toISOString();
}

function splitModel(value: unknown): { provider: string; model: string } {
  let raw: unknown = value;
  if (value && typeof value === "object" && "primary" in value) {
    raw = (value as { primary?: unknown }).primary;
  }
  const text = toStringOrNull(raw) ?? "unknown";
  const slash = text.indexOf("/");
  if (slash > 0) {
    return {
      provider: text.slice(0, slash),
      model: text.slice(slash + 1) || "unknown",
    };
  }
  return { provider: "unknown", model: text };
}

function formatDisplayName(id: string, configuredName: unknown): string {
  return toStringOrNull(configuredName) ?? id;
}

function mapSandbox(value: unknown): Agent["sandbox"] {
  const raw = toStringOrNull(value)?.toLowerCase();
  if (raw === "off" || raw === "none" || raw === "disabled") return "off";
  if (raw === "best_effort" || raw === "best-effort") return "best_effort";
  if (raw === "enforced" || raw === "strict") return "enforced";
  return "unknown";
}

function mapAgentStatus(lastActivityMs: number | null, hasActiveRun: boolean): Agent["status"] {
  if (hasActiveRun) return "active";
  if (!lastActivityMs) return "unknown";
  const ageMs = Date.now() - lastActivityMs;
  if (ageMs < 24 * 60 * 60 * 1000) return "active";
  if (ageMs < 7 * 24 * 60 * 60 * 1000) return "idle";
  return "stale";
}

function parseAgentIdFromSessionKey(value: string | null | undefined): string | null {
  const match = value?.match(/^agent:([^:]+):/);
  return match?.[1] ?? null;
}

function parseSessionIdFromSessionKey(value: string | null | undefined): string | null {
  const parts = value?.split(":") ?? [];
  if (parts[0] === "agent" && parts.length >= 3) return parts.slice(2).join(":");
  return null;
}

function readOpenClawConfig(stateDir: string): OpenClawConfig {
  return readJsonFile<OpenClawConfig>(join(stateDir, "openclaw.json"), {});
}

function configuredAgents(config: OpenClawConfig): OpenClawAgentConfig[] {
  const list = config.agents?.list;
  return Array.isArray(list) ? (list as OpenClawAgentConfig[]) : [];
}

function listAgentIdsOnDisk(stateDir: string): string[] {
  const agentsDir = join(stateDir, "agents");
  try {
    return readdirSync(agentsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

function readSessionsForAgent(stateDir: string, agentId: string): SessionRow[] {
  const filePath = join(stateDir, "agents", agentId, "sessions", "sessions.json");
  const raw = readJsonFile<Record<string, OpenClawSessionEntry>>(filePath, {});
  const staleAfterMs = 15 * 60 * 1000;
  const sessionsById = new Map<string, SessionRow>();

  for (const [key, value] of Object.entries(raw)) {
    const updatedAt = toNumberOrNull(value.updatedAt);
    const sessionId = toStringOrNull(value.sessionId) ?? parseSessionIdFromSessionKey(key) ?? key;
    const updatedIso = toIso(updatedAt) ?? new Date(0).toISOString();
    const session = {
      session_id: sessionId,
      started_at: updatedIso,
      ended_at: updatedAt && Date.now() - updatedAt > staleAfterMs ? updatedIso : null,
      runs_count: 0,
    };
    const current = sessionsById.get(sessionId);
    if (!current || Date.parse(session.started_at) > Date.parse(current.started_at)) {
      sessionsById.set(sessionId, session);
    }
  }

  return [...sessionsById.values()].sort(
    (a, b) => Date.parse(b.started_at) - Date.parse(a.started_at),
  );
}

function loadDatabaseSync(): DatabaseSyncCtor {
  if (databaseSyncCtor) return databaseSyncCtor;
  const sqliteModule = (process as typeof process & {
    getBuiltinModule?: (id: string) => unknown;
  }).getBuiltinModule?.("node:sqlite");
  if (!sqliteModule) throw new Error("node:sqlite is not available.");
  databaseSyncCtor = (sqliteModule as { DatabaseSync: DatabaseSyncCtor }).DatabaseSync;
  return databaseSyncCtor;
}

function readTaskRows(stateDir: string): { rows: TaskRow[]; status: Health["pipeline"]["task_db"] } {
  const dbPath = join(stateDir, "tasks", "runs.sqlite");
  if (!existsSync(dbPath)) return { rows: [], status: "missing" };
  let db: SQLiteDatabase | null = null;
  try {
    db = new (loadDatabaseSync())(dbPath, { readOnly: true });
    const rows = db.prepare(`
      SELECT task_id, runtime, source_id, requester_session_key, owner_key,
             scope_kind, child_session_key, agent_id, run_id, label, task,
             status, created_at, started_at, ended_at, last_event_at, error,
             progress_summary, terminal_summary
      FROM task_runs
      ORDER BY COALESCE(last_event_at, started_at, created_at) DESC
      LIMIT ${MAX_LIVE_RUNS}
    `).all();
    return {
      rows: rows.map((row) => ({
        task_id: String(row.task_id),
        runtime: toStringOrNull(row.runtime),
        source_id: toStringOrNull(row.source_id),
        requester_session_key: toStringOrNull(row.requester_session_key),
        owner_key: toStringOrNull(row.owner_key),
        scope_kind: toStringOrNull(row.scope_kind),
        child_session_key: toStringOrNull(row.child_session_key),
        agent_id: toStringOrNull(row.agent_id),
        run_id: toStringOrNull(row.run_id),
        label: toStringOrNull(row.label),
        task: toStringOrNull(row.task),
        status: toStringOrNull(row.status),
        created_at: toNumberOrNull(row.created_at),
        started_at: toNumberOrNull(row.started_at),
        ended_at: toNumberOrNull(row.ended_at),
        last_event_at: toNumberOrNull(row.last_event_at),
        error: toStringOrNull(row.error),
        progress_summary: toStringOrNull(row.progress_summary),
        terminal_summary: toStringOrNull(row.terminal_summary),
      })),
      status: "ok",
    };
  } catch {
    return { rows: [], status: "locked" };
  } finally {
    db?.close();
  }
}

function probeGateway(gatewayUrl: string): {
  reachable: boolean;
  status: string | null;
  error: string | null;
} {
  try {
    const curl = existsSync("/usr/bin/curl") ? "/usr/bin/curl" : "curl";
    const output = execFileSync(curl, ["-sS", "--max-time", "1", `${gatewayUrl}/health`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    const payload = JSON.parse(output) as { ok?: unknown; status?: unknown };
    return {
      reachable: payload.ok === true,
      status: toStringOrNull(payload.status),
      error: null,
    };
  } catch (error) {
    return {
      reachable: false,
      status: null,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function gatewayBindFromUrl(gatewayUrl: string): string {
  try {
    const url = new URL(gatewayUrl);
    return url.host || "127.0.0.1:18789";
  } catch {
    return "127.0.0.1:18789";
  }
}

function gatewayExposure(config: OpenClawConfig): Health["gateway"]["exposure"] {
  const bind = toStringOrNull(config.gateway?.bind)?.toLowerCase();
  if (!bind || bind === "loopback") return "localhost";
  if (bind === "lan") return "lan";
  return "unknown";
}

function gatewayAuthMode(config: OpenClawConfig): Health["gateway"]["auth_mode"] {
  const auth = toStringOrNull(config.gateway?.auth)?.toLowerCase();
  return auth === "none" ? "none" : "token";
}

function taskStatusToRunStatus(status: string | null): Run["status"] {
  if (status === "queued") return "queued";
  if (status === "running") return "running";
  if (status === "succeeded") return "succeeded";
  if (status === "cancelled") return "cancelled";
  if (status === "failed" || status === "timed_out" || status === "lost") return "failed";
  return "blocked";
}

function runtimeToTrigger(runtime: string | null): Run["trigger_type"] {
  if (runtime === "cron") return "cron";
  if (runtime === "subagent") return "agent";
  if (runtime === "cli") return "user";
  return "system";
}

function summarizeTask(row: TaskRow): string {
  const text = row.label || row.progress_summary || row.terminal_summary || row.task || row.task_id;
  const firstLine = text.split("\n").find((line) => line.trim())?.trim() || row.task_id;
  return firstLine.length > 160 ? `${firstLine.slice(0, 157)}...` : firstLine;
}

function agentIdForTask(row: TaskRow): string {
  return (
    row.agent_id ||
    parseAgentIdFromSessionKey(row.child_session_key) ||
    parseAgentIdFromSessionKey(row.requester_session_key) ||
    parseAgentIdFromSessionKey(row.owner_key) ||
    "main"
  );
}

function buildRuns(rows: TaskRow[], agentNames: Map<string, string>): Run[] {
  return rows.map((row) => {
    const agentId = agentIdForTask(row);
    const startedMs = row.started_at ?? row.created_at ?? row.last_event_at ?? Date.now();
    const endedMs = row.ended_at;
    const durationMs = endedMs && startedMs ? Math.max(0, endedMs - startedMs) : null;
    const status = taskStatusToRunStatus(row.status);
    return {
      run_id: row.run_id || row.source_id || row.task_id,
      task_id: row.task_id,
      agent_id: agentId,
      agent_display_name: agentNames.get(agentId) ?? agentId,
      session_id:
        parseSessionIdFromSessionKey(row.child_session_key) ||
        parseSessionIdFromSessionKey(row.requester_session_key) ||
        row.owner_key ||
        row.task_id,
      trace_id: null,
      actor_id: row.requester_session_key || row.owner_key || "openclaw",
      trigger_type: runtimeToTrigger(row.runtime),
      status,
      started_at: toIso(startedMs) ?? new Date().toISOString(),
      ended_at: toIso(endedMs),
      duration_ms: durationMs,
      cost_usd: null,
      risk_tier: status === "failed" ? "orange" : "green",
      policy_version: "openclaw-live-readonly",
      summary: summarizeTask(row),
      why_summary: "Derived from the local OpenClaw task registry and session state.",
      correlation_confidence: "derived",
      evidence_count: 0,
      events_count: 0,
      side_effect_count: 0,
      artifacts_count: 0,
    };
  });
}

function buildAgents(params: {
  config: OpenClawConfig;
  stateDir: string;
  sessionsByAgent: Map<string, SessionRow[]>;
  runsByAgent: Map<string, Run[]>;
}): Agent[] {
  const configured = configuredAgents(params.config);
  const configuredById = new Map(
    configured
      .map((agent) => [toStringOrNull(agent.id), agent] as const)
      .filter((entry): entry is readonly [string, OpenClawAgentConfig] => Boolean(entry[0])),
  );
  const ids = new Set<string>([
    ...configuredById.keys(),
    ...listAgentIdsOnDisk(params.stateDir),
  ]);
  const defaults = params.config.agents?.defaults ?? {};
  const defaultModel = splitModel(defaults.model);
  const agents: Agent[] = [...ids].sort((a, b) => a.localeCompare(b)).map((id) => {
    const cfg = configuredById.get(id);
    const sessions = params.sessionsByAgent.get(id) ?? [];
    const runs = params.runsByAgent.get(id) ?? [];
    const lastSessionMs = sessions[0] ? Date.parse(sessions[0].started_at) : null;
    const lastRunMs = runs[0] ? Date.parse(runs[0].started_at) : null;
    const lastActivityMs = Math.max(lastSessionMs ?? 0, lastRunMs ?? 0) || null;
    const model = splitModel(cfg?.model ?? defaults.model);
    const sandbox = mapSandbox(cfg?.sandbox);
    const tools = Array.isArray(cfg?.tools) ? cfg.tools.map(String) : [];
    const workspace =
      toStringOrNull(cfg?.workspace) ??
      toStringOrNull(defaults.workspace) ??
      join(params.stateDir, "agents", id);
    const onDisk = existsSync(join(params.stateDir, "agents", id));
    return {
      agent_id: id,
      display_name: formatDisplayName(id, cfg?.name),
      role: cfg?.heartbeat ? "scheduled agent" : "agent",
      owner: null,
      workspace_path: expandHome(workspace),
      model_provider: model.provider || defaultModel.provider,
      model_name: model.model || defaultModel.model,
      status: mapAgentStatus(
        lastActivityMs,
        runs.some((run) => run.status === "running" || run.status === "queued"),
      ),
      is_configured: configuredById.has(id),
      is_on_disk: onDisk,
      is_stale: lastActivityMs ? Date.now() - lastActivityMs > 30 * 24 * 60 * 60 * 1000 : !onDisk,
      last_activity_at: toIso(lastActivityMs),
      risk_tier: sandbox === "off" ? "orange" : "green",
      sandbox,
      workspace_isolation: workspace.includes(id) ? "strict" : "shared",
      host_path_escape: false,
      configured_tools: tools,
      effective_tools: tools,
      observed_tools: [],
      sessions_count: sessions.length,
      runs_count: runs.length,
      evidence_count: 0,
      conflict: {
        has: !configuredById.has(id),
        reason: !configuredById.has(id) ? "Agent exists on disk but is not configured in openclaw.json." : undefined,
        recommendation: !configuredById.has(id) ? "investigate" : undefined,
      },
    };
  });
  const statusRank: Record<Agent["status"], number> = {
    active: 5,
    idle: 4,
    unknown: 3,
    stale: 2,
    archived: 1,
  };
  return agents.sort((a, b) => {
    if (a.is_configured !== b.is_configured) return a.is_configured ? -1 : 1;
    const statusDelta = statusRank[b.status] - statusRank[a.status];
    if (statusDelta !== 0) return statusDelta;
    const aActivity = a.last_activity_at ? Date.parse(a.last_activity_at) : 0;
    const bActivity = b.last_activity_at ? Date.parse(b.last_activity_at) : 0;
    if (aActivity !== bActivity) return bActivity - aActivity;
    return a.agent_id.localeCompare(b.agent_id);
  });
}

function readLiveInventoryUncached(): LiveInventory {
  const stateDir = getOpenClawStateDir();
  const gatewayUrl = getOpenClawGatewayUrl();
  const config = readOpenClawConfig(stateDir);
  const gateway = probeGateway(gatewayUrl);
  const { rows: taskRows, status: taskDbStatus } = readTaskRows(stateDir);
  const configuredIds = configuredAgents(config)
    .map((agent) => toStringOrNull(agent.id))
    .filter((id): id is string => Boolean(id));
  const allIds = new Set([...configuredIds, ...listAgentIdsOnDisk(stateDir)]);
  const sessionsByAgent = new Map<string, SessionRow[]>();
  for (const id of allIds) {
    sessionsByAgent.set(id, readSessionsForAgent(stateDir, id));
  }
  const agentNames = new Map<string, string>(
    configuredAgents(config)
      .map((agent) => {
        const id = toStringOrNull(agent.id);
        return id ? [id, formatDisplayName(id, agent.name)] : null;
      })
      .filter((entry): entry is [string, string] => Boolean(entry)),
  );
  const runs = buildRuns(taskRows, agentNames);
  const runsByAgent = new Map<string, Run[]>();
  for (const run of runs) {
    const agentRuns = runsByAgent.get(run.agent_id) ?? [];
    agentRuns.push(run);
    runsByAgent.set(run.agent_id, agentRuns);
  }
  for (const sessions of sessionsByAgent.values()) {
    for (const session of sessions) {
      session.runs_count = runs.filter((run) => run.session_id === session.session_id).length;
    }
  }
  const agents = buildAgents({ config, stateDir, sessionsByAgent, runsByAgent });
  const activityCandidates = [
    ...runs.map((run) => Date.parse(run.started_at)),
    ...[...sessionsByAgent.values()].flatMap((sessions) =>
      sessions.map((session) => Date.parse(session.started_at)),
    ),
  ].filter((value) => Number.isFinite(value));
  return {
    agents,
    sessionsByAgent,
    runs,
    taskDbStatus,
    taskRowsRead: taskRows.length,
    newestActivityMs: activityCandidates.length ? Math.max(...activityCandidates) : null,
    stateDir,
    gatewayUrl,
    gatewayReachable: gateway.reachable,
    gatewayStatus: gateway.status,
    gatewayError: gateway.error,
    gatewayBind: gatewayBindFromUrl(gatewayUrl),
    gatewayAuthMode: gatewayAuthMode(config),
    gatewayExposure: gatewayExposure(config),
  };
}

function readLiveInventory(): LiveInventory {
  const now = Date.now();
  if (inventoryCache && inventoryCache.expiresAt > now) return inventoryCache.value;
  const value = readLiveInventoryUncached();
  inventoryCache = { expiresAt: now + LIVE_CACHE_TTL_MS, value };
  return value;
}

function liveHealth(): Health {
  const inventory = readLiveInventory();
  const staleAgents = inventory.agents.filter((agent) => agent.is_stale).length;
  const unknownAgents = inventory.agents.filter((agent) => !agent.is_configured).length;
  const sessionsIndexed = [...inventory.sessionsByAgent.values()].reduce(
    (total, sessions) => total + sessions.length,
    0,
  );
  const lastSyncAt = toIso(inventory.newestActivityMs) ?? new Date().toISOString();
  const failedRuns24h = inventory.runs.filter((run) => {
    const started = Date.parse(run.started_at);
    return run.status === "failed" && Date.now() - started < 24 * 60 * 60 * 1000;
  }).length;
  return {
    service: {
      name: "ClawOps Control Tower",
      version: "0.1.0-local-openclaw",
      started_at: LIVE_STARTED_AT,
      last_sync_at: lastSyncAt,
    },
    gateway: {
      reachable: inventory.gatewayReachable,
      bind: inventory.gatewayBind,
      exposure: inventory.gatewayExposure,
      auth_mode: inventory.gatewayAuthMode,
    },
    otel: { status: "unavailable", endpoint: null },
    inventory: {
      agents_configured: inventory.agents.filter((agent) => agent.is_configured).length,
      agents_on_disk: inventory.agents.filter((agent) => agent.is_on_disk).length,
      agents_stale: staleAgents,
      agents_unknown: unknownAgents,
      sessions_indexed: sessionsIndexed,
    },
    pipeline: {
      task_db: inventory.taskDbStatus,
      correlation: "partial",
      redaction: "best_effort",
    },
    totals: {
      pending_approvals: 0,
      unresolved_conflicts: unknownAgents,
      high_risk_events_24h: 0,
      blocked_actions_24h: failedRuns24h,
    },
    data_freshness: {
      live_state_seconds: inventory.newestActivityMs
        ? Math.max(0, Math.round((Date.now() - inventory.newestActivityMs) / 1000))
        : null,
      file_evidence_seconds: inventory.newestActivityMs
        ? Math.max(0, Math.round((Date.now() - inventory.newestActivityMs) / 1000))
        : null,
      otel_seconds: null,
      correlation_status: "partial",
    },
    trust_checklist: [
      {
        id: "gateway_reachable",
        title: "Gateway reachable",
        detail: inventory.gatewayReachable
          ? `OpenClaw Gateway responded from ${inventory.gatewayUrl}.`
          : `OpenClaw Gateway did not respond from ${inventory.gatewayUrl}.`,
        ok: inventory.gatewayReachable,
      },
      {
        id: "openclaw_state_readable",
        title: "OpenClaw state readable",
        detail: `Read-only inventory from ${inventory.stateDir}.`,
        ok: existsSync(join(inventory.stateDir, "openclaw.json")),
      },
      {
        id: "agents_loaded",
        title: "Agent registry loaded",
        detail: `${inventory.agents.length} agents indexed from local OpenClaw.`,
        ok: inventory.agents.length > 0,
      },
      {
        id: "sessions_indexed",
        title: "Sessions indexed",
        detail: `${sessionsIndexed} session entries indexed from local stores.`,
        ok: sessionsIndexed > 0,
      },
      {
        id: "task_db_readable",
        title: "Task DB readable",
        detail: `${inventory.taskRowsRead} recent task runs read from tasks/runs.sqlite.`,
        ok: inventory.taskDbStatus === "ok",
      },
      {
        id: "vercel_mock_guard",
        title: "Vercel mock guard",
        detail: "Live OpenClaw reads are disabled automatically when VERCEL is set.",
        ok: !isVercelRuntime(),
      },
    ],
  };
}

export const openClawLiveStore = {
  listAgents: (): Agent[] => readLiveInventory().agents,
  getAgent: (id: string): Agent | null =>
    readLiveInventory().agents.find((agent) => agent.agent_id === id) ?? null,
  agentSessions: (id: string): SessionRow[] => readLiveInventory().sessionsByAgent.get(id) ?? [],
  agentRuns: (id: string): Run[] =>
    readLiveInventory().runs.filter((run) => run.agent_id === id),
  listRuns: (): Run[] => readLiveInventory().runs,
  getRun: (id: string): Run | null =>
    readLiveInventory().runs.find((run) => run.run_id === id) ?? null,
  runEvents: (): Event[] => [],
  runClaims: (): Claim[] => [],
  runEdges: (): CorrelationEdge[] => [],
  runPolicyDecisions: (): PolicyDecisionRecord[] => [],
  health: liveHealth,
  sync: () => {
    clearOpenClawLiveCache();
    const inventory = readLiveInventory();
    return {
      synced_at: new Date().toISOString(),
      mode: "live",
      gateway_url: inventory.gatewayUrl,
      state_dir: inventory.stateDir,
      agents_count: inventory.agents.length,
      runs_count: inventory.runs.length,
    };
  },
};
