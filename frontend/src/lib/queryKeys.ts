export const qk = {
  health: () => ["health"] as const,
  localAccess: () => ["local-access"] as const,
  agents: () => ["agents"] as const,
  agent: (id: string) => ["agents", id] as const,
  agentSessions: (id: string) => ["agents", id, "sessions"] as const,
  agentRuns: (id: string) => ["agents", id, "runs"] as const,
  runs: () => ["runs"] as const,
  run: (id: string) => ["runs", id] as const,
  runEvents: (id: string) => ["runs", id, "events"] as const,
  runClaims: (id: string) => ["runs", id, "claims"] as const,
  runEdges: (id: string) => ["runs", id, "edges"] as const,
  approvals: () => ["approvals"] as const,
  approval: (id: string) => ["approvals", id] as const,
  auditLog: () => ["audit-log"] as const,
  governancePolicy: () => ["governance", "policy"] as const,
  governanceMatrix: () => ["governance", "matrix"] as const,
  evidence: (id: string, raw: boolean, mode: string) =>
    ["evidence", id, raw ? "raw" : "redacted", mode] as const,
  founderHQ: () => ["founder-hq"] as const,
  goals: () => ["goals"] as const,
  goal: (id: string) => ["goals", id] as const,
  pmAgent: () => ["pm-agent"] as const,
  pmAgentTraces: (runId?: string, goalId?: string, limit?: number) =>
    ["pm-agent", "traces", runId ?? "", goalId ?? "", limit ?? ""] as const,
  pmAgentSnapshots: (runId?: string, goalId?: string, limit?: number) =>
    ["pm-agent", "snapshots", runId ?? "", goalId ?? "", limit ?? ""] as const,
  pmAgentVectorMemory: (
    query: string,
    goalId?: string,
    runId?: string,
    limit?: number,
  ) => ["pm-agent", "vector-memory", query, goalId ?? "", runId ?? "", limit ?? ""] as const,
  requirements: (goalId?: string) =>
    goalId ? (["requirements", goalId] as const) : (["requirements"] as const),
  assignments: (goalId?: string) =>
    goalId ? (["assignments", goalId] as const) : (["assignments"] as const),
  autonomy: (scopeId?: string) =>
    scopeId ? (["autonomy", scopeId] as const) : (["autonomy"] as const),
  org: () => ["org"] as const,
};
