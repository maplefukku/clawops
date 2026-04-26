import type { PMState } from "@/lib/mock-pm-state";
import type {
  PMOSGoalAutonomyState,
  PMOSGoalCommandState,
} from "@/lib/mock-pm-os-state";

type DomainGoal = PMState["domainGoals"][number];
type FounderGoal = PMState["goals"][number];
type DomainMission = PMState["goalMissions"][number];
type FounderMission = PMState["missions"][number];
type DomainTaskContract = PMState["domainTaskContracts"][number];
type FounderTaskContract = PMState["taskContracts"][number];
type DomainAssignment = PMState["domainAssignments"][number];
type FounderAssignment = PMState["assignments"][number];
type DomainInboxItem = PMState["goalInbox"][number];
type FounderInboxItem = PMState["inbox"][number];

export type PMContextPackOptions = {
  includeCompletedMissions?: boolean;
  maxMissions?: number;
  maxBlockedItems?: number;
  maxHumanDecisions?: number;
  maxEvidenceRefs?: number;
  maxRecommendedActions?: number;
};

export type PMContextPack = {
  goal?: PMOSGoalCommandState["goal"];
  requirements?: PMOSGoalCommandState["requirements"];
  constraints?: PMOSGoalCommandState["constraints"];
  missions?: PMOSGoalCommandState["missions"];
  task_contracts?: PMOSGoalCommandState["task_contracts"];
  assignments?: PMOSGoalCommandState["assignments"];
  pending_decisions?: PMOSGoalCommandState["pending_decisions"];
  deliverables?: PMOSGoalCommandState["deliverables"];
  autonomy?: {
    envelope: PMOSGoalAutonomyState["envelope"] | null;
    standing_orders: PMOSGoalAutonomyState["standing_orders"];
    initiatives: PMOSGoalAutonomyState["initiatives"];
    budget_usage: PMOSGoalAutonomyState["budget_usage"] | null;
    recommended_adjustments: PMOSGoalAutonomyState["recommended_adjustments"];
  };
  goal_brief: {
    goal_id: string;
    title: string;
    desired_outcome: string | null;
    status: string;
    priority: string | null;
    owner: string | null;
    pm_agent_id: string | null;
    target_end_at: string | null;
    success_criteria: string[];
  };
  active_constraints: {
    id: string;
    name: string;
    summary: string;
    severity: string;
    source: string;
    enforcement_mode: string;
  }[];
  current_missions: {
    mission_id: string;
    title: string;
    status: string;
    priority: string | null;
    owner: string | null;
    summary: string;
    next_checkpoint_at: string | null;
    blockers: string[];
    active_assignment_ids: string[];
    blocked_assignment_ids: string[];
    under_review_assignment_ids: string[];
    evidence_refs: string[];
  }[];
  blocked_items: {
    id: string;
    type: "mission" | "task_contract" | "assignment" | "inbox";
    title: string;
    reason: string;
    owner: string | null;
    mission_id: string | null;
    requires_human: boolean;
    policy_related: boolean;
    evidence_refs: string[];
  }[];
  human_required_decisions: {
    id: string;
    type: string;
    title: string;
    priority: string;
    risk: string;
    why_human_needed: string;
    pm_recommendation: string;
    options: { id: string; label: string; expected_effect: string }[];
    due_at: string | null;
    blocks: string[];
    evidence_refs: string[];
  }[];
  policy_boundaries: {
    autonomy_level: number | null;
    allowed_initiatives: string[];
    approval_required_actions: string[];
    approval_gates: string[];
    forbidden_tools: string[];
    standing_orders: {
      id: string;
      title: string;
      instruction: string;
      priority: string;
    }[];
    budget_limits: Record<string, unknown>;
    parallelism_limits: Record<string, unknown>;
    interrupt_rules: Record<string, unknown>;
    kill_switches: string[];
    capability_limits: {
      participant_id: string;
      capability: string;
      limitations: string[];
      requires_approval_for: string[];
    }[];
    responsibility_boundaries: {
      id: string;
      participant_id: string;
      status: string;
      allowed_actions: string[];
      approval_required_actions: string[];
    }[];
    redaction: {
      raw_logs_included: false;
      evidence_mode: "refs_only";
    };
  };
  relevant_evidence_refs: {
    ref: string;
    used_for: string[];
    source_types: string[];
    source_ids: string[];
  }[];
  recommended_next_pm_actions: {
    id: string;
    action: string;
    reason: string;
    owner: string | null;
    related_refs: string[];
    requires_human: boolean;
  }[];
};

type EvidenceBucket = {
  ref: string;
  score: number;
  usedFor: Set<string>;
  sourceTypes: Set<string>;
  sourceIds: Set<string>;
};

const DEFAULT_LIMITS = {
  maxMissions: 6,
  maxBlockedItems: 8,
  maxHumanDecisions: 6,
  maxEvidenceRefs: 16,
  maxRecommendedActions: 8,
};

const DONE_STATUSES = new Set([
  "done",
  "completed",
  "satisfied",
  "accepted",
  "verified",
  "cancelled",
  "failed",
  "archived",
]);

const BLOCKED_STATUSES = new Set([
  "blocked",
  "waiting_on_human",
  "blocked_by_policy",
]);

const REVIEW_STATUSES = new Set([
  "submitted",
  "in_review",
  "under_review",
  "human_review",
  "peer_review",
  "pm_review",
  "needs_revision",
  "requires_human_review",
]);

const PRIORITY_WEIGHT: Record<string, number> = {
  blocking: 0,
  urgent: 0,
  p0: 0,
  high: 1,
  p1: 1,
  normal: 2,
  p2: 2,
  low: 3,
  p3: 3,
};

const RISK_WEIGHT: Record<string, number> = {
  black: 0,
  red: 1,
  high: 1,
  orange: 2,
  medium: 2,
  yellow: 3,
  low: 3,
  green: 4,
};

export function buildPMOSContextPack(
  snapshot: PMOSGoalCommandState,
  autonomy: PMOSGoalAutonomyState | null = null,
  opts: PMContextPackOptions = {},
): PMContextPack {
  const limits = { ...DEFAULT_LIMITS, ...opts };
  const participantById = new Map(
    snapshot.participants.map((participant) => [
      participant.participant_id,
      participant,
    ]),
  );
  const missionById = new Map(
    snapshot.missions.map((mission) => [mission.mission_id, mission]),
  );
  const taskById = new Map(
    snapshot.task_contracts.map((contract) => [
      contract.task_contract_id,
      contract,
    ]),
  );
  const requirementById = new Map(
    snapshot.requirements.map((requirement) => [
      requirement.requirement_id,
      requirement,
    ]),
  );

  const evidence = new Map<string, EvidenceBucket>();
  const addEvidence = (
    refs: readonly string[],
    usedFor: string,
    sourceType: string,
    sourceId: string,
    score = 1,
  ) => addEvidenceRefs(evidence, refs, usedFor, sourceType, sourceId, score);

  for (const requirement of snapshot.requirements) {
    addEvidence(
      requirement.evidence_refs,
      requirement.title,
      "requirement",
      requirement.requirement_id,
      requirement.priority === "p0" ? 3 : 1,
    );
  }
  for (const capability of snapshot.capabilities) {
    addEvidence(
      capability.evidence_refs,
      capability.display_name,
      "capability",
      capability.capability_id,
      capability.requires_approval_for.length > 0 ? 2 : 1,
    );
  }
  for (const decision of snapshot.pending_decisions) {
    addEvidence(
      decision.evidence_refs,
      decision.title,
      "human_required_decision",
      decision.inbox_item_id,
      5,
    );
  }
  for (const deliverable of snapshot.deliverables) {
    addEvidence(
      deliverable.evidence_refs,
      deliverable.title,
      "deliverable",
      deliverable.deliverable_id,
      deliverable.status === "accepted" ? 1 : 2,
    );
  }
  for (const initiative of autonomy?.initiatives ?? []) {
    addEvidence(
      initiative.evidence_refs,
      initiative.title,
      "pm_initiative",
      initiative.pm_initiative_id,
      initiative.status === "proposed" ? 3 : 2,
    );
  }
  for (const action of snapshot.recent_pm_actions) {
    addEvidence(
      action.evidence_refs,
      action.summary,
      "autonomy_ledger",
      action.autonomy_ledger_id,
      1,
    );
  }

  const currentMissions = snapshot.missions
    .map((mission) =>
      buildPMOSMissionContext({
        mission,
        snapshot,
        participantById,
        requirementById,
      }),
    )
    .filter((mission) => opts.includeCompletedMissions || !isDone(mission.status))
    .sort((a, b) => {
      const priority = priorityRank(a.priority) - priorityRank(b.priority);
      if (priority !== 0) return priority;
      return statusRank(a.status) - statusRank(b.status);
    });

  const humanRequiredDecisions = snapshot.pending_decisions
    .map((decision) => ({
      id: decision.inbox_item_id,
      type: decision.type,
      title: decision.title,
      priority: decision.priority,
      risk: decision.risk_tier,
      why_human_needed: decision.why_human_needed,
      pm_recommendation: decision.pm_recommendation,
      options: decision.options.map((option) => ({
        id: option.key,
        label: option.label,
        expected_effect: option.effect,
      })),
      due_at: decision.due_at,
      blocks: compact([
        decision.mission_id,
        decision.task_contract_id,
        decision.assignment_id,
      ]),
      evidence_refs: decision.evidence_refs,
    }))
    .sort((a, b) => {
      const priority = priorityRank(a.priority) - priorityRank(b.priority);
      if (priority !== 0) return priority;
      const risk = riskRank(a.risk) - riskRank(b.risk);
      if (risk !== 0) return risk;
      return compareNullableDates(a.due_at, b.due_at);
    });

  return {
    goal: snapshot.goal,
    requirements: snapshot.requirements,
    constraints: snapshot.constraints,
    missions: snapshot.missions,
    task_contracts: snapshot.task_contracts,
    assignments: snapshot.assignments,
    pending_decisions: snapshot.pending_decisions,
    deliverables: snapshot.deliverables,
    autonomy: {
      envelope: autonomy?.envelope ?? null,
      standing_orders: autonomy?.standing_orders ?? [],
      initiatives: autonomy?.initiatives ?? [],
      budget_usage: autonomy?.budget_usage ?? null,
      recommended_adjustments: autonomy?.recommended_adjustments ?? [],
    },
    goal_brief: buildPMOSGoalBrief(snapshot),
    active_constraints: snapshot.constraints
      .map((constraint) => ({
        id: constraint.constraint_id,
        name: constraint.name,
        summary: constraint.description,
        severity: constraint.severity,
        source: constraint.source,
        enforcement_mode: constraint.enforcement_mode,
      }))
      .sort((a, b) => priorityRank(a.severity) - priorityRank(b.severity)),
    current_missions: take(currentMissions, limits.maxMissions),
    blocked_items: take(
      buildPMOSBlockedItems({
        snapshot,
        missionById,
        taskById,
        participantById,
      }),
      limits.maxBlockedItems,
    ),
    human_required_decisions: take(
      humanRequiredDecisions,
      limits.maxHumanDecisions,
    ),
    policy_boundaries: buildPMOSPolicyBoundaries({
      snapshot,
      autonomy,
      participantById,
    }),
    relevant_evidence_refs: take(
      Array.from(evidence.values())
        .sort((a, b) => b.score - a.score || a.ref.localeCompare(b.ref))
        .map((entry) => ({
          ref: entry.ref,
          used_for: take(Array.from(entry.usedFor), 5),
          source_types: Array.from(entry.sourceTypes).sort(),
          source_ids: take(Array.from(entry.sourceIds).sort(), 8),
        })),
      limits.maxEvidenceRefs,
    ),
    recommended_next_pm_actions: take(
      buildPMOSRecommendedActions({
        snapshot,
        autonomy,
        taskById,
        participantById,
      }),
      limits.maxRecommendedActions,
    ),
  };
}

function buildPMOSGoalBrief(
  snapshot: PMOSGoalCommandState,
): PMContextPack["goal_brief"] {
  const owner =
    snapshot.participants.find(
      (participant) =>
        participant.participant_type === "human" &&
        participant.actor_ref === snapshot.goal.created_by_actor_id,
    ) ??
    snapshot.participants.find(
      (participant) => participant.participant_type === "human",
    ) ??
    null;

  return {
    goal_id: snapshot.goal.goal_id,
    title: snapshot.goal.title,
    desired_outcome: snapshot.goal.desired_outcome,
    status: snapshot.goal.status,
    priority: snapshot.goal.priority,
    owner: owner?.display_name ?? snapshot.goal.created_by_actor_id,
    pm_agent_id: snapshot.goal.pm_agent_id,
    target_end_at: snapshot.goal.target_end_at,
    success_criteria: snapshot.goal.success_criteria,
  };
}

function buildPMOSMissionContext({
  mission,
  snapshot,
  participantById,
  requirementById,
}: {
  mission: PMOSGoalCommandState["missions"][number];
  snapshot: PMOSGoalCommandState;
  participantById: Map<string, PMOSGoalCommandState["participants"][number]>;
  requirementById: Map<string, PMOSGoalCommandState["requirements"][number]>;
}): PMContextPack["current_missions"][number] {
  const missionTasks = snapshot.task_contracts.filter(
    (task) => task.mission_id === mission.mission_id,
  );
  const missionTaskIds = new Set(
    missionTasks.map((task) => task.task_contract_id),
  );
  const missionAssignments = snapshot.assignments.filter(
    (assignment) =>
      assignment.mission_id === mission.mission_id ||
      missionTaskIds.has(assignment.task_contract_id),
  );
  const missionDecisions = snapshot.pending_decisions.filter(
    (decision) => decision.mission_id === mission.mission_id,
  );
  const missionDeliverables = snapshot.deliverables.filter(
    (deliverable) => deliverable.mission_id === mission.mission_id,
  );
  const blockedAssignmentIds = missionAssignments
    .filter((assignment) => isBlocked(assignment.status))
    .map((assignment) => assignment.assignment_id);
  const reviewAssignmentIds = missionAssignments
    .filter((assignment) => isReviewStatus(assignment.status))
    .map((assignment) => assignment.assignment_id);
  const requirementEvidenceRefs = missionTasks.flatMap((task) =>
    task.requirement_ids.flatMap(
      (requirementId) => requirementById.get(requirementId)?.evidence_refs ?? [],
    ),
  );
  const blockers = compact([
    isBlocked(mission.status) ? mission.pm_rationale : null,
    ...missionTasks
      .filter((task) => isBlocked(task.status))
      .map((task) => `${task.title}: ${task.stop_conditions.join(", ")}`),
    ...missionAssignments
      .filter((assignment) => isBlocked(assignment.status))
      .map((assignment) => assignment.assignment_reason),
    ...missionDecisions.map((decision) => decision.why_human_needed),
  ]);

  return {
    mission_id: mission.mission_id,
    title: mission.title,
    status: mission.status,
    priority: mission.priority,
    owner: pmosParticipantName(participantById, mission.owner_participant_id),
    summary: mission.description,
    next_checkpoint_at: earliestDate([
      ...missionAssignments.map((assignment) => assignment.due_at),
      ...missionTasks.map((task) => task.deadline_at),
    ]),
    blockers: take(unique(blockers), 4),
    active_assignment_ids: take(
      missionAssignments
        .filter((assignment) => !blockedAssignmentIds.includes(assignment.assignment_id))
        .map((assignment) => assignment.assignment_id),
      8,
    ),
    blocked_assignment_ids: take(unique(blockedAssignmentIds), 8),
    under_review_assignment_ids: take(unique(reviewAssignmentIds), 8),
    evidence_refs: take(
      unique([
        ...requirementEvidenceRefs,
        ...missionDecisions.flatMap((decision) => decision.evidence_refs),
        ...missionDeliverables.flatMap((deliverable) => deliverable.evidence_refs),
      ]),
      8,
    ),
  };
}

function buildPMOSBlockedItems({
  snapshot,
  missionById,
  taskById,
  participantById,
}: {
  snapshot: PMOSGoalCommandState;
  missionById: Map<string, PMOSGoalCommandState["missions"][number]>;
  taskById: Map<string, PMOSGoalCommandState["task_contracts"][number]>;
  participantById: Map<string, PMOSGoalCommandState["participants"][number]>;
}): PMContextPack["blocked_items"] {
  const items: PMContextPack["blocked_items"] = [];
  const add = (item: PMContextPack["blocked_items"][number]) => items.push(item);

  for (const mission of snapshot.missions.filter((item) => isBlocked(item.status))) {
    add({
      id: mission.mission_id,
      type: "mission",
      title: mission.title,
      reason: mission.pm_rationale,
      owner: pmosParticipantName(participantById, mission.owner_participant_id),
      mission_id: mission.mission_id,
      requires_human: false,
      policy_related: false,
      evidence_refs: [],
    });
  }
  for (const task of snapshot.task_contracts.filter((item) => isBlocked(item.status))) {
    add({
      id: task.task_contract_id,
      type: "task_contract",
      title: task.title,
      reason: task.stop_conditions.join(", ") || task.objective,
      owner: null,
      mission_id: task.mission_id,
      requires_human: task.approval_gates.length > 0,
      policy_related: hasPMOSPolicyBoundary(task),
      evidence_refs: [],
    });
  }
  for (const assignment of snapshot.assignments.filter((item) => isBlocked(item.status))) {
    const task = taskById.get(assignment.task_contract_id);
    add({
      id: assignment.assignment_id,
      type: "assignment",
      title: task?.title ?? assignment.assignment_id,
      reason: assignment.assignment_reason,
      owner: pmosParticipantName(participantById, assignment.assignee_participant_id),
      mission_id: assignment.mission_id,
      requires_human: assignment.assignee_type === "human",
      policy_related: task ? hasPMOSPolicyBoundary(task) : false,
      evidence_refs: [],
    });
  }
  for (const decision of snapshot.pending_decisions) {
    add({
      id: decision.inbox_item_id,
      type: "inbox",
      title: decision.title,
      reason: decision.why_human_needed,
      owner: "human",
      mission_id: decision.mission_id,
      requires_human: true,
      policy_related: decision.type === "approval",
      evidence_refs: decision.evidence_refs,
    });
  }

  return items
    .filter((item) => !item.mission_id || missionById.has(item.mission_id))
    .filter(uniqueBy((item) => item.id))
    .sort((a, b) => Number(b.requires_human) - Number(a.requires_human));
}

function buildPMOSPolicyBoundaries({
  snapshot,
  autonomy,
  participantById,
}: {
  snapshot: PMOSGoalCommandState;
  autonomy: PMOSGoalAutonomyState | null;
  participantById: Map<string, PMOSGoalCommandState["participants"][number]>;
}): PMContextPack["policy_boundaries"] {
  const envelope = autonomy?.envelope ?? null;
  const approvalGates = unique(
    snapshot.task_contracts.flatMap((task) => task.approval_gates),
  );
  const forbiddenTools = unique(
    snapshot.task_contracts.flatMap((task) => task.forbidden_tools),
  );
  const capabilityLimits = snapshot.capabilities
    .filter(
      (capability) =>
        capability.limitations.length > 0 ||
        capability.requires_approval_for.length > 0,
    )
    .map((capability) => ({
      participant_id:
        pmosParticipantName(participantById, capability.participant_id) ??
        capability.participant_id,
      capability: capability.display_name,
      limitations: capability.limitations,
      requires_approval_for: capability.requires_approval_for,
    }));

  return {
    autonomy_level: envelope?.autonomy_level ?? null,
    allowed_initiatives: envelope?.allowed_initiatives ?? [],
    approval_required_actions: unique([
      ...(envelope?.approval_required_actions ?? []),
      ...approvalGates,
    ]),
    approval_gates: approvalGates,
    forbidden_tools: forbiddenTools,
    standing_orders: (autonomy?.standing_orders ?? [])
      .filter((order) => order.status === "active")
      .map((order) => ({
        id: order.standing_order_id,
        title: order.title,
        instruction: order.instruction,
        priority: order.priority,
      })),
    budget_limits: envelope?.budget_limits ?? {},
    parallelism_limits: envelope?.parallelism_limits ?? {},
    interrupt_rules: envelope?.interrupt_rules ?? {},
    kill_switches: envelope?.kill_switches ?? [],
    capability_limits: capabilityLimits,
    responsibility_boundaries: [],
    redaction: {
      raw_logs_included: false,
      evidence_mode: "refs_only",
    },
  };
}

function buildPMOSRecommendedActions({
  snapshot,
  autonomy,
  taskById,
  participantById,
}: {
  snapshot: PMOSGoalCommandState;
  autonomy: PMOSGoalAutonomyState | null;
  taskById: Map<string, PMOSGoalCommandState["task_contracts"][number]>;
  participantById: Map<string, PMOSGoalCommandState["participants"][number]>;
}): PMContextPack["recommended_next_pm_actions"] {
  const actions: PMContextPack["recommended_next_pm_actions"] = [];

  for (const decision of snapshot.pending_decisions) {
    actions.push({
      id: `decision:${decision.inbox_item_id}`,
      action: `Prepare the human decision packet for "${decision.title}".`,
      reason: decision.summary,
      owner: "pm",
      related_refs: decision.evidence_refs,
      requires_human: true,
    });
  }
  for (const assignment of snapshot.assignments.filter((item) => !isDone(item.status))) {
    const task = taskById.get(assignment.task_contract_id);
    actions.push({
      id: `assignment:${assignment.assignment_id}`,
      action: task
        ? `${isBlocked(assignment.status) ? "Unblock" : "Advance"} "${task.title}".`
        : `Advance assignment ${assignment.assignment_id}.`,
      reason: assignment.assignment_reason,
      owner: pmosParticipantName(participantById, assignment.assignee_participant_id),
      related_refs: [],
      requires_human:
        assignment.assignee_type === "human" || isBlocked(assignment.status),
    });
  }
  for (const [index, action] of snapshot.pm_brief.next_actions.entries()) {
    actions.push({
      id: `pm-brief:${index}`,
      action,
      reason: snapshot.pm_brief.recommendation,
      owner: snapshot.goal.pm_agent_id,
      related_refs: [],
      requires_human: false,
    });
  }
  for (const adjustment of autonomy?.recommended_adjustments ?? []) {
    actions.push({
      id: `autonomy:${adjustment.id}`,
      action: adjustment.summary,
      reason: adjustment.reason,
      owner: snapshot.goal.pm_agent_id,
      related_refs: [],
      requires_human: adjustment.requires_human_approval,
    });
  }

  return actions
    .filter((item) => item.action.trim().length > 0)
    .filter(uniqueBy((item) => item.id))
    .sort((a, b) => Number(b.requires_human) - Number(a.requires_human));
}

function addEvidenceRefs(
  evidence: Map<string, EvidenceBucket>,
  refs: readonly string[],
  usedFor: string,
  sourceType: string,
  sourceId: string,
  score = 1,
) {
  for (const ref of refs) {
    const trimmed = ref.trim();
    if (!trimmed) continue;
    const existing =
      evidence.get(trimmed) ??
      {
        ref: trimmed,
        score: 0,
        usedFor: new Set<string>(),
        sourceTypes: new Set<string>(),
        sourceIds: new Set<string>(),
      };
    existing.score += score;
    existing.usedFor.add(usedFor);
    existing.sourceTypes.add(sourceType);
    existing.sourceIds.add(sourceId);
    evidence.set(trimmed, existing);
  }
}

function hasPMOSPolicyBoundary(
  contract: PMOSGoalCommandState["task_contracts"][number],
) {
  return (
    contract.approval_gates.length > 0 ||
    contract.forbidden_tools.some((tool) =>
      ["production", "external", "credential", "secret", "deploy"].some((keyword) =>
        tool.includes(keyword),
      ),
    )
  );
}

function pmosParticipantName(
  participantById: Map<string, PMOSGoalCommandState["participants"][number]>,
  participantId: string | null | undefined,
) {
  if (!participantId) return null;
  return participantById.get(participantId)?.display_name ?? participantId;
}

function earliestDate(dates: (string | null | undefined)[]) {
  return (
    dates
      .filter((value): value is string => Boolean(value))
      .sort()[0] ?? null
  );
}

export function buildPMContextPack(
  state: PMState,
  goalId: string,
  opts: PMContextPackOptions = {},
): PMContextPack | null {
  const limits = { ...DEFAULT_LIMITS, ...opts };
  const domainGoal = state.domainGoals.find((goal) => goal.goal_id === goalId) ?? null;
  const founderGoal = state.goals.find((goal) => goal.id === goalId) ?? null;
  if (!domainGoal && !founderGoal) return null;

  const participantById = new Map(
    state.participants.map((participant) => [
      participant.participant_id,
      participant,
    ]),
  );
  const domainMissionById = new Map(
    state.goalMissions.map((mission) => [mission.mission_id, mission]),
  );
  const founderMissionById = new Map(
    state.missions.map((mission) => [mission.id, mission]),
  );
  const founderTaskById = new Map(
    state.taskContracts.map((contract) => [contract.id, contract]),
  );

  const domainTasks = state.domainTaskContracts.filter(
    (contract) => contract.goal_id === goalId,
  );
  const founderTasks = state.taskContracts.filter(
    (contract) => contract.goal_id === goalId,
  );
  const domainAssignments = state.domainAssignments.filter(
    (assignment) => assignment.goal_id === goalId,
  );
  const founderAssignments = state.assignments.filter((assignment) => {
    const contract = founderTaskById.get(assignment.task_contract_id);
    return contract?.goal_id === goalId;
  });
  const missionIds = collectMissionIds({
    state,
    goalId,
    domainTasks,
    founderTasks,
    domainAssignments,
    founderAssignments,
  });

  const evidence = new Map<string, EvidenceBucket>();
  const addEvidence = (
    refs: readonly string[],
    usedFor: string,
    sourceType: string,
    sourceId: string,
    score = 1,
  ) => {
    for (const ref of refs) {
      const trimmed = ref.trim();
      if (!trimmed) continue;
      const existing =
        evidence.get(trimmed) ??
        {
          ref: trimmed,
          score: 0,
          usedFor: new Set<string>(),
          sourceTypes: new Set<string>(),
          sourceIds: new Set<string>(),
        };
      existing.score += score;
      existing.usedFor.add(usedFor);
      existing.sourceTypes.add(sourceType);
      existing.sourceIds.add(sourceId);
      evidence.set(trimmed, existing);
    }
  };

  for (const requirement of state.domainRequirements.filter(
    (item) => item.goal_id === goalId && !isDone(item.status),
  )) {
    addEvidence(
      requirement.evidence_refs,
      requirement.title,
      "requirement",
      requirement.requirement_id,
      requirement.priority === "p0" ? 3 : 1,
    );
  }
  for (const contract of founderTasks) {
    addEvidence(
      contract.evidence_refs,
      contract.title,
      "task_contract",
      contract.id,
      isBlocked(contract.status) || riskRank(contract.risk_tier) <= 1 ? 4 : 2,
    );
  }
  for (const assignment of founderAssignments) {
    for (const summary of assignment.evidence_summary) {
      addEvidence(
        summary.evidence_refs,
        summary.title,
        "assignment_evidence_summary",
        assignment.id,
        isBlocked(assignment.status) ? 4 : 2,
      );
    }
  }
  for (const review of state.domainReviewResults.filter((item) => {
    const assignment = state.domainAssignments.find(
      (candidate) => candidate.assignment_id === item.assignment_id,
    );
    return assignment?.goal_id === goalId;
  })) {
    addEvidence(
      review.evidence_refs,
      review.summary,
      "review_result",
      review.review_result_id,
      review.result === "accepted" ? 1 : 3,
    );
  }
  for (const review of state.reviewResults.filter((item) => {
    const assignment = founderAssignments.find(
      (candidate) => candidate.id === item.assignment_id,
    );
    return Boolean(assignment);
  })) {
    addEvidence(
      review.evidence_refs,
      review.summary,
      "review_result",
      review.id,
      review.result === "accepted" ? 1 : 3,
    );
  }

  const domainInbox = state.goalInbox.filter(
    (item) => item.goal_id === goalId && item.status === "pending",
  );
  const founderInbox = state.inbox.filter(
    (item) =>
      item.status === "open" &&
      (state.activeGoalId === goalId ||
        (item.mission_id ? missionIds.has(item.mission_id) : false)),
  );
  for (const item of domainInbox) {
    addEvidence(
      item.evidence_refs,
      item.title,
      "human_required_decision",
      item.inbox_item_id,
      5,
    );
  }
  for (const item of founderInbox) {
    addEvidence(item.evidence_refs, item.title, "human_required_decision", item.id, 5);
  }
  for (const deliverable of state.deliverables.filter(
    (item) => item.goal_id === goalId,
  )) {
    addEvidence(
      deliverable.evidence_refs,
      deliverable.title,
      "deliverable",
      deliverable.deliverable_id,
      deliverable.status === "accepted" ? 1 : 2,
    );
  }
  for (const initiative of state.pmInitiatives.filter(
    (item) => item.goal_id === goalId && item.status !== "completed",
  )) {
    addEvidence(
      initiative.evidence_refs,
      initiative.title,
      "pm_initiative",
      initiative.pm_initiative_id,
      2,
    );
  }
  for (const entry of state.autonomyLedger.filter((item) => item.goal_id === goalId)) {
    addEvidence(
      entry.evidence_refs,
      entry.summary,
      "autonomy_ledger",
      entry.autonomy_ledger_id,
      1,
    );
  }
  for (const decision of state.delegationDecisions.filter(
    (item) => item.goal_id === goalId,
  )) {
    addEvidence(
      decision.evidence_refs,
      decision.reason,
      "delegation_decision",
      decision.delegation_decision_id,
      decision.human_approval_required ? 3 : 1,
    );
  }

  const currentMissions = Array.from(missionIds)
    .map((missionId) =>
      buildMissionContext({
        missionId,
        domainMission: domainMissionById.get(missionId) ?? null,
        founderMission: founderMissionById.get(missionId) ?? null,
        domainTasks,
        founderTasks,
        domainAssignments,
        founderAssignments,
        participantById,
      }),
    )
    .filter((mission) => opts.includeCompletedMissions || !isDone(mission.status))
    .sort((a, b) => {
      const priority = priorityRank(a.priority) - priorityRank(b.priority);
      if (priority !== 0) return priority;
      return statusRank(a.status) - statusRank(b.status);
    });

  const blockedItems = buildBlockedItems({
    goalId,
    state,
    domainTasks,
    founderTasks,
    domainAssignments,
    founderAssignments,
    domainInbox,
    founderInbox,
    domainMissionById,
    founderMissionById,
    participantById,
  });

  const humanRequiredDecisions = buildHumanRequiredDecisions(domainInbox, founderInbox)
    .sort((a, b) => {
      const priority = priorityRank(a.priority) - priorityRank(b.priority);
      if (priority !== 0) return priority;
      const risk = riskRank(a.risk) - riskRank(b.risk);
      if (risk !== 0) return risk;
      return compareNullableDates(a.due_at, b.due_at);
    })
    .filter(uniqueBy((item) => `${item.title}:${item.type}`));

  return {
    goal_brief: buildGoalBrief(domainGoal, founderGoal),
    active_constraints: state.constraints
      .filter((constraint) => constraint.goal_id === goalId)
      .map((constraint) => ({
        id: constraint.constraint_id,
        name: constraint.name,
        summary: constraint.description,
        severity: constraint.severity,
        source: constraint.source,
        enforcement_mode: constraint.enforcement_mode,
      }))
      .sort((a, b) => priorityRank(a.severity) - priorityRank(b.severity)),
    current_missions: take(currentMissions, limits.maxMissions),
    blocked_items: take(blockedItems, limits.maxBlockedItems),
    human_required_decisions: take(humanRequiredDecisions, limits.maxHumanDecisions),
    policy_boundaries: buildPolicyBoundaries({
      state,
      goalId,
      domainTasks,
      founderTasks,
      participantById,
    }),
    relevant_evidence_refs: take(
      Array.from(evidence.values())
        .sort((a, b) => b.score - a.score || a.ref.localeCompare(b.ref))
        .map((entry) => ({
          ref: entry.ref,
          used_for: take(Array.from(entry.usedFor), 5),
          source_types: Array.from(entry.sourceTypes).sort(),
          source_ids: take(Array.from(entry.sourceIds).sort(), 8),
        })),
      limits.maxEvidenceRefs,
    ),
    recommended_next_pm_actions: take(
      buildRecommendedActions({
        domainInbox,
        founderInbox,
        founderAssignments,
        domainAssignments,
        domainTasks,
        state,
        goalId,
        participantById,
      }),
      limits.maxRecommendedActions,
    ),
  };
}

function buildGoalBrief(
  domainGoal: DomainGoal | null,
  founderGoal: FounderGoal | null,
): PMContextPack["goal_brief"] {
  return {
    goal_id: domainGoal?.goal_id ?? founderGoal?.id ?? "",
    title: domainGoal?.title ?? founderGoal?.title ?? "",
    desired_outcome: domainGoal?.desired_outcome ?? founderGoal?.desired_outcome ?? null,
    status: domainGoal?.status ?? founderGoal?.status ?? "unknown",
    priority: domainGoal?.priority ?? null,
    owner: founderGoal?.owner ?? domainGoal?.created_by_actor_id ?? null,
    pm_agent_id: domainGoal?.pm_agent_id ?? founderGoal?.pm_agent_id ?? null,
    target_end_at: domainGoal?.target_end_at ?? founderGoal?.target_end_at ?? null,
    success_criteria: domainGoal?.success_criteria ?? founderGoal?.success_criteria ?? [],
  };
}

function collectMissionIds({
  state,
  goalId,
  domainTasks,
  founderTasks,
  domainAssignments,
  founderAssignments,
}: {
  state: PMState;
  goalId: string;
  domainTasks: DomainTaskContract[];
  founderTasks: FounderTaskContract[];
  domainAssignments: DomainAssignment[];
  founderAssignments: FounderAssignment[];
}) {
  const missionIds = new Set<string>();
  for (const mission of state.goalMissions) {
    if (mission.goal_id === goalId) missionIds.add(mission.mission_id);
  }
  for (const task of domainTasks) missionIds.add(task.mission_id);
  for (const task of founderTasks) missionIds.add(task.mission_id);
  for (const assignment of domainAssignments) missionIds.add(assignment.mission_id);
  for (const assignment of founderAssignments) {
    const task = founderTasks.find(
      (candidate) => candidate.id === assignment.task_contract_id,
    );
    if (task) missionIds.add(task.mission_id);
  }
  for (const item of state.goalInbox) {
    if (item.goal_id === goalId && item.mission_id) missionIds.add(item.mission_id);
  }
  if (state.activeGoalId === goalId) {
    for (const mission of state.missions) missionIds.add(mission.id);
  }
  return missionIds;
}

function buildMissionContext({
  missionId,
  domainMission,
  founderMission,
  domainTasks,
  founderTasks,
  domainAssignments,
  founderAssignments,
  participantById,
}: {
  missionId: string;
  domainMission: DomainMission | null;
  founderMission: FounderMission | null;
  domainTasks: DomainTaskContract[];
  founderTasks: FounderTaskContract[];
  domainAssignments: DomainAssignment[];
  founderAssignments: FounderAssignment[];
  participantById: Map<string, PMState["participants"][number]>;
}): PMContextPack["current_missions"][number] {
  const missionDomainTasks = domainTasks.filter((task) => task.mission_id === missionId);
  const missionFounderTasks = founderTasks.filter((task) => task.mission_id === missionId);
  const domainAssignmentIds = new Set(
    missionDomainTasks.map((task) => task.task_contract_id),
  );
  const founderAssignmentIds = new Set(missionFounderTasks.map((task) => task.id));
  const missionDomainAssignments = domainAssignments.filter(
    (assignment) =>
      assignment.mission_id === missionId ||
      domainAssignmentIds.has(assignment.task_contract_id),
  );
  const missionFounderAssignments = founderAssignments.filter((assignment) =>
    founderAssignmentIds.has(assignment.task_contract_id),
  );
  const assignmentIds = [
    ...missionDomainAssignments.map((assignment) => assignment.assignment_id),
    ...missionFounderAssignments.map((assignment) => assignment.id),
  ];
  const blockedAssignmentIds = [
    ...missionDomainAssignments
      .filter((assignment) => isBlocked(assignment.status))
      .map((assignment) => assignment.assignment_id),
    ...missionFounderAssignments
      .filter((assignment) => isBlocked(assignment.status))
      .map((assignment) => assignment.id),
  ];
  const reviewAssignmentIds = [
    ...missionDomainAssignments
      .filter((assignment) => isReviewStatus(assignment.status))
      .map((assignment) => assignment.assignment_id),
    ...missionFounderAssignments
      .filter(
        (assignment) =>
          isReviewStatus(assignment.status) || isReviewStatus(assignment.review_state),
      )
      .map((assignment) => assignment.id),
  ];
  const blockers = compact([
    founderMission?.blocker?.summary,
    ...missionFounderAssignments.map((assignment) => assignment.blocker?.summary),
    ...missionFounderTasks
      .filter((task) => isBlocked(task.status))
      .map((task) => `${task.title}: ${task.stop_conditions.join(", ")}`),
    ...missionDomainTasks
      .filter((task) => isBlocked(task.status))
      .map((task) => `${task.title}: ${task.stop_conditions.join(", ")}`),
  ]);
  const evidenceRefs = unique([
    ...missionFounderTasks.flatMap((task) => task.evidence_refs),
    ...missionFounderAssignments.flatMap((assignment) =>
      assignment.evidence_summary.flatMap((summary) => summary.evidence_refs),
    ),
  ]);

  return {
    mission_id: missionId,
    title: domainMission?.title ?? founderMission?.title ?? missionId,
    status: domainMission?.status ?? founderMission?.state ?? "unknown",
    priority: domainMission?.priority ?? founderMission?.priority ?? null,
    owner:
      participantName(participantById, domainMission?.owner_participant_id) ??
      founderMission?.owner ??
      null,
    summary: domainMission?.description ?? founderMission?.outcome ?? "",
    next_checkpoint_at: founderMission?.next_checkpoint_at ?? null,
    blockers: take(unique(blockers), 4),
    active_assignment_ids: take(
      assignmentIds.filter((id) => !blockedAssignmentIds.includes(id)),
      8,
    ),
    blocked_assignment_ids: take(unique(blockedAssignmentIds), 8),
    under_review_assignment_ids: take(unique(reviewAssignmentIds), 8),
    evidence_refs: take(evidenceRefs, 8),
  };
}

function buildBlockedItems({
  goalId,
  state,
  domainTasks,
  founderTasks,
  domainAssignments,
  founderAssignments,
  domainInbox,
  founderInbox,
  domainMissionById,
  founderMissionById,
  participantById,
}: {
  goalId: string;
  state: PMState;
  domainTasks: DomainTaskContract[];
  founderTasks: FounderTaskContract[];
  domainAssignments: DomainAssignment[];
  founderAssignments: FounderAssignment[];
  domainInbox: DomainInboxItem[];
  founderInbox: FounderInboxItem[];
  domainMissionById: Map<string, DomainMission>;
  founderMissionById: Map<string, FounderMission>;
  participantById: Map<string, PMState["participants"][number]>;
}): PMContextPack["blocked_items"] {
  const items: PMContextPack["blocked_items"] = [];
  const add = (item: PMContextPack["blocked_items"][number]) => items.push(item);

  for (const mission of state.goalMissions.filter(
    (item) => item.goal_id === goalId && isBlocked(item.status),
  )) {
    add({
      id: mission.mission_id,
      type: "mission",
      title: mission.title,
      reason: mission.pm_rationale,
      owner: participantName(participantById, mission.owner_participant_id),
      mission_id: mission.mission_id,
      requires_human: false,
      policy_related: false,
      evidence_refs: [],
    });
  }
  for (const mission of state.missions.filter(
    (item) => state.activeGoalId === goalId && isBlocked(item.state),
  )) {
    add({
      id: mission.id,
      type: "mission",
      title: mission.title,
      reason: mission.blocker?.summary ?? mission.outcome,
      owner: mission.owner,
      mission_id: mission.id,
      requires_human: mission.blocker?.type === "inbox",
      policy_related: mission.blocker?.type === "policy",
      evidence_refs: [],
    });
  }
  for (const task of domainTasks.filter((item) => isBlocked(item.status))) {
    add({
      id: task.task_contract_id,
      type: "task_contract",
      title: task.title,
      reason: task.stop_conditions.join(", ") || task.objective,
      owner: null,
      mission_id: task.mission_id,
      requires_human: task.approval_gates.length > 0,
      policy_related: hasPolicyBoundary(task),
      evidence_refs: [],
    });
  }
  for (const task of founderTasks.filter((item) => isBlocked(item.status))) {
    add({
      id: task.id,
      type: "task_contract",
      title: task.title,
      reason: task.stop_conditions.join(", ") || task.objective,
      owner: task.owner,
      mission_id: task.mission_id,
      requires_human: task.approval_gates.length > 0,
      policy_related: hasPolicyBoundary(task),
      evidence_refs: task.evidence_refs,
    });
  }
  for (const assignment of domainAssignments.filter((item) => isBlocked(item.status))) {
    const task = domainTasks.find(
      (candidate) => candidate.task_contract_id === assignment.task_contract_id,
    );
    add({
      id: assignment.assignment_id,
      type: "assignment",
      title: task?.title ?? assignment.assignment_id,
      reason: assignment.assignment_reason,
      owner: participantName(participantById, assignment.assignee_participant_id),
      mission_id: assignment.mission_id,
      requires_human: assignment.assignee_type === "human",
      policy_related: task ? hasPolicyBoundary(task) : false,
      evidence_refs: [],
    });
  }
  for (const assignment of founderAssignments.filter((item) => isBlocked(item.status))) {
    const task = founderTasks.find(
      (candidate) => candidate.id === assignment.task_contract_id,
    );
    add({
      id: assignment.id,
      type: "assignment",
      title: task?.title ?? assignment.id,
      reason: assignment.blocker?.summary ?? assignment.assignment_reason,
      owner: assignment.assignee.name,
      mission_id: task?.mission_id ?? null,
      requires_human:
        assignment.assignee.type === "human" || assignment.blocker?.type === "human_decision",
      policy_related: assignment.blocker?.type === "policy" || (task ? hasPolicyBoundary(task) : false),
      evidence_refs: assignment.evidence_summary.flatMap((summary) => summary.evidence_refs),
    });
  }
  for (const item of [...domainInbox, ...founderInbox]) {
    const isDomain = "inbox_item_id" in item;
    const missionId = isDomain ? item.mission_id : item.mission_id ?? null;
    const title = item.title;
    add({
      id: isDomain ? item.inbox_item_id : item.id,
      type: "inbox",
      title,
      reason: item.why_human_needed,
      owner: "human",
      mission_id: missionId,
      requires_human: true,
      policy_related: title.toLowerCase().includes("approval"),
      evidence_refs: item.evidence_refs,
    });
  }

  return items
    .filter((item) => {
      if (!item.mission_id) return true;
      return domainMissionById.has(item.mission_id) || founderMissionById.has(item.mission_id);
    })
    .filter(uniqueBy((item) => item.id))
    .sort((a, b) => Number(b.requires_human) - Number(a.requires_human));
}

function buildHumanRequiredDecisions(
  domainInbox: DomainInboxItem[],
  founderInbox: FounderInboxItem[],
): PMContextPack["human_required_decisions"] {
  return [
    ...domainInbox.map((item) => ({
      id: item.inbox_item_id,
      type: item.type,
      title: item.title,
      priority: item.priority,
      risk: item.risk_tier,
      why_human_needed: item.why_human_needed,
      pm_recommendation: item.pm_recommendation,
      options: item.options.map((option) => ({
        id: option.key,
        label: option.label,
        expected_effect: option.effect,
      })),
      due_at: item.due_at,
      blocks: compact([item.mission_id, item.task_contract_id, item.assignment_id]),
      evidence_refs: item.evidence_refs,
    })),
    ...founderInbox.map((item) => ({
      id: item.id,
      type: item.type,
      title: item.title,
      priority: item.due_at ? "high" : "normal",
      risk: item.risk,
      why_human_needed: item.why_human_needed,
      pm_recommendation: `${item.pm_recommendation.summary}: ${item.pm_recommendation.rationale}`,
      options: item.options.map((option) => ({
        id: option.id,
        label: option.label,
        expected_effect: option.expected_effect,
      })),
      due_at: item.due_at ?? null,
      blocks: item.blocks,
      evidence_refs: item.evidence_refs,
    })),
  ];
}

function buildPolicyBoundaries({
  state,
  goalId,
  domainTasks,
  founderTasks,
  participantById,
}: {
  state: PMState;
  goalId: string;
  domainTasks: DomainTaskContract[];
  founderTasks: FounderTaskContract[];
  participantById: Map<string, PMState["participants"][number]>;
}): PMContextPack["policy_boundaries"] {
  const envelope =
    state.autonomyEnvelopes.find(
      (item) => item.scope_type === "goal" && item.scope_id === goalId && item.status === "active",
    ) ??
    state.autonomyEnvelopes.find(
      (item) => item.scope_type === "goal" && item.scope_id === goalId,
    ) ??
    null;
  const participantIds = new Set(state.participants.map((item) => item.participant_id));
  const standingOrders = state.standingOrders.filter(
    (item) =>
      item.status === "active" &&
      (item.scope_id === goalId || item.scope_type === "organization"),
  );
  const approvalGates = unique([
    ...domainTasks.flatMap((task) => task.approval_gates),
    ...founderTasks.flatMap((task) => task.approval_gates),
  ]);
  const forbiddenTools = unique([
    ...domainTasks.flatMap((task) => task.forbidden_tools),
    ...founderTasks.flatMap((task) => task.forbidden_tools),
  ]);
  const capabilityLimits = state.capabilities
    .filter(
      (capability) =>
        participantIds.has(capability.participant_id) &&
        (capability.limitations.length > 0 ||
          capability.requires_approval_for.length > 0),
    )
    .map((capability) => ({
      participant_id:
        participantById.get(capability.participant_id)?.display_name ??
        capability.participant_id,
      capability: capability.display_name,
      limitations: capability.limitations,
      requires_approval_for: capability.requires_approval_for,
    }));

  return {
    autonomy_level: envelope?.autonomy_level ?? null,
    allowed_initiatives: envelope?.allowed_initiatives ?? [],
    approval_required_actions: unique([
      ...(envelope?.approval_required_actions ?? []),
      ...approvalGates,
    ]),
    approval_gates: approvalGates,
    forbidden_tools: forbiddenTools,
    standing_orders: standingOrders.map((order) => ({
      id: order.standing_order_id,
      title: order.title,
      instruction: order.instruction,
      priority: order.priority,
    })),
    budget_limits: envelope?.budget_limits ?? {},
    parallelism_limits: envelope?.parallelism_limits ?? {},
    interrupt_rules: envelope?.interrupt_rules ?? {},
    kill_switches: envelope?.kill_switches ?? [],
    capability_limits: capabilityLimits,
    responsibility_boundaries: state.responsibilityBoundaries
      .filter((boundary) => boundaryAppliesToGoal(boundary.scope, goalId))
      .map((boundary) => ({
        id: boundary.responsibility_boundary_id,
        participant_id:
          participantById.get(boundary.participant_id)?.display_name ??
          boundary.participant_id,
        status: boundary.status,
        allowed_actions: boundary.allowed_actions,
        approval_required_actions: boundary.approval_required_actions,
      })),
    redaction: {
      raw_logs_included: false,
      evidence_mode: "refs_only",
    },
  };
}

function buildRecommendedActions({
  domainInbox,
  founderInbox,
  founderAssignments,
  domainAssignments,
  domainTasks,
  state,
  goalId,
  participantById,
}: {
  domainInbox: DomainInboxItem[];
  founderInbox: FounderInboxItem[];
  founderAssignments: FounderAssignment[];
  domainAssignments: DomainAssignment[];
  domainTasks: DomainTaskContract[];
  state: PMState;
  goalId: string;
  participantById: Map<string, PMState["participants"][number]>;
}): PMContextPack["recommended_next_pm_actions"] {
  const actions: PMContextPack["recommended_next_pm_actions"] = [];
  for (const item of [...domainInbox, ...founderInbox]) {
    const isDomain = "inbox_item_id" in item;
    actions.push({
      id: `decision:${isDomain ? item.inbox_item_id : item.id}`,
      action: `Prepare the human decision packet for "${item.title}".`,
      reason: isDomain ? item.summary : item.why_human_needed,
      owner: "pm",
      related_refs: item.evidence_refs,
      requires_human: true,
    });
  }
  for (const assignment of founderAssignments.filter((item) => !isDone(item.status))) {
    actions.push({
      id: `assignment:${assignment.id}`,
      action: assignment.pm_next_action,
      reason: assignment.last_progress_summary,
      owner: assignment.assignee.name,
      related_refs: unique(
        assignment.evidence_summary.flatMap((summary) => summary.evidence_refs),
      ),
      requires_human:
        assignment.assignee.type === "human" ||
        assignment.review_state === "human_review" ||
        assignment.status === "waiting_on_human",
    });
  }
  for (const assignment of domainAssignments.filter((item) => !isDone(item.status))) {
    const task = domainTasks.find(
      (candidate) => candidate.task_contract_id === assignment.task_contract_id,
    );
    actions.push({
      id: `assignment:${assignment.assignment_id}`,
      action: task
        ? `Advance "${task.title}" inside its task contract.`
        : `Advance assignment ${assignment.assignment_id}.`,
      reason: assignment.assignment_reason,
      owner: participantName(participantById, assignment.assignee_participant_id),
      related_refs: [],
      requires_human: assignment.assignee_type === "human",
    });
  }
  for (const result of state.domainReviewResults.filter(
    (item) => item.result === "needs_revision",
  )) {
    const assignment = domainAssignments.find(
      (candidate) => candidate.assignment_id === result.assignment_id,
    );
    if (!assignment) continue;
    actions.push({
      id: `review:${result.review_result_id}`,
      action: result.revision_request ?? `Request revision for ${result.assignment_id}.`,
      reason: result.summary,
      owner: participantName(participantById, assignment.assignee_participant_id),
      related_refs: result.evidence_refs,
      requires_human: false,
    });
  }
  for (const initiative of state.pmInitiatives.filter(
    (item) => item.goal_id === goalId && item.status !== "completed",
  )) {
    actions.push({
      id: `initiative:${initiative.pm_initiative_id}`,
      action: initiative.title,
      reason: initiative.why_now,
      owner: initiative.created_by_pm_agent_id,
      related_refs: initiative.evidence_refs,
      requires_human: initiative.status === "proposed",
    });
  }

  return actions
    .filter((item) => item.action.trim().length > 0)
    .filter(uniqueBy((item) => item.id))
    .sort((a, b) => Number(b.requires_human) - Number(a.requires_human));
}

function hasPolicyBoundary(contract: DomainTaskContract | FounderTaskContract) {
  return (
    contract.approval_gates.length > 0 ||
    contract.forbidden_tools.some((tool) =>
      ["production", "external", "credential", "secret", "deploy"].some((keyword) =>
        tool.includes(keyword),
      ),
    )
  );
}

function boundaryAppliesToGoal(scope: Record<string, unknown>, goalId: string) {
  const goalIds = scope.goal_ids;
  return Array.isArray(goalIds) && goalIds.some((item) => item === goalId);
}

function participantName(
  participantById: Map<string, PMState["participants"][number]>,
  participantId: string | null | undefined,
) {
  if (!participantId) return null;
  return participantById.get(participantId)?.display_name ?? participantId;
}

function isDone(status: string | null | undefined) {
  return status ? DONE_STATUSES.has(status) : false;
}

function isBlocked(status: string | null | undefined) {
  return status ? BLOCKED_STATUSES.has(status) : false;
}

function isReviewStatus(status: string | null | undefined) {
  return status ? REVIEW_STATUSES.has(status) : false;
}

function priorityRank(priority: string | null | undefined) {
  if (!priority) return 99;
  return PRIORITY_WEIGHT[priority] ?? 50;
}

function riskRank(risk: string | null | undefined) {
  if (!risk) return 99;
  return RISK_WEIGHT[risk] ?? 50;
}

function statusRank(status: string | null | undefined) {
  if (!status) return 99;
  if (isBlocked(status)) return 0;
  if (isReviewStatus(status)) return 1;
  if (status === "active" || status === "running") return 2;
  if (status === "ready" || status === "assigned") return 3;
  if (isDone(status)) return 5;
  return 4;
}

function compareNullableDates(a: string | null, b: string | null) {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return Date.parse(a) - Date.parse(b);
}

function take<T>(items: T[], max: number) {
  return items.slice(0, Math.max(0, max));
}

function compact(items: (string | null | undefined | false)[]) {
  return items.filter((item): item is string => typeof item === "string" && item.length > 0);
}

function unique(items: string[]) {
  return Array.from(new Set(items.filter((item) => item.trim().length > 0)));
}

function uniqueBy<T>(key: (item: T) => string) {
  const seen = new Set<string>();
  return (item: T) => {
    const value = key(item);
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  };
}
