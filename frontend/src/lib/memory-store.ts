import {
  agents,
  auditLogRecords,
  approvals as seedApprovals,
  buildHealth,
  claims,
  correlationEdges,
  events,
  evidenceRecords,
  policyDecisions,
  runs,
} from "./fixtures/seed";
import {
  buildGovernancePolicy,
  GOVERNANCE_POLICY_VERSION,
} from "./governance";
import {
  mockChatReply,
  pmState,
  type ChatMessage,
  type FounderInboxItem,
  type InboxDecisionAction,
  type PMState,
} from "./mock-pm-state";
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
  type PMOSAssignmentFilters,
  type PMOSAutonomyPatchInput,
  type PMOSGoalCreateInput,
  type PMOSGoalPatchInput,
  type PMOSPlanInput,
  type PMOSRefineRequirementsInput,
  type PMOSState,
} from "./mock-pm-os-state";
import type { Approval, AuditLogRecord } from "@/types/entities";

const approvalsState: Approval[] = seedApprovals.map((approval) => ({ ...approval }));
const auditLogState: AuditLogRecord[] = auditLogRecords.map((entry) => ({ ...entry }));
let founderState: PMState = {
  ...pmState,
  inbox: pmState.inbox.map((item) => ({ ...item })),
  goals: pmState.goals.map((goal) => ({
    ...goal,
    success_criteria: [...goal.success_criteria],
  })),
  requirements: pmState.requirements.map((requirement) => ({ ...requirement })),
  missions: pmState.missions.map((mission) => ({
    ...mission,
    plan: mission.plan.map((step) => ({ ...step })),
  })),
  taskContracts: pmState.taskContracts.map((contract) => ({
    ...contract,
    scope: {
      included: [...contract.scope.included],
      excluded: [...contract.scope.excluded],
    },
    constraints: [...contract.constraints],
    allowed_tools: [...contract.allowed_tools],
    forbidden_tools: [...contract.forbidden_tools],
    expected_artifacts: [...contract.expected_artifacts],
    acceptance_criteria: [...contract.acceptance_criteria],
    approval_gates: [...contract.approval_gates],
    stop_conditions: [...contract.stop_conditions],
    evidence_refs: [...contract.evidence_refs],
  })),
  assignments: pmState.assignments.map((assignment) => ({
    ...assignment,
    assignee: { ...assignment.assignee },
    blocker: assignment.blocker ? { ...assignment.blocker } : undefined,
    progress_updates: assignment.progress_updates.map((update) => ({
      ...update,
      evidence_refs: [...update.evidence_refs],
    })),
    evidence_summary: assignment.evidence_summary.map((summary) => ({
      ...summary,
      evidence_refs: [...summary.evidence_refs],
    })),
  })),
  reviewContracts: pmState.reviewContracts.map((contract) => ({
    ...contract,
    reviewer: { ...contract.reviewer },
    criteria: contract.criteria.map((criterion) => ({ ...criterion })),
    evidence_required: [...contract.evidence_required],
  })),
  reviewResults: pmState.reviewResults.map((result) => ({
    ...result,
    passed_criteria: [...result.passed_criteria],
    failed_criteria: [...result.failed_criteria],
    evidence_refs: [...result.evidence_refs],
  })),
  chatTranscript: pmState.chatTranscript.map((message) => ({ ...message })),
};
let pmOsState: PMOSState = clonePMOSState();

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

function normalizeInboxAction(
  value: unknown,
  fallback: InboxDecisionAction = "ask_pm_to_replan",
): InboxDecisionAction {
  return typeof value === "string" && INBOX_DECISION_ACTIONS.has(value as InboxDecisionAction)
    ? (value as InboxDecisionAction)
    : fallback;
}

function nextAuditId(): string {
  return `audit_mem_${Date.now().toString(36)}_${(auditLogState.length + 1)
    .toString()
    .padStart(4, "0")}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export const memoryStore = {
  listAgents: () => agents,
  getAgent: (id: string) => agents.find((agent) => agent.agent_id === id) ?? null,
  agentSessions: (id: string) => {
    const agent = agents.find((item) => item.agent_id === id);
    if (!agent) return [];
    return Array.from({ length: Math.min(agent.sessions_count, 8) }, (_, i) => ({
      session_id: `sess_${id}_${i}`,
      started_at: new Date(Date.now() - (i + 1) * 3_600_000).toISOString(),
      ended_at:
        i === 0
          ? null
          : new Date(Date.now() - (i + 1) * 3_600_000 + 600_000).toISOString(),
      runs_count: Math.max(1, Math.floor((agent.runs_count / 10) * (i + 1))),
    }));
  },
  agentRuns: (id: string) => runs.filter((run) => run.agent_id === id),
  listRuns: () => runs,
  getRun: (id: string) => runs.find((run) => run.run_id === id) ?? null,
  runEvents: (id: string) => events.filter((event) => event.run_id === id),
  runClaims: (id: string) =>
    claims.filter(
      (claim) =>
        (claim.subject_type === "run" && claim.subject_id === id) ||
        events.some((event) => event.run_id === id && claim.subject_id === event.event_id),
    ),
  runEdges: (id: string) =>
    correlationEdges.filter(
      (edge) =>
        (edge.from_type === "run" && edge.from_id === id) ||
        (edge.to_type === "run" && edge.to_id === id) ||
        events.some(
          (event) =>
            event.run_id === id &&
            (edge.from_id === event.event_id || edge.to_id === event.event_id),
        ),
    ),
  runPolicyDecisions: (id: string) =>
    policyDecisions.filter((decision) =>
      events.some((event) => event.run_id === id && event.event_id === decision.event_id),
    ),
  listApprovals: () => approvalsState.slice(),
  getApproval: (id: string) =>
    approvalsState.find((approval) => approval.approval_id === id) ?? null,
  upsertApproval: (approval: Approval): Approval => {
    const idx = approvalsState.findIndex((item) => item.approval_id === approval.approval_id);
    const existing = idx === -1 ? null : approvalsState[idx]!;
    const illicitPMAgentDecision =
      existing?.requested_by_actor_id === "pm-agent" &&
      existing.decided_by_actor_id === "pm-agent";
    if (existing && existing.status !== "pending" && !illicitPMAgentDecision) return existing;

    const next: Approval = {
      ...existing,
      ...approval,
      requested_at: existing?.requested_at ?? approval.requested_at,
      decided_by_actor_id: null,
      decided_at: null,
      approver_ref: null,
      status: "pending",
      pm_agent_metadata:
        approval.pm_agent_metadata && existing?.pm_agent_metadata
          ? {
              ...approval.pm_agent_metadata,
              created_by_run_id: existing.pm_agent_metadata.created_by_run_id,
            }
          : approval.pm_agent_metadata,
    };

    if (idx === -1) approvalsState.push(next);
    else approvalsState[idx] = next;
    return next;
  },
  decideApproval: (
    id: string,
    inputOrDecision: ApprovalDecisionInput | "approve" | "deny",
    maybeActor?: string,
  ): Approval | null => {
    const idx = approvalsState.findIndex((approval) => approval.approval_id === id);
    if (idx === -1) return null;
    const current = approvalsState[idx]!;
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
    approvalsState[idx] = next;
    return next;
  },
  getEvidence: (id: string) =>
    evidenceRecords.find(
      (record) => record.evidence_id === id || record.source_record_id === id,
    ) ?? null,
  listAuditLog: () =>
    auditLogState.slice().sort((a, b) => b.occurred_at.localeCompare(a.occurred_at)),
  auditLog: () =>
    auditLogState.slice().sort((a, b) => b.occurred_at.localeCompare(a.occurred_at)),
  recordAudit: (input: Omit<AuditLogRecord, "audit_id" | "occurred_at">) => {
    const record: AuditLogRecord = {
      audit_id: nextAuditId(),
      occurred_at: nowIso(),
      ...input,
    };
    auditLogState.push(record);
    return record;
  },
  health: () => {
    const pending = approvalsState.filter((approval) => approval.status === "pending").length;
    const conflicts = agents.filter((agent) => agent.conflict.has).length;
    return buildHealth({
      pendingApprovals: pending,
      unresolvedConflicts: conflicts,
      auditLogCount: auditLogState.length,
    });
  },
  governancePolicy: () => buildGovernancePolicy({ auditLog: auditLogState }),
  governanceMatrix: () =>
    agents.map((agent) => ({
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
  founderHQ: () => founderState,
  decideInboxItem: (
    id: string,
    input: { selectedOptionId: InboxDecisionAction | null; reason?: string; actor?: string },
  ): FounderInboxItem | null => {
    const idx = founderState.inbox.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    const current = founderState.inbox[idx]!;
    if (current.status !== "open") return current;
    const decisionAction = normalizeInboxAction(
      input.selectedOptionId,
      current.pm_recommendation.option_id,
    );
    const next: FounderInboxItem = {
      ...current,
      status: "done",
      decided_at: nowIso(),
    };
    founderState = {
      ...founderState,
      inbox: founderState.inbox.map((item) => (item.id === id ? next : item)),
      pmHealth: {
        ...founderState.pmHealth,
        last_sync_at: nowIso(),
      },
    };
    memoryStore.recordAudit({
      actor_id: input.actor ?? "founder",
      actor_mode: "operator",
      action: "inbox.decide",
      target_type: "approval",
      target_id: id,
      outcome: "allowed",
      policy_version: GOVERNANCE_POLICY_VERSION,
      reason: `${current.title} decided: ${decisionAction}`,
      redaction_applied: true,
      request_id: `mem_${id}`,
    });
    return next;
  },
  appendPMConversation: (promptText: string): ChatMessage => {
    const founderCreatedAt = nowIso();
    const founderMessage: ChatMessage = {
      id: `msg_founder_${Date.now()}`,
      role: "founder",
      text: promptText,
      created_at: founderCreatedAt,
    };
    const generated = mockChatReply(promptText);
    const reply: ChatMessage = {
      ...generated,
      id: `msg_pm_${Date.now()}`,
      created_at: new Date(Date.parse(founderCreatedAt) + 1).toISOString(),
    };
    founderState = {
      ...founderState,
      chatTranscript: [...founderState.chatTranscript, founderMessage, reply],
      pmHealth: {
        ...founderState.pmHealth,
        last_sync_at: reply.created_at,
      },
    };
    return reply;
  },
  listPMOSGoals: () => listPMOSGoals(pmOsState),
  createPMOSGoal: (input: PMOSGoalCreateInput) => {
    const result = applyCreatePMOSGoal(pmOsState, input);
    pmOsState = result.state;
    return result.data;
  },
  getPMOSGoal: (id: string) => getPMOSGoalCommandState(pmOsState, id),
  patchPMOSGoal: (id: string, input: PMOSGoalPatchInput) => {
    const result = applyPatchPMOSGoal(pmOsState, id, input);
    pmOsState = result.state;
    return result.data;
  },
  refinePMOSRequirements: (id: string, input: PMOSRefineRequirementsInput) => {
    const result = applyRefinePMOSRequirements(pmOsState, id, input);
    pmOsState = result.state;
    return result.data;
  },
  planPMOSGoal: (id: string, input: PMOSPlanInput) => {
    const result = applyPlanPMOSGoal(pmOsState, id, input);
    pmOsState = result.state;
    return result.data;
  },
  listPMOSAssignments: (filters?: PMOSAssignmentFilters) =>
    listPMOSAssignments(pmOsState, filters),
  getPMOSAssignment: (id: string) => getPMOSAssignmentDetail(pmOsState, id),
  getPMOSAssignmentDashboard: () => getPMOSAssignmentDashboard(pmOsState),
  getPMOSGoalAutonomy: (goalId: string) => getPMOSGoalAutonomy(pmOsState, goalId),
  patchPMOSGoalAutonomy: (goalId: string, input: PMOSAutonomyPatchInput) => {
    const result = applyPatchPMOSAutonomy(pmOsState, goalId, input);
    pmOsState = result.state;
    return result.data;
  },
  getPMOSAutonomyLedger: (goalId?: string) => getPMOSAutonomyLedger(pmOsState, goalId),
  getPMOSOrgHealth: () => getPMOSOrgHealth(pmOsState),
  getPMOSOrgDelegation: () => getPMOSOrgDelegation(pmOsState),
  getPMOSSubPMProposals: () => getPMOSSubPMProposals(pmOsState),
  sync: () => ({
    synced_at: nowIso(),
    db_path: "memory:fallback",
  }),
  diagnostics: () => ({
    store: "memory",
    sqlite: false,
  }),
};
