"use client";

import { useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetcher, postJson } from "@/lib/api";
import {
  pmState,
  type ChatMessage,
  type FounderInboxItem,
  type FounderInboxItemType,
  type InboxDecisionAction,
  type PMState,
} from "@/lib/mock-pm-state";
import type { PMOSGoalCommandState, PMOSGoalSummary } from "@/lib/mock-pm-os-state";
import { qk } from "@/lib/queryKeys";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

type PMPlanGoalResult = {
  pm_plan_id: string;
  goal_id: string;
  status: "draft" | "approval_ready" | "dispatch_preview";
  missions: unknown[];
  task_contracts: unknown[];
  assignments_preview: unknown[];
  approval_gates: string[];
  pm_recommendation: string;
  idempotent_replay?: boolean;
};

type DomainGoal = PMState["domainGoals"][number];
type FounderGoal = PMState["goals"][number];

export type CreateGoalInput = {
  title: string;
  description: string;
  desired_outcome: string | null;
  target_end_at: string | null;
  success_criteria: string[];
};

function normalizeFounderGoalStatus(
  status: DomainGoal["status"],
): FounderGoal["status"] {
  if (
    status === "active" ||
    status === "at_risk" ||
    status === "blocked" ||
    status === "completed" ||
    status === "paused"
  ) {
    return status;
  }

  if (status === "failed" || status === "cancelled" || status === "archived") {
    return "paused";
  }

  return "active";
}

function toFounderGoal(goal: DomainGoal): FounderGoal {
  return {
    id: goal.goal_id,
    title: goal.title,
    desired_outcome: goal.desired_outcome ?? goal.description,
    status: normalizeFounderGoalStatus(goal.status),
    owner: goal.created_by_actor_id,
    pm_agent_id: goal.pm_agent_id,
    target_end_at: goal.target_end_at ?? goal.created_at,
    success_criteria: goal.success_criteria,
  };
}

function mergeById<T>(
  current: T[],
  incoming: T[],
  getId: (item: T) => string,
): T[] {
  const items = new Map(current.map((item) => [getId(item), item]));
  incoming.forEach((item) => items.set(getId(item), item));
  return Array.from(items.values());
}

function mergePMOSGoals(state: PMState, goals: DomainGoal[]): PMState {
  if (goals.length === 0) return state;

  const activeGoalId =
    state.activeGoalId ??
    goals.find((goal) =>
      ["active", "at_risk", "blocked"].includes(goal.status),
    )?.goal_id ??
    goals[0]?.goal_id ??
    null;

  return {
    ...state,
    activeGoalId,
    domainGoals: mergeById(state.domainGoals, goals, (goal) => goal.goal_id),
    goals: mergeById(
      state.goals,
      goals.map((goal) => toFounderGoal(goal)),
      (goal) => goal.id,
    ),
  };
}

async function fetchFounderHQState(): Promise<PMState> {
  const [founderHQ, goals] = await Promise.all([
    fetcher<PMState>("/founder-hq"),
    fetcher<PMOSGoalSummary[]>("/goals"),
  ]);

  return mergePMOSGoals(founderHQ.data, goals.data);
}

function useIsHydratedClient() {
  return useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
}

export function useFounderHQ() {
  const hydrated = useIsHydratedClient();
  const query = useQuery<PMState>({
    queryKey: qk.founderHQ(),
    queryFn: fetchFounderHQState,
    staleTime: 10_000,
  });
  return { ...query, data: hydrated ? query.data : undefined };
}

export function usePMHealth() {
  const { data } = useFounderHQ();
  return data?.pmHealth ?? pmState.pmHealth;
}

export function useFounderBriefing() {
  const { data } = useFounderHQ();
  return data?.briefing ?? pmState.briefing;
}

export function useFounderInbox(
  filter?: { status?: FounderInboxItem["status"]; type?: FounderInboxItemType },
) {
  const { data } = useFounderHQ();
  const inbox = data?.inbox ?? pmState.inbox;
  if (!filter) return inbox;
  return inbox.filter((item) => {
    if (filter.status && item.status !== filter.status) return false;
    if (filter.type && item.type !== filter.type) return false;
    return true;
  });
}

export function useMissions() {
  const { data } = useFounderHQ();
  return data?.missions ?? pmState.missions;
}

export function useGoals() {
  const { data } = useFounderHQ();
  return data?.goals ?? pmState.goals;
}

export function useRequirements() {
  const { data } = useFounderHQ();
  return data?.requirements ?? pmState.requirements;
}

export function useTaskContracts() {
  const { data } = useFounderHQ();
  return data?.taskContracts ?? pmState.taskContracts;
}

export function useAssignments() {
  const { data } = useFounderHQ();
  return data?.assignments ?? pmState.assignments;
}

export function useReviewContracts() {
  const { data } = useFounderHQ();
  return data?.reviewContracts ?? pmState.reviewContracts;
}

export function useReviewResults() {
  const { data } = useFounderHQ();
  return data?.reviewResults ?? pmState.reviewResults;
}

export function useDomainGoals() {
  const { data } = useFounderHQ();
  return data?.domainGoals ?? pmState.domainGoals;
}

export function useActiveGoal() {
  const { data } = useFounderHQ();
  const activeGoalId = data?.activeGoalId ?? pmState.activeGoalId;
  const goals = data?.domainGoals ?? pmState.domainGoals;
  return goals.find((goal) => goal.goal_id === activeGoalId) ?? null;
}

export function useGoalById(goalId: string | null | undefined) {
  const { data } = useFounderHQ();
  const goals = data?.domainGoals ?? pmState.domainGoals;
  if (!goalId) return null;
  return goals.find((goal) => goal.goal_id === goalId) ?? null;
}

export function useGoalRequirements(goalId: string | null | undefined) {
  const { data } = useFounderHQ();
  const requirements = data?.domainRequirements ?? pmState.domainRequirements;
  if (!goalId) return [];
  return requirements.filter((requirement) => requirement.goal_id === goalId);
}

export function useGoalMissions(goalId: string | null | undefined) {
  const { data } = useFounderHQ();
  const missions = data?.goalMissions ?? pmState.goalMissions;
  if (!goalId) return [];
  return missions
    .filter((mission) => mission.goal_id === goalId)
    .sort((a, b) => a.sequence_index - b.sequence_index);
}

export function useGoalTaskContracts(goalId: string | null | undefined) {
  const { data } = useFounderHQ();
  const taskContracts =
    data?.domainTaskContracts ?? pmState.domainTaskContracts;
  if (!goalId) return [];
  return taskContracts.filter((contract) => contract.goal_id === goalId);
}

export function useGoalAssignments(goalId: string | null | undefined) {
  const { data } = useFounderHQ();
  const assignments = data?.domainAssignments ?? pmState.domainAssignments;
  if (!goalId) return [];
  return assignments.filter((assignment) => assignment.goal_id === goalId);
}

export function useGoalInbox(goalId: string | null | undefined) {
  const { data } = useFounderHQ();
  const items = data?.goalInbox ?? pmState.goalInbox;
  if (!goalId) return [];
  return items.filter((item) => item.goal_id === goalId);
}

export function useGoalDeliverables(goalId: string | null | undefined) {
  const { data } = useFounderHQ();
  const deliverables = data?.deliverables ?? pmState.deliverables;
  if (!goalId) return [];
  return deliverables.filter((deliverable) => deliverable.goal_id === goalId);
}

export function useGoalAutonomy(goalId: string | null | undefined) {
  const { data } = useFounderHQ();
  return {
    envelopes: (data?.autonomyEnvelopes ?? pmState.autonomyEnvelopes).filter(
      (item) => item.scope_id === goalId,
    ),
    standingOrders: (data?.standingOrders ?? pmState.standingOrders).filter(
      (item) => item.scope_id === goalId || item.scope_type === "organization",
    ),
    initiatives: (data?.pmInitiatives ?? pmState.pmInitiatives).filter(
      (item) => item.goal_id === goalId,
    ),
    ledger: (data?.autonomyLedger ?? pmState.autonomyLedger).filter(
      (item) => item.goal_id === goalId,
    ),
  };
}

export function useGoalOrganization(goalId: string | null | undefined) {
  const { data } = useFounderHQ();
  return {
    healthSnapshots: (
      data?.organizationHealthSnapshots ?? pmState.organizationHealthSnapshots
    ).filter((item) => item.goal_id === goalId),
    responsibilityBoundaries:
      data?.responsibilityBoundaries ?? pmState.responsibilityBoundaries,
    delegationDecisions: (
      data?.delegationDecisions ?? pmState.delegationDecisions
    ).filter((item) => item.goal_id === goalId),
  };
}

export function useFounderAgents() {
  const { data } = useFounderHQ();
  return data?.agents ?? pmState.agents;
}

export function useOrgIntelligence() {
  const { data } = useFounderHQ();
  return data?.org ?? pmState.org;
}

export function useChatTranscript() {
  const { data } = useFounderHQ();
  return data?.chatTranscript ?? pmState.chatTranscript;
}

export function useChatReply() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (promptText: string) =>
      (
        await postJson<{ prompt: string }, ChatMessage>(
          "/founder-hq/messages",
          { prompt: promptText },
        )
      ).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.founderHQ() });
    },
  });
}

export function useCreateGoal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateGoalInput) =>
      (
        await postJson<
          CreateGoalInput & { idempotency_key: string },
          PMOSGoalCommandState
        >("/goals", {
          ...input,
          idempotency_key:
            typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `${Date.now()}:${input.title}`,
        })
      ).data,
    onSuccess: async (created) => {
      const goalId = created.goal.goal_id;

      queryClient.setQueryData(qk.goal(goalId), created);
      queryClient.setQueryData<PMState>(qk.founderHQ(), (current) =>
        mergePMOSGoals(current ?? pmState, [created.goal]),
      );

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: qk.goals() }),
        queryClient.invalidateQueries({ queryKey: qk.goal(goalId) }),
        queryClient.invalidateQueries({ queryKey: qk.founderHQ() }),
      ]);
    },
  });
}

export function usePlanPMGoal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (goalId: string) =>
      postJson<{ planning_mode: "approval_ready" }, PMPlanGoalResult>(
        `/goals/${goalId}/plan`,
        { planning_mode: "approval_ready" },
      ),
    onSuccess: async (_result, goalId) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: qk.goal(goalId) }),
        queryClient.invalidateQueries({ queryKey: qk.goals() }),
        queryClient.invalidateQueries({ queryKey: qk.founderHQ() }),
        queryClient.invalidateQueries({ queryKey: qk.autonomy(goalId) }),
      ]);
    },
  });
}

export function useDecideFounderInboxItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      selectedOptionId,
    }: {
      id: string;
      selectedOptionId: InboxDecisionAction | null;
    }) =>
      postJson<
        { selected_option_id: InboxDecisionAction | null; idempotency_key: string },
        FounderInboxItem
      >(`/founder-hq/inbox/${id}/decide`, {
        selected_option_id: selectedOptionId,
        idempotency_key: `${id}:${selectedOptionId ?? "approve"}`,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.founderHQ() });
      queryClient.invalidateQueries({ queryKey: qk.health() });
    },
  });
}
