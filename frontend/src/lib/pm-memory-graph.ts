import { db } from "@/lib/mock-db";
import type { PMOSGoalCommandState } from "@/lib/mock-pm-os-state";
import type {
  Assignment,
  Capability,
  Deliverable,
  InboxItem,
  Participant,
  TaskContract,
} from "@/types/entities";

export type PMMemoryNodeType =
  | "goal"
  | "requirement"
  | "mission"
  | "task_contract"
  | "assignment"
  | "agent"
  | "evidence"
  | "decision";

export type PMMemoryEdgeType =
  | "satisfies"
  | "decomposes_to"
  | "assigned_to"
  | "blocked_by"
  | "supported_by_evidence"
  | "requires_decision"
  | "depends_on"
  | "has_capability";

export type PMMemoryConfidence =
  | "exact"
  | "declared"
  | "configured"
  | "observed"
  | "verified"
  | "derived"
  | "inferred"
  | "conflict"
  | "unknown";

export type PMMemoryGraphNode = {
  id: string;
  type: PMMemoryNodeType;
  label: string;
  summary?: string | null;
  status?: string | null;
  priority?: string | null;
  risk_tier?: string | null;
  confidence?: PMMemoryConfidence;
  metadata?: Record<string, unknown>;
};

export type PMMemoryGraphEdge = {
  id: string;
  source: string;
  target: string;
  type: PMMemoryEdgeType;
  confidence: PMMemoryConfidence;
  label?: string;
  metadata?: Record<string, unknown>;
};

export type PMMemoryGraph = {
  goal_id: string;
  nodes: PMMemoryGraphNode[];
  edges: PMMemoryGraphEdge[];
  metadata: {
    builder: "deterministic_pm_memory_graph_v0";
    graph_rag_ready: boolean;
    generated_at: string;
    node_count: number;
    edge_count: number;
  };
};

export type PMMemoryGraphSearchQuery = {
  query: string;
  goal_id?: string;
  subject_id?: string;
  node_types?: PMMemoryNodeType[];
  limit?: number;
};

export type PMMemoryGraphSearchHit = {
  subject_id: string;
  node_type: PMMemoryNodeType;
  score: number;
  reason: string;
  evidence_refs: string[];
};

export type PMMemoryGraphVectorIndex = {
  search(query: PMMemoryGraphSearchQuery): Promise<PMMemoryGraphSearchHit[]>;
};

export type PMMemoryGraphSource = {
  getGoalSnapshot(goalId: string): PMOSGoalCommandState | null;
  listGoalIds(): string[];
  vectorIndex?: PMMemoryGraphVectorIndex;
};

export type PMMemoryBlocker = {
  blocker_id: string;
  blocker_type: PMMemoryNodeType;
  title: string;
  status?: string | null;
  priority?: string | null;
  risk_tier?: string | null;
  blocked_subject_ids: string[];
  evidence_refs: string[];
  due_at?: string | null;
  reason?: string;
};

export type PMMemoryEvidenceRelation = {
  evidence_id: string;
  label: string;
  goal_id: string;
  supported_subject_ids: string[];
  via_edge_ids: string[];
  confidence: PMMemoryConfidence;
  metadata?: Record<string, unknown>;
};

export type PMMemoryAssignmentOwnerFit = {
  goal_id: string;
  assignments: {
    assignment_id: string;
    task_contract_id: string;
    assignee_participant_id: string;
    assignee_label: string;
    fit_score: number;
    fit: "strong" | "adequate" | "weak" | "blocked";
    reasons: string[];
    risks: string[];
    matched_capability_ids: string[];
    evidence_refs: string[];
  }[];
};

export const deterministicPMMemoryGraphSource: PMMemoryGraphSource = {
  getGoalSnapshot: (goalId) => db.getPMOSGoal(goalId),
  listGoalIds: () => db.listPMOSGoals().map((goal) => goal.goal_id),
};

export function buildGoalMemoryGraph(
  goalId: string,
  source: PMMemoryGraphSource = deterministicPMMemoryGraphSource,
): PMMemoryGraph | null {
  const snapshot = source.getGoalSnapshot(goalId);
  if (!snapshot) return null;
  return buildDeterministicGraph(snapshot);
}

export function findBlockers(
  goalId: string,
  source: PMMemoryGraphSource = deterministicPMMemoryGraphSource,
): PMMemoryBlocker[] {
  const graph = buildGoalMemoryGraph(goalId, source);
  if (!graph) return [];

  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
  const blockers = new Map<string, PMMemoryBlocker>();

  for (const edge of graph.edges) {
    if (edge.type !== "blocked_by") continue;

    const blockerNode = nodes.get(edge.target);
    if (!blockerNode) continue;

    const existing = blockers.get(blockerNode.id);
    const nextBlockedSubjects = existing?.blocked_subject_ids ?? [];
    const evidenceRefs = readStringArray(blockerNode.metadata?.evidence_refs);

    blockers.set(blockerNode.id, {
      blocker_id: blockerNode.id,
      blocker_type: blockerNode.type,
      title: blockerNode.label,
      status: blockerNode.status,
      priority: blockerNode.priority,
      risk_tier: blockerNode.risk_tier,
      blocked_subject_ids: Array.from(new Set([...nextBlockedSubjects, edge.source])),
      evidence_refs: evidenceRefs,
      due_at: readNullableString(blockerNode.metadata?.due_at),
      reason: readString(edge.metadata?.reason),
    });
  }

  return Array.from(blockers.values()).sort((a, b) => {
    const riskDelta = riskRank(b.risk_tier) - riskRank(a.risk_tier);
    if (riskDelta !== 0) return riskDelta;
    return (a.due_at ?? "").localeCompare(b.due_at ?? "");
  });
}

export function findRelatedEvidence(
  subjectId: string,
  source: PMMemoryGraphSource = deterministicPMMemoryGraphSource,
): PMMemoryEvidenceRelation[] {
  const goalIds = source.listGoalIds();
  const relations = new Map<string, PMMemoryEvidenceRelation>();

  for (const goalId of goalIds) {
    const graph = buildGoalMemoryGraph(goalId, source);
    if (!graph) continue;

    const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
    for (const edge of graph.edges) {
      if (edge.type !== "supported_by_evidence") continue;
      if (edge.source !== subjectId && edge.target !== subjectId) continue;

      const evidenceId = edge.source === subjectId ? edge.target : edge.source;
      const evidenceNode = nodes.get(evidenceId);
      if (evidenceNode?.type !== "evidence") continue;

      const key = `${goalId}:${evidenceId}`;
      const existing = relations.get(key);
      const supportedSubject = edge.source === subjectId ? subjectId : edge.target;

      relations.set(key, {
        evidence_id: evidenceId,
        label: evidenceNode.label,
        goal_id: goalId,
        supported_subject_ids: Array.from(
          new Set([...(existing?.supported_subject_ids ?? []), supportedSubject]),
        ),
        via_edge_ids: Array.from(new Set([...(existing?.via_edge_ids ?? []), edge.id])),
        confidence: strongerConfidence(existing?.confidence, edge.confidence),
        metadata: evidenceNode.metadata,
      });
    }
  }

  return Array.from(relations.values()).sort((a, b) =>
    a.evidence_id.localeCompare(b.evidence_id),
  );
}

export function findAssignmentOwnerFit(
  goalId: string,
  source: PMMemoryGraphSource = deterministicPMMemoryGraphSource,
): PMMemoryAssignmentOwnerFit {
  const snapshot = source.getGoalSnapshot(goalId);
  if (!snapshot) return { goal_id: goalId, assignments: [] };

  const participants = new Map(
    snapshot.participants.map((participant) => [participant.participant_id, participant]),
  );
  const tasks = new Map(
    snapshot.task_contracts.map((task) => [task.task_contract_id, task]),
  );
  const capabilitiesByParticipant = groupBy(
    snapshot.capabilities,
    (capability) => capability.participant_id,
  );

  return {
    goal_id: goalId,
    assignments: snapshot.assignments.map((assignment) => {
      const task = tasks.get(assignment.task_contract_id);
      const participant = participants.get(assignment.assignee_participant_id);
      const capabilities = capabilitiesByParticipant.get(assignment.assignee_participant_id) ?? [];
      return scoreOwnerFit(assignment, task, participant, capabilities);
    }),
  };
}

function buildDeterministicGraph(snapshot: PMOSGoalCommandState): PMMemoryGraph {
  const nodes = new Map<string, PMMemoryGraphNode>();
  const edges = new Map<string, PMMemoryGraphEdge>();
  const participants = new Map(
    snapshot.participants.map((participant) => [participant.participant_id, participant]),
  );
  const missions = new Map(snapshot.missions.map((mission) => [mission.mission_id, mission]));
  const tasks = new Map(
    snapshot.task_contracts.map((task) => [task.task_contract_id, task]),
  );
  const assignments = new Map(
    snapshot.assignments.map((assignment) => [assignment.assignment_id, assignment]),
  );
  const capabilitiesByParticipant = groupBy(
    snapshot.capabilities,
    (capability) => capability.participant_id,
  );

  const addNode = (node: PMMemoryGraphNode) => {
    const existing = nodes.get(node.id);
    nodes.set(node.id, {
      ...existing,
      ...node,
      metadata: { ...(existing?.metadata ?? {}), ...(node.metadata ?? {}) },
    });
  };

  const addEdge = (edge: Omit<PMMemoryGraphEdge, "id">) => {
    const id = edgeId(edge.source, edge.type, edge.target);
    if (!edges.has(id)) edges.set(id, { id, ...edge });
  };

  const addEvidenceNode = (evidenceRef: string, metadata: Record<string, unknown> = {}) => {
    addNode({
      id: evidenceRef,
      type: "evidence",
      label: titleizeEvidenceRef(evidenceRef),
      confidence: "derived",
      metadata: {
        evidence_ref: evidenceRef,
        evidence_kind: inferEvidenceKind(evidenceRef),
        ...metadata,
      },
    });
  };

  const addEvidenceRefs = (
    subjectId: string,
    evidenceRefs: string[],
    metadata: Record<string, unknown> = {},
  ) => {
    for (const evidenceRef of evidenceRefs) {
      addEvidenceNode(evidenceRef);
      addEdge({
        source: subjectId,
        target: evidenceRef,
        type: "supported_by_evidence",
        confidence: "derived",
        metadata,
      });
    }
  };

  addNode({
    id: snapshot.goal.goal_id,
    type: "goal",
    label: snapshot.goal.title,
    summary: snapshot.goal.desired_outcome,
    status: snapshot.goal.status,
    priority: snapshot.goal.priority,
    confidence: "declared",
    metadata: {
      pm_agent_id: snapshot.goal.pm_agent_id,
      success_criteria: snapshot.goal.success_criteria,
      target_end_at: snapshot.goal.target_end_at,
    },
  });

  for (const requirement of snapshot.requirements) {
    addNode({
      id: requirement.requirement_id,
      type: "requirement",
      label: requirement.title,
      summary: requirement.description,
      status: requirement.status,
      priority: requirement.priority,
      confidence: requirement.confidence,
      metadata: {
        requirement_type: requirement.requirement_type,
        abstraction_level: requirement.abstraction_level,
        owner_participant_id: requirement.owner_participant_id,
        acceptance_signal: requirement.acceptance_signal,
        verification_method: requirement.verification_method,
        evidence_refs: requirement.evidence_refs,
      },
    });

    const parentId = requirement.parent_requirement_id ?? snapshot.goal.goal_id;
    addEdge({
      source: parentId,
      target: requirement.requirement_id,
      type: "decomposes_to",
      confidence: requirement.confidence,
    });
    addEdge({
      source: requirement.requirement_id,
      target: snapshot.goal.goal_id,
      type: "satisfies",
      confidence: requirement.confidence,
    });
    addEvidenceRefs(requirement.requirement_id, requirement.evidence_refs, {
      subject_type: "requirement",
    });
  }

  for (const participant of snapshot.participants) {
    const capabilities = capabilitiesByParticipant.get(participant.participant_id) ?? [];
    addNode({
      id: participant.participant_id,
      type: "agent",
      label: participant.display_name,
      status: participant.status,
      confidence: "configured",
      metadata: {
        participant_type: participant.participant_type,
        actor_ref: participant.actor_ref,
        agent_id: participant.agent_id,
        availability: participant.availability,
        approval_authority: participant.approval_authority,
        capabilities: capabilities.map((capability) => ({
          capability_id: capability.capability_id,
          capability_key: capability.capability_key,
          display_name: capability.display_name,
          level: capability.level,
          confidence: capability.confidence,
          limitations: capability.limitations,
          requires_approval_for: capability.requires_approval_for,
        })),
      },
    });
  }

  for (const capability of snapshot.capabilities) {
    addEvidenceRefs(capability.participant_id, capability.evidence_refs, {
      subject_type: "agent_capability",
      capability_id: capability.capability_id,
    });
  }

  for (const mission of snapshot.missions) {
    addNode({
      id: mission.mission_id,
      type: "mission",
      label: mission.title,
      summary: mission.description,
      status: mission.status,
      priority: mission.priority,
      confidence: "derived",
      metadata: {
        owner_participant_id: mission.owner_participant_id,
        pm_rationale: mission.pm_rationale,
        depends_on_mission_ids: mission.depends_on_mission_ids,
      },
    });
    addEdge({
      source: snapshot.goal.goal_id,
      target: mission.mission_id,
      type: "decomposes_to",
      confidence: "derived",
    });
    if (mission.owner_participant_id) {
      addEdge({
        source: mission.mission_id,
        target: mission.owner_participant_id,
        type: "assigned_to",
        confidence: "configured",
      });
    }
    for (const dependencyId of mission.depends_on_mission_ids) {
      addEdge({
        source: mission.mission_id,
        target: dependencyId,
        type: "depends_on",
        confidence: "configured",
      });
      const dependency = missions.get(dependencyId);
      if (dependency && ["blocked", "waiting"].includes(dependency.status)) {
        addEdge({
          source: mission.mission_id,
          target: dependencyId,
          type: "blocked_by",
          confidence: "derived",
          metadata: { reason: "upstream mission is not ready" },
        });
      }
    }
  }

  for (const task of snapshot.task_contracts) {
    addNode({
      id: task.task_contract_id,
      type: "task_contract",
      label: task.title,
      summary: task.objective,
      status: task.status,
      risk_tier: task.risk_tier,
      confidence: "derived",
      metadata: {
        mission_id: task.mission_id,
        requirement_ids: task.requirement_ids,
        approval_gates: task.approval_gates,
        stop_conditions: task.stop_conditions,
        expected_artifacts: task.expected_artifacts,
        deadline_at: task.deadline_at,
        review_required: task.review_required,
      },
    });
    addEdge({
      source: task.mission_id,
      target: task.task_contract_id,
      type: "decomposes_to",
      confidence: "derived",
    });
    for (const requirementId of task.requirement_ids) {
      addEdge({
        source: task.task_contract_id,
        target: requirementId,
        type: "satisfies",
        confidence: "derived",
      });
    }
  }

  for (const assignment of snapshot.assignments) {
    const task = tasks.get(assignment.task_contract_id);
    const assignee = participants.get(assignment.assignee_participant_id);
    addNode({
      id: assignment.assignment_id,
      type: "assignment",
      label: task ? `${task.title} の割り当て` : assignment.assignment_id,
      summary: assignment.assignment_reason,
      status: assignment.status,
      risk_tier: task?.risk_tier,
      confidence: "configured",
      metadata: {
        task_contract_id: assignment.task_contract_id,
        mission_id: assignment.mission_id,
        assignee_participant_id: assignment.assignee_participant_id,
        assignee_type: assignment.assignee_type,
        assignee_label: assignee?.display_name ?? "不明",
        due_at: assignment.due_at,
        review_required: assignment.review_required,
        current_run_id: assignment.current_run_id,
      },
    });
    addEdge({
      source: assignment.task_contract_id,
      target: assignment.assignment_id,
      type: "decomposes_to",
      confidence: "configured",
    });
    addEdge({
      source: assignment.assignment_id,
      target: assignment.assignee_participant_id,
      type: "assigned_to",
      confidence: "configured",
      metadata: {
        assignment_reason: assignment.assignment_reason,
        assignee_status: assignee?.status,
      },
    });
  }

  for (const decision of snapshot.pending_decisions) {
    addDecisionNode(decision, addNode);
    addEdge({
      source: snapshot.goal.goal_id,
      target: decision.inbox_item_id,
      type: "requires_decision",
      confidence: decision.confidence,
    });
    addDecisionSubjectEdges(decision, addEdge);
    addEvidenceRefs(decision.inbox_item_id, decision.evidence_refs, {
      subject_type: "decision",
    });
  }

  for (const deliverable of snapshot.deliverables) {
    addDeliverableEvidenceNode(deliverable, addNode);
    addEvidenceRefs(deliverable.deliverable_id, deliverable.evidence_refs, {
      subject_type: "deliverable",
    });
    addEdge({
      source: snapshot.goal.goal_id,
      target: deliverable.deliverable_id,
      type: "supported_by_evidence",
      confidence: "derived",
      metadata: { subject_type: "goal", evidence_kind: "deliverable" },
    });
    addEvidenceOwners(deliverable, addEdge);
  }

  for (const decision of snapshot.pending_decisions) {
    addBlockedByDecisionEdges(decision, addEdge, {
      missions,
      tasks,
      assignments,
    });
  }

  const graphNodes = Array.from(nodes.values());
  const graphEdges = Array.from(edges.values());

  return {
    goal_id: snapshot.goal.goal_id,
    nodes: graphNodes,
    edges: graphEdges,
    metadata: {
      builder: "deterministic_pm_memory_graph_v0",
      graph_rag_ready: true,
      generated_at: new Date().toISOString(),
      node_count: graphNodes.length,
      edge_count: graphEdges.length,
    },
  };
}

function addDecisionNode(
  decision: InboxItem,
  addNode: (node: PMMemoryGraphNode) => void,
) {
  addNode({
    id: decision.inbox_item_id,
    type: "decision",
    label: decision.title,
    summary: decision.summary,
    status: decision.status,
    priority: decision.priority,
    risk_tier: decision.risk_tier,
    confidence: decision.confidence,
    metadata: {
      decision_type: decision.type,
      why_human_needed: decision.why_human_needed,
      pm_recommendation: decision.pm_recommendation,
      options: decision.options,
      ignored_impact: decision.ignored_impact,
      due_at: decision.due_at,
      evidence_refs: decision.evidence_refs,
      mission_id: decision.mission_id,
      task_contract_id: decision.task_contract_id,
      assignment_id: decision.assignment_id,
    },
  });
}

function addDecisionSubjectEdges(
  decision: InboxItem,
  addEdge: (edge: Omit<PMMemoryGraphEdge, "id">) => void,
) {
  for (const subjectId of [
    decision.mission_id,
    decision.task_contract_id,
    decision.assignment_id,
  ].filter((value): value is string => Boolean(value))) {
    addEdge({
      source: subjectId,
      target: decision.inbox_item_id,
      type: "requires_decision",
      confidence: decision.confidence,
    });
  }
}

function addBlockedByDecisionEdges(
  decision: InboxItem,
  addEdge: (edge: Omit<PMMemoryGraphEdge, "id">) => void,
  indexes: {
    missions: Map<string, { status: string }>;
    tasks: Map<string, { status: string }>;
    assignments: Map<string, { status: string }>;
  },
) {
  const linkedSubjects = [
    {
      id: decision.assignment_id,
      status: decision.assignment_id
        ? indexes.assignments.get(decision.assignment_id)?.status
        : null,
    },
    {
      id: decision.task_contract_id,
      status: decision.task_contract_id
        ? indexes.tasks.get(decision.task_contract_id)?.status
        : null,
    },
    {
      id: decision.mission_id,
      status: decision.mission_id ? indexes.missions.get(decision.mission_id)?.status : null,
    },
  ];

  for (const subject of linkedSubjects) {
    if (!subject.id) continue;
    if (decision.status !== "pending") continue;
    if (!["blocked", "waiting", "pending"].includes(subject.status ?? "pending")) continue;
    addEdge({
      source: subject.id,
      target: decision.inbox_item_id,
      type: "blocked_by",
      confidence: decision.confidence,
      metadata: { reason: decision.summary },
    });
  }
}

function addDeliverableEvidenceNode(
  deliverable: Deliverable,
  addNode: (node: PMMemoryGraphNode) => void,
) {
  addNode({
    id: deliverable.deliverable_id,
    type: "evidence",
    label: deliverable.title,
    status: deliverable.status,
    confidence: "derived",
    metadata: {
      evidence_kind: "deliverable",
      deliverable_type: deliverable.deliverable_type,
      location_ref: deliverable.location_ref,
      version: deliverable.version,
      quality_status: deliverable.quality_status,
      acceptance_results: deliverable.acceptance_results,
      evidence_refs: deliverable.evidence_refs,
      task_contract_id: deliverable.task_contract_id,
      assignment_id: deliverable.assignment_id,
      mission_id: deliverable.mission_id,
    },
  });
}

function addEvidenceOwners(
  deliverable: Deliverable,
  addEdge: (edge: Omit<PMMemoryGraphEdge, "id">) => void,
) {
  for (const subjectId of [
    deliverable.assignment_id,
    deliverable.task_contract_id,
    deliverable.mission_id,
  ]) {
    addEdge({
      source: subjectId,
      target: deliverable.deliverable_id,
      type: "supported_by_evidence",
      confidence: "derived",
      metadata: {
        evidence_kind: "deliverable",
        deliverable_type: deliverable.deliverable_type,
      },
    });
  }
}

function scoreOwnerFit(
  assignment: Assignment,
  task: TaskContract | undefined,
  participant: Participant | undefined,
  capabilities: Capability[],
): PMMemoryAssignmentOwnerFit["assignments"][number] {
  if (!task || !participant) {
    return {
      assignment_id: assignment.assignment_id,
      task_contract_id: assignment.task_contract_id,
      assignee_participant_id: assignment.assignee_participant_id,
      assignee_label: "不明",
      fit_score: 0,
      fit: "weak",
      reasons: ["割り当てが存在しないタスク契約または担当者を参照しています。"],
      risks: ["参照情報が揃っていないため、担当適合度を評価できません。"],
      matched_capability_ids: [],
      evidence_refs: [],
    };
  }

  let score = 35;
  const reasons: string[] = [];
  const risks: string[] = [];
  const evidenceRefs = new Set<string>();
  const matchedCapabilities = capabilities.filter((capability) =>
    capabilityMatchesTask(capability, task),
  );

  for (const capability of matchedCapabilities) {
    for (const ref of capability.evidence_refs) evidenceRefs.add(ref);
  }

  if (matchedCapabilities.length > 0) {
    score += Math.min(30, 12 + matchedCapabilities.length * 8);
    reasons.push(
      `${matchedCapabilities.length}件の設定済み能力シグナルがタスクに一致しました。`,
    );
  } else if (participant.participant_type === "ai_agent") {
    risks.push("タスク契約に明確に一致する設定済み能力がありません。");
  }

  const approvalOverlap = countTokenOverlap(task.approval_gates, participant.approval_authority);
  if (participant.participant_type === "human" && task.approval_gates.length > 0) {
    score += 25;
    reasons.push("明示的な承認ゲートを持つタスクには人間の担当者が適しています。");
  } else if (approvalOverlap > 0) {
    score += Math.min(20, approvalOverlap * 10);
    reasons.push("担当者の権限がタスクの承認ゲートと重なっています。");
  } else if (task.approval_gates.length > 0 && participant.participant_type !== "human") {
    risks.push("この担当者だけでは閉じられない承認ゲートがタスクにあります。");
  }

  if (participant.status === "available") {
    score += 15;
    reasons.push("担当者は現在対応可能です。");
  } else if (participant.status === "busy") {
    score -= 8;
    risks.push("担当者は対応中です。");
  } else if (["blocked", "offline"].includes(participant.status)) {
    score -= 25;
    risks.push(`担当者の状態は ${memoryStatusLabel(participant.status)} です。`);
  }

  if (assignment.status === "blocked") {
    score -= 25;
    risks.push("割り当ては現在ブロック中です。");
  } else if (["in_progress", "under_review", "submitted"].includes(assignment.status)) {
    score += 10;
    reasons.push(`割り当てはすでに ${memoryStatusLabel(assignment.status)} です。`);
  }

  if (task.risk_tier === "red" && participant.participant_type !== "human") {
    score -= 5;
    risks.push("高リスク作業には明確なレビューまたは承認境界が必要です。");
  }

  const boundedScore = Math.max(0, Math.min(100, score));

  return {
    assignment_id: assignment.assignment_id,
    task_contract_id: assignment.task_contract_id,
    assignee_participant_id: assignment.assignee_participant_id,
    assignee_label: participant.display_name,
    fit_score: boundedScore,
    fit: fitLabel(boundedScore, assignment.status),
    reasons,
    risks,
    matched_capability_ids: matchedCapabilities.map((capability) => capability.capability_id),
    evidence_refs: Array.from(evidenceRefs),
  };
}

function capabilityMatchesTask(capability: Capability, task: TaskContract): boolean {
  const taskTerms = termSet([
    task.title,
    task.objective,
    ...task.allowed_tools,
    ...task.expected_artifacts,
    ...task.acceptance_criteria,
  ]);
  const capabilityTerms = termSet([
    capability.capability_key,
    capability.display_name,
    ...capability.limitations,
  ]);
  for (const keyword of capabilityKeywordHints(capability.capability_key)) {
    capabilityTerms.add(keyword);
  }
  for (const term of capabilityTerms) {
    if (taskTerms.has(term)) return true;
  }
  return false;
}

function capabilityKeywordHints(capabilityKey: string): string[] {
  if (capabilityKey.includes("stripe")) {
    return ["billing", "checkout", "webhook", "refund", "stripe"];
  }
  if (capabilityKey.includes("quality") || capabilityKey.includes("review")) {
    return ["qa", "quality", "review", "release", "gate"];
  }
  if (capabilityKey.includes("planning") || capabilityKey.includes("pm")) {
    return ["plan", "planning", "replan", "decision", "approval", "packet", "release"];
  }
  return [];
}

function countTokenOverlap(left: string[], right: string[]): number {
  const leftTerms = termSet(left);
  const rightTerms = termSet(right);
  let count = 0;
  for (const term of leftTerms) {
    if (rightTerms.has(term)) count += 1;
  }
  return count;
}

function termSet(values: string[]): Set<string> {
  return new Set(
    values
      .join(" ")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((term) => term.length > 2),
  );
}

function fitLabel(
  score: number,
  assignmentStatus: Assignment["status"],
): PMMemoryAssignmentOwnerFit["assignments"][number]["fit"] {
  if (assignmentStatus === "blocked") return "blocked";
  if (score >= 75) return "strong";
  if (score >= 50) return "adequate";
  return "weak";
}

function memoryStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    accepted: "受理済み",
    active: "進行中",
    assigned: "割り当て済み",
    available: "対応可能",
    blocked: "ブロック中",
    busy: "対応中",
    done: "完了",
    in_progress: "進行中",
    offline: "オフライン",
    submitted: "提出済み",
    under_review: "レビュー中",
    waiting_on_human: "人間待ち",
  };
  return labels[status] ?? status;
}

function groupBy<T>(
  values: T[],
  keyFn: (value: T) => string,
): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const value of values) {
    const key = keyFn(value);
    groups.set(key, [...(groups.get(key) ?? []), value]);
  }
  return groups;
}

function edgeId(source: string, type: PMMemoryEdgeType, target: string): string {
  return `edge:${idPart(source)}:${type}:${idPart(target)}`;
}

function idPart(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]+/g, "_");
}

function titleizeEvidenceRef(ref: string): string {
  return ref
    .replace(/^run:/, "run ")
    .replace(/[-_:]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function inferEvidenceKind(ref: string): string {
  if (ref.startsWith("run:")) return "run";
  if (ref.includes("audit")) return "audit";
  if (ref.includes("smoke") || ref.includes("qa")) return "quality";
  if (ref.includes("pricing")) return "research";
  return "reference";
}

function riskRank(risk: string | null | undefined): number {
  if (risk === "black") return 5;
  if (risk === "red") return 4;
  if (risk === "orange") return 3;
  if (risk === "yellow") return 2;
  if (risk === "green") return 1;
  return 0;
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function readNullableString(value: unknown): string | null | undefined {
  return value === null || typeof value === "string" ? value : undefined;
}

function readStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function strongerConfidence(
  left: PMMemoryConfidence | undefined,
  right: PMMemoryConfidence,
): PMMemoryConfidence {
  if (!left) return right;
  const rank = new Map<PMMemoryConfidence, number>([
    ["exact", 8],
    ["verified", 7],
    ["observed", 6],
    ["declared", 5],
    ["configured", 4],
    ["derived", 3],
    ["inferred", 2],
    ["conflict", 1],
    ["unknown", 0],
  ]);
  return (rank.get(left) ?? 0) >= (rank.get(right) ?? 0) ? left : right;
}
