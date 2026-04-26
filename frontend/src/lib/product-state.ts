import type {
  AgentLite,
  FounderInboxItem,
  PMState,
} from "@/lib/mock-pm-state";
import { pmState } from "@/lib/mock-pm-state";
import { agentDisplayName } from "@/lib/agents";

type PMStateLike = Partial<PMState> | null | undefined;
type ArrayKeys = {
  [K in keyof PMState]: PMState[K] extends unknown[] ? K : never;
}[keyof PMState];
type FounderGoal = PMState["goals"][number];
type FounderMission = PMState["missions"][number];
type FounderRequirement = PMState["requirements"][number];
type DomainGoal = PMState["domainGoals"][number];
type DomainMission = PMState["goalMissions"][number];
type DomainRequirement = PMState["domainRequirements"][number];
type DomainTaskContract = PMState["domainTaskContracts"][number];
type DomainAssignment = PMState["domainAssignments"][number];
type DomainDeliverable = PMState["deliverables"][number];

export type ProductAssignmentStatus =
  | "assigned"
  | "running"
  | "waiting_on_human"
  | "blocked"
  | "under_review"
  | "done";

export type ProductAssignment = {
  id: string;
  goalId: string | null;
  missionId: string;
  missionTitle: string;
  taskTitle: string;
  owner: string;
  status: ProductAssignmentStatus;
  dueAt?: string;
  nextCheckpointAt: string;
  blocker?: string;
  reviewRequired: boolean;
  pmNextAction: string;
};

export type ProductGoal = {
  id: string;
  title: string;
  desired_outcome: string;
  status: string;
  owner: string;
  pm_agent_id: string;
  target_end_at: string;
  success_criteria: string[];
};

export type ProductMissionStep = {
  id: string;
  title: string;
  owner: string;
  state: string;
  due_at?: string;
  depends_on?: string[];
};

export type ProductMission = {
  id: string;
  title: string;
  outcome: string;
  priority: string;
  state: string;
  blocker?: { type: string; ref: string; summary: string };
  owner: string;
  agents: string[];
  next_checkpoint_at: string;
  plan: ProductMissionStep[];
  sequenceIndex?: number;
};

export type ProductRequirement = {
  id: string;
  goal_id: string;
  parent_requirement_id?: string;
  title: string;
  requirement_type: string;
  abstraction_level: number;
  status: string;
  owner: string;
  acceptance_signal: string;
  verification_method: string;
};

export type ProductDeliverable = {
  id: string;
  goalId: string;
  title: string;
  owner: string;
  status: "in_progress" | "blocked" | "under_review" | "accepted";
  source: string;
  evidenceRefs: string[];
};

const DECISION_TYPE_WEIGHT: Record<string, number> = {
  escalation: 7,
  blocked: 6,
  approval: 6,
  decision: 5,
  review: 4,
  human_task: 3,
  fyi: 0,
};

const RISK_WEIGHT = { high: 3, medium: 2, low: 1 } as const;

function stateArray<K extends ArrayKeys>(state: PMStateLike, key: K): PMState[K] {
  const source = state ?? pmState;
  const value = source[key];
  return (Array.isArray(value) ? value : []) as PMState[K];
}

function activeGoalId(state: PMStateLike): string | null {
  return (state ?? pmState).activeGoalId ?? null;
}

function normalizeOwner(owner: string | null | undefined): string {
  if (!owner) return "pm";
  if (
    owner === "founder" ||
    owner === "human_founder" ||
    owner === "human_founder_001" ||
    owner === "participant-founder" ||
    owner === "part-founder"
  ) {
    return "founder";
  }
  if (
    owner === "pm" ||
    owner === "pm-root" ||
    owner === "root-pm" ||
    owner === "participant-root-pm" ||
    owner === "part-root-pm"
  ) {
    return "pm";
  }
  return owner.replace(/^participant-/, "").replace(/^part-/, "");
}

function ownerFromParticipant(
  state: PMStateLike,
  participantId: string | null | undefined,
): string {
  if (!participantId) return "pm";
  const participant = stateArray(state, "participants").find(
    (item) => item.participant_id === participantId,
  );
  return normalizeOwner(
    participant?.actor_ref ??
      participant?.agent_id ??
      participant?.human_ref ??
      participant?.display_name ??
      participantId,
  );
}

function mergeById<T extends { id: string }>(items: T[]): T[] {
  const merged = new Map<string, T>();
  for (const item of items) merged.set(item.id, item);
  return Array.from(merged.values());
}

function fromFounderGoal(goal: FounderGoal): ProductGoal {
  return {
    id: goal.id,
    title: goal.title,
    desired_outcome: goal.desired_outcome,
    status: goal.status,
    owner: normalizeOwner(goal.owner),
    pm_agent_id: normalizeOwner(goal.pm_agent_id),
    target_end_at: goal.target_end_at,
    success_criteria: [...goal.success_criteria],
  };
}

function fromDomainGoal(goal: DomainGoal): ProductGoal {
  return {
    id: goal.goal_id,
    title: goal.title,
    desired_outcome: goal.desired_outcome ?? goal.description,
    status: goal.status,
    owner: normalizeOwner(goal.created_by_actor_id),
    pm_agent_id: normalizeOwner(goal.pm_agent_id),
    target_end_at: goal.target_end_at ?? goal.updated_at ?? goal.created_at,
    success_criteria: [...goal.success_criteria],
  };
}

export function getGoals(state: PMStateLike): ProductGoal[] {
  const founderGoals = stateArray(state, "goals").map(fromFounderGoal);
  const domainGoals = stateArray(state, "domainGoals").map(fromDomainGoal);
  return mergeById([...founderGoals, ...domainGoals]);
}

export function getActiveGoal(state: PMStateLike): ProductGoal | null {
  const goals = getGoals(state);
  const configuredActiveGoalId = activeGoalId(state);
  const configuredGoal = goals.find((goal) => goal.id === configuredActiveGoalId);
  if (configuredGoal) return configuredGoal;
  return (
    goals.find((goal) =>
      ["active", "at_risk", "blocked"].includes(String(goal.status)),
    ) ?? null
  );
}

function fromFounderRequirement(requirement: FounderRequirement): ProductRequirement {
  return {
    id: requirement.id,
    goal_id: requirement.goal_id,
    parent_requirement_id: requirement.parent_requirement_id,
    title: requirement.title,
    requirement_type: requirement.requirement_type,
    abstraction_level: requirement.abstraction_level,
    status: requirement.status,
    owner: normalizeOwner(requirement.owner),
    acceptance_signal: requirement.acceptance_signal,
    verification_method: requirement.verification_method,
  };
}

function fromDomainRequirement(
  state: PMStateLike,
  requirement: DomainRequirement,
): ProductRequirement {
  return {
    id: requirement.requirement_id,
    goal_id: requirement.goal_id,
    parent_requirement_id: requirement.parent_requirement_id ?? undefined,
    title: requirement.title,
    requirement_type: requirement.requirement_type,
    abstraction_level: requirement.abstraction_level,
    status: requirement.status,
    owner: ownerFromParticipant(state, requirement.owner_participant_id),
    acceptance_signal: requirement.acceptance_signal ?? "受け入れシグナルは未設定です。",
    verification_method: requirement.verification_method ?? "PMレビュー待ちです。",
  };
}

export function getRequirements(
  state: PMStateLike,
  goalId?: string | null,
): ProductRequirement[] {
  const requirements = mergeById([
    ...stateArray(state, "requirements").map(fromFounderRequirement),
    ...stateArray(state, "domainRequirements").map((requirement) =>
      fromDomainRequirement(state, requirement),
    ),
  ]);

  if (!goalId) return requirements;
  return requirements.filter((requirement) => requirement.goal_id === goalId);
}

function founderMissionBelongsToGoal(
  state: PMStateLike,
  mission: FounderMission,
  goalId?: string | null,
): boolean {
  if (!goalId) return true;
  return stateArray(state, "taskContracts").some(
    (contract) => contract.goal_id === goalId && contract.mission_id === mission.id,
  );
}

function domainTaskContractsForGoal(
  state: PMStateLike,
  goalId?: string | null,
): DomainTaskContract[] {
  const contracts = stateArray(state, "domainTaskContracts");
  if (!goalId) return contracts;
  return contracts.filter((contract) => contract.goal_id === goalId);
}

function domainAssignmentsForGoal(
  state: PMStateLike,
  goalId?: string | null,
): DomainAssignment[] {
  const assignments = stateArray(state, "domainAssignments");
  if (!goalId) return assignments;
  return assignments.filter((assignment) => assignment.goal_id === goalId);
}

function domainPlanState(status: string): ProductMissionStep["state"] {
  if (status === "done" || status === "satisfied" || status === "verified") return "done";
  if (
    status === "in_progress" ||
    status === "accepted" ||
    status === "submitted" ||
    status === "under_review" ||
    status === "in_review"
  ) {
    return "running";
  }
  if (
    status === "blocked" ||
    status === "needs_revision" ||
    status === "failed" ||
    status === "cancelled"
  ) {
    return "waiting";
  }
  return "pending";
}

function domainMissionState(status: string): ProductMission["state"] {
  if (status === "done") return "done";
  if (status === "blocked") return "blocked";
  if (status === "cancelled" || status === "replanned") return "paused";
  return "running";
}

function missionStateFromPlan(plan: ProductMissionStep[]): ProductMission["state"] {
  if (plan.length === 0) return "running";
  if (plan.every((step) => step.state === "done")) return "done";
  if (plan.some((step) => step.state === "waiting")) return "blocked";
  return "running";
}

function nextCheckpointFromAssignments(
  assignments: DomainAssignment[],
  fallback: string,
): string {
  return (
    assignments
      .map((assignment) => assignment.due_at ?? assignment.last_progress_at)
      .filter((value): value is string => Boolean(value))
      .sort()[0] ?? fallback
  );
}

function buildDomainPlan(
  state: PMStateLike,
  missionId: string,
  contracts: DomainTaskContract[],
  assignments: DomainAssignment[],
): ProductMissionStep[] {
  const assignmentsByTask = new Map(
    assignments.map((assignment) => [assignment.task_contract_id, assignment]),
  );
  const steps = contracts
    .filter((contract) => contract.mission_id === missionId)
    .map((contract) => {
      const assignment = assignmentsByTask.get(contract.task_contract_id);
      return {
        id: contract.task_contract_id,
        title: contract.title,
        owner: ownerFromParticipant(state, assignment?.assignee_participant_id) ?? "pm",
        state: domainPlanState(assignment?.status ?? contract.status),
        due_at: assignment?.due_at ?? contract.deadline_at ?? undefined,
      } satisfies ProductMissionStep;
    });

  const contractIds = new Set(contracts.map((contract) => contract.task_contract_id));
  const assignmentOnlySteps = assignments
    .filter(
      (assignment) =>
        assignment.mission_id === missionId && !contractIds.has(assignment.task_contract_id),
    )
    .map(
      (assignment) =>
        ({
          id: assignment.assignment_id,
          title: assignment.assignment_reason,
          owner: ownerFromParticipant(state, assignment.assignee_participant_id),
          state: domainPlanState(assignment.status),
          due_at: assignment.due_at ?? undefined,
        }) satisfies ProductMissionStep,
    );

  return [...steps, ...assignmentOnlySteps];
}

function domainMissionBlocker(
  state: PMStateLike,
  mission: Pick<DomainMission, "mission_id" | "status">,
  assignments: DomainAssignment[],
): ProductMission["blocker"] {
  const blockedAssignment = assignments.find(
    (assignment) =>
      assignment.mission_id === mission.mission_id && assignment.status === "blocked",
  );
  if (!blockedAssignment && mission.status !== "blocked") return undefined;
  const owner = ownerFromParticipant(state, blockedAssignment?.assignee_participant_id);
  return {
    type: "assignment",
    ref: blockedAssignment?.assignment_id ?? mission.mission_id,
    summary:
      owner === "founder"
        ? "創業者が持つ判断が依存作業を止めています。"
        : "PMOSの割り当てが停止中です。再計画またはブロック解除が必要です。",
  };
}

function fromDomainMission(
  state: PMStateLike,
  mission: DomainMission,
  contracts: DomainTaskContract[],
  assignments: DomainAssignment[],
): ProductMission {
  const plan = buildDomainPlan(state, mission.mission_id, contracts, assignments);
  const missionAssignments = assignments.filter(
    (assignment) => assignment.mission_id === mission.mission_id,
  );
  return {
    id: mission.mission_id,
    title: mission.title,
    outcome: mission.description,
    priority: mission.priority,
    state: domainMissionState(mission.status),
    blocker: domainMissionBlocker(state, mission, assignments),
    owner: ownerFromParticipant(state, mission.owner_participant_id),
    agents: Array.from(
      new Set(
        missionAssignments.map((assignment) =>
          ownerFromParticipant(state, assignment.assignee_participant_id),
        ),
      ),
    ),
    next_checkpoint_at: nextCheckpointFromAssignments(
      missionAssignments,
      mission.updated_at ?? mission.created_at,
    ),
    plan,
    sequenceIndex: mission.sequence_index,
  };
}

function fromFounderMission(
  state: PMStateLike,
  mission: FounderMission,
  contracts: DomainTaskContract[],
  assignments: DomainAssignment[],
  index: number,
): ProductMission {
  const domainPlan = buildDomainPlan(state, mission.id, contracts, assignments);
  return {
    id: mission.id,
    title: mission.title,
    outcome: mission.outcome,
    priority: mission.priority,
    state: mission.state,
    blocker: mission.blocker,
    owner: normalizeOwner(mission.owner),
    agents: mission.agents.map(normalizeOwner),
    next_checkpoint_at: mission.next_checkpoint_at,
    plan: domainPlan.length > 0 ? domainPlan : mission.plan.map((step) => ({ ...step })),
    sequenceIndex: index + 100,
  };
}

function humanizeMissionId(missionId: string): string {
  return missionId
    .replace(/^mission-/, "")
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function synthesizeDomainMission(
  state: PMStateLike,
  missionId: string,
  contracts: DomainTaskContract[],
  assignments: DomainAssignment[],
  index: number,
): ProductMission {
  const plan = buildDomainPlan(state, missionId, contracts, assignments);
  const missionAssignments = assignments.filter(
    (assignment) => assignment.mission_id === missionId,
  );
  const firstAssignment = missionAssignments[0];
  return {
    id: missionId,
    title: humanizeMissionId(missionId),
    outcome: "PMOSタスク契約がこのミッションに紐づいています。",
    priority: "p1",
    state: missionStateFromPlan(plan),
    blocker:
      plan.some((step) => step.state === "waiting") && firstAssignment
        ? {
            type: "assignment",
            ref: firstAssignment.assignment_id,
            summary: "PMOSの割り当てが停止中で、PMの対応が必要です。",
          }
        : undefined,
    owner: ownerFromParticipant(state, firstAssignment?.assignee_participant_id),
    agents: Array.from(
      new Set(
        missionAssignments.map((assignment) =>
          ownerFromParticipant(state, assignment.assignee_participant_id),
        ),
      ),
    ),
    next_checkpoint_at: nextCheckpointFromAssignments(
      missionAssignments,
      contracts.find((contract) => contract.mission_id === missionId)?.updated_at ??
        new Date(0).toISOString(),
    ),
    plan,
    sequenceIndex: index + 200,
  };
}

export function getMissions(
  state: PMStateLike,
  goalId?: string | null,
): ProductMission[] {
  const contracts = domainTaskContractsForGoal(state, goalId);
  const assignments = domainAssignmentsForGoal(state, goalId);
  const missions = new Map<string, ProductMission>();

  stateArray(state, "missions")
    .filter((mission) => founderMissionBelongsToGoal(state, mission, goalId))
    .forEach((mission, index) =>
      missions.set(mission.id, fromFounderMission(state, mission, contracts, assignments, index)),
    );

  stateArray(state, "goalMissions")
    .filter((mission) => !goalId || mission.goal_id === goalId)
    .forEach((mission) =>
      missions.set(mission.mission_id, fromDomainMission(state, mission, contracts, assignments)),
    );

  const knownMissionIds = new Set(missions.keys());
  const domainMissionIds = new Set<string>();
  for (const contract of contracts) domainMissionIds.add(contract.mission_id);
  for (const assignment of assignments) domainMissionIds.add(assignment.mission_id);
  Array.from(domainMissionIds)
    .filter((missionId) => !knownMissionIds.has(missionId))
    .forEach((missionId, index) =>
      missions.set(
        missionId,
        synthesizeDomainMission(state, missionId, contracts, assignments, index),
      ),
    );

  return Array.from(missions.values()).sort(
    (a, b) => (a.sequenceIndex ?? 0) - (b.sequenceIndex ?? 0),
  );
}

export function getInbox(state: PMStateLike): FounderInboxItem[] {
  return stateArray(state, "inbox");
}

export function getAgents(state: PMStateLike): AgentLite[] {
  return stateArray(state, "agents");
}

export function pickHumanDecision(state: PMStateLike): FounderInboxItem | null {
  const candidates = getInbox(state).filter((item) => {
    const type = String(item.type);
    return (
      (item.status === "open" || item.status === "waiting_on_pm") &&
      (DECISION_TYPE_WEIGHT[type] ?? 0) > 0
    );
  });

  if (candidates.length === 0) return null;

  return [...candidates].sort((a, b) => {
    const typeDelta =
      (DECISION_TYPE_WEIGHT[String(b.type)] ?? 0) -
      (DECISION_TYPE_WEIGHT[String(a.type)] ?? 0);
    if (typeDelta !== 0) return typeDelta;

    const riskDelta = RISK_WEIGHT[b.risk] - RISK_WEIGHT[a.risk];
    if (riskDelta !== 0) return riskDelta;

    const aDue = a.due_at ? new Date(a.due_at).getTime() : Infinity;
    const bDue = b.due_at ? new Date(b.due_at).getTime() : Infinity;
    return aDue - bDue;
  })[0]!;
}

export function goalProgress(state: PMStateLike, goalId?: string | null) {
  const missions = getMissions(state, goalId);
  const steps = missions.flatMap((mission) => mission.plan);
  const doneSteps = steps.filter((step) => step.state === "done").length;
  const blockedMissions = missions.filter((mission) => mission.state === "blocked").length;
  const totalSteps = steps.length;
  const percent = totalSteps === 0 ? 0 : Math.round((doneSteps / totalSteps) * 100);

  return {
    missionCount: missions.length,
    blockedMissions,
    totalSteps,
    doneSteps,
    percent,
  };
}

function assignmentStatus(
  mission: ProductMission,
  step: ProductMission["plan"][number],
): ProductAssignmentStatus {
  if (step.state === "done") return "done";
  if (mission.state === "blocked" && step.state === "waiting") {
    return step.owner === "founder" || step.owner === "human_founder_001"
      ? "waiting_on_human"
      : "blocked";
  }
  if (step.state === "waiting") return "blocked";
  if (step.state === "running") return "running";
  return "assigned";
}

function domainAssignmentStatus(
  state: PMStateLike,
  assignment: DomainAssignment | undefined,
  contract: DomainTaskContract | undefined,
): ProductAssignmentStatus {
  const status = assignment?.status ?? contract?.status ?? "assigned";
  if (status === "done") return "done";
  if (status === "submitted" || status === "under_review") return "under_review";
  if (status === "in_progress" || status === "accepted") return "running";
  if (status === "blocked" || status === "failed" || status === "cancelled") {
    const owner = ownerFromParticipant(state, assignment?.assignee_participant_id);
    return owner === "founder" || assignment?.assignee_type === "human"
      ? "waiting_on_human"
      : "blocked";
  }
  return "assigned";
}

function deriveDomainAssignments(
  state: PMStateLike,
  goalId: string | null,
  contracts: DomainTaskContract[],
  assignments: DomainAssignment[],
): ProductAssignment[] {
  const assignmentsByTask = new Map(
    assignments.map((assignment) => [assignment.task_contract_id, assignment]),
  );
  const missionById = new Map(getMissions(state, goalId).map((mission) => [mission.id, mission]));
  const rows: { contract?: DomainTaskContract; assignment?: DomainAssignment }[] =
    contracts.map((contract) => ({
    contract,
    assignment: assignmentsByTask.get(contract.task_contract_id),
  }));

  const contractIds = new Set(contracts.map((contract) => contract.task_contract_id));
  for (const assignment of assignments) {
    if (!contractIds.has(assignment.task_contract_id)) {
      rows.push({ assignment });
    }
  }

  return rows.map(({ contract, assignment }) => {
    const missionId = assignment?.mission_id ?? contract?.mission_id ?? "mission";
    const mission = missionById.get(missionId);
    const owner = ownerFromParticipant(state, assignment?.assignee_participant_id);
    const status = domainAssignmentStatus(state, assignment, contract);
    return {
      id: assignment?.assignment_id ?? contract?.task_contract_id ?? missionId,
      goalId: assignment?.goal_id ?? contract?.goal_id ?? goalId,
      missionId,
      missionTitle: mission?.title ?? humanizeMissionId(missionId),
      taskTitle: contract?.title ?? assignment?.assignment_reason ?? "PMOS割り当て",
      owner,
      status,
      dueAt: assignment?.due_at ?? contract?.deadline_at ?? undefined,
      nextCheckpointAt:
        assignment?.last_progress_at ??
        assignment?.due_at ??
        contract?.deadline_at ??
        contract?.updated_at ??
        new Date(0).toISOString(),
      blocker:
        status === "blocked" || status === "waiting_on_human"
          ? owner === "founder"
            ? "依存作業を続ける前に創業者の入力が必要です。"
            : "割り当てが停止中で、PMによる再計画が必要です。"
          : undefined,
      reviewRequired: assignment?.review_required ?? contract?.review_required ?? false,
      pmNextAction:
        status === "waiting_on_human"
          ? "判断パケットを準備し、依存作業は待機させてください。"
          : status === "blocked"
            ? "追加で割り当てる前に、依存関係を再計画またはブロック解除してください。"
            : status === "done"
              ? "目標完了レポートに根拠を添付してください。"
              : status === "under_review"
                ? "作業を完了扱いにする前にレビューゲートを完了してください。"
                : "チェックポイントを監視し、品質リスクが上がる場合はレビューを依頼してください。",
    } satisfies ProductAssignment;
  });
}

export function deriveAssignments(state: PMStateLike, goalId?: string | null): ProductAssignment[] {
  const activeGoal = goalId ? null : getActiveGoal(state);
  const resolvedGoalId = goalId ?? activeGoal?.id ?? null;
  const domainContracts = domainTaskContractsForGoal(state, resolvedGoalId);
  const domainAssignments = domainAssignmentsForGoal(state, resolvedGoalId);

  if (domainContracts.length > 0 || domainAssignments.length > 0) {
    return deriveDomainAssignments(state, resolvedGoalId, domainContracts, domainAssignments);
  }

  return getMissions(state, resolvedGoalId).flatMap((mission) =>
    mission.plan.map((step) => {
      const status = assignmentStatus(mission, step);
      return {
        id: step.id,
        goalId: resolvedGoalId,
        missionId: mission.id,
        missionTitle: mission.title,
        taskTitle: step.title,
        owner: step.owner,
        status,
        dueAt: step.due_at,
        nextCheckpointAt: mission.next_checkpoint_at,
        blocker:
          status === "blocked" || status === "waiting_on_human"
            ? mission.blocker?.summary ?? "依存作業の準備ができていません。"
            : undefined,
        reviewRequired:
          /review|QA|テスト|確認|レビュー|公開|リリース/i.test(step.title) ||
          step.owner === "clawops-qa",
        pmNextAction:
          status === "waiting_on_human"
            ? "判断パケットを準備し、依存作業は待機させてください。"
            : status === "blocked"
              ? "追加で割り当てる前に、依存関係を再計画またはブロック解除してください。"
              : status === "done"
                ? "目標完了レポートに根拠を添付してください。"
                : "チェックポイントを監視し、品質リスクが上がる場合はレビューを依頼してください。",
      } satisfies ProductAssignment;
    }),
  );
}

function deliverableStatus(status: string): ProductDeliverable["status"] {
  if (status === "accepted" || status === "published") return "accepted";
  if (status === "under_review" || status === "submitted") return "under_review";
  if (status === "revision_requested" || status === "rejected") return "blocked";
  return "in_progress";
}

function fromDomainDeliverable(
  state: PMStateLike,
  deliverable: DomainDeliverable,
): ProductDeliverable {
  return {
    id: deliverable.deliverable_id,
    goalId: deliverable.goal_id,
    title: deliverable.title,
    owner: ownerFromParticipant(state, deliverable.submitted_by_participant_id),
    status: deliverableStatus(deliverable.status),
    source: `${deliverable.deliverable_type.replace(/_/g, " ")} · ${deliverable.location_ref}`,
    evidenceRefs: [...deliverable.evidence_refs],
  };
}

export function deriveDeliverables(state: PMStateLike, goalId?: string | null): ProductDeliverable[] {
  const activeGoal = goalId ? null : getActiveGoal(state);
  const resolvedGoalId = goalId ?? activeGoal?.id ?? "goal";
  const domainDeliverables = stateArray(state, "deliverables")
    .filter((deliverable) => deliverable.goal_id === resolvedGoalId)
    .map((deliverable) => fromDomainDeliverable(state, deliverable));

  if (domainDeliverables.length > 0) return domainDeliverables;

  const requirements = getRequirements(state, resolvedGoalId);

  return requirements.map((requirement) => ({
    id: `deliverable-${requirement.id}`,
    goalId: requirement.goal_id,
    title: requirement.title,
    owner: requirement.owner,
    status:
      requirement.status === "satisfied"
        ? "accepted"
        : requirement.status === "verifying"
          || requirement.status === "verified"
          || requirement.status === "in_progress"
          ? "under_review"
          : requirement.status === "blocked"
              || requirement.status === "rejected"
              || requirement.status === "needs_refinement"
            ? "blocked"
            : "in_progress",
    source: requirement.verification_method,
    evidenceRefs: requirement.status === "blocked" ? [] : [requirement.acceptance_signal],
  }));
}

export function assignmentLoadByOwner(assignments: ProductAssignment[]) {
  return assignments.reduce<Record<string, number>>((acc, assignment) => {
    if (assignment.status === "done") return acc;
    acc[assignment.owner] = (acc[assignment.owner] ?? 0) + 1;
    return acc;
  }, {});
}

export function statusTone(status: string): "success" | "warn" | "danger" | "running" | "muted" {
  if (["completed", "done", "accepted", "satisfied", "verified", "published"].includes(status)) {
    return "success";
  }
  if (
    ["active", "running", "in_progress", "under_review", "ready", "assigned", "submitted"].includes(
      status,
    )
  ) {
    return "running";
  }
  if (
    [
      "at_risk",
      "blocked",
      "waiting",
      "waiting_on_human",
      "needs_refinement",
      "needs_revision",
      "planned",
      "draft",
    ].includes(status)
  ) {
    return "warn";
  }
  if (["failed", "cancelled", "rejected"].includes(status)) return "danger";
  return "muted";
}

const PRODUCT_STATUS_LABEL: Record<string, string> = {
  active: "進行中",
  at_risk: "リスクあり",
  blocked: "ブロック中",
  completed: "完了",
  paused: "一時停止",
  running: "実行中",
  in_progress: "進行中",
  under_review: "レビュー中",
  ready: "準備完了",
  in_review: "レビュー中",
  assigned: "割り当て済み",
  submitted: "提出済み",
  done: "完了",
  accepted: "受理済み",
  satisfied: "満たしています",
  verified: "検証済み",
  published: "公開済み",
  pending: "保留中",
  waiting: "待機中",
  waiting_on_human: "人間待ち",
  needs_refinement: "要精査",
  needs_revision: "要修正",
  planned: "計画済み",
  draft: "下書き",
  failed: "失敗",
  cancelled: "キャンセル済み",
  rejected: "却下",
  revision_requested: "修正依頼",
  awaiting_plan_approval: "計画承認待ち",
  planning: "計画中",
  approval_ready: "承認準備完了",
  dispatch_preview: "ディスパッチプレビュー",
  available: "対応可能",
  offline: "オフライン",
};

export function statusLabel(status: string): string {
  return PRODUCT_STATUS_LABEL[status] ?? status.replace(/_/g, " ");
}

export function ownerLabel(owner: string): string {
  const normalized = normalizeOwner(owner);
  if (normalized === "founder") return "人間";
  if (normalized === "pm") return "PM";
  if (normalized.startsWith("clawops-")) return agentDisplayName(normalized);
  if (normalized === "dev") return "開発";
  if (normalized === "writer") return "ライター";
  if (normalized === "research") return "リサーチ";
  if (normalized === "ops") return "運用";
  return normalized.replace(/^clawops-/, "");
}
