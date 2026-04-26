"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type {
  PMAgentSnapshot,
  PMAgentTrace,
  PMAgentVectorMemorySearchHit,
} from "@/lib/pm-agent/types";

type PMAgentArtifactFilters = {
  runId?: string | null;
  goalId?: string | null;
  memoryQuery?: string | null;
  limit?: number;
};

function clean(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function withParams(
  path: string,
  params: Record<string, string | number | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export function usePMAgentArtifacts({
  runId,
  goalId,
  memoryQuery,
  limit = 20,
}: PMAgentArtifactFilters) {
  const cleanRunId = clean(runId);
  const cleanGoalId = clean(goalId);
  const cleanMemoryQuery = clean(memoryQuery);

  const traces = useQuery({
    queryKey: qk.pmAgentTraces(cleanRunId, cleanGoalId, limit),
    queryFn: async () =>
      (
        await fetcher<PMAgentTrace[]>(
          withParams("/pm-agent/traces", {
            run_id: cleanRunId,
            goal_id: cleanGoalId,
            limit,
          }),
        )
      ).data,
    enabled: Boolean(cleanRunId || cleanGoalId),
  });

  const snapshots = useQuery({
    queryKey: qk.pmAgentSnapshots(cleanRunId, cleanGoalId, limit),
    queryFn: async () =>
      (
        await fetcher<PMAgentSnapshot[]>(
          withParams("/pm-agent/snapshots", {
            run_id: cleanRunId,
            goal_id: cleanGoalId,
            limit,
          }),
        )
      ).data,
    enabled: Boolean(cleanRunId || cleanGoalId),
  });

  const vectorMemory = useQuery({
    queryKey: qk.pmAgentVectorMemory(
      cleanMemoryQuery ?? "",
      cleanGoalId,
      cleanRunId,
      limit,
    ),
    queryFn: async () =>
      (
        await fetcher<PMAgentVectorMemorySearchHit[]>(
          withParams("/pm-agent/vector-memory/search", {
            query: cleanMemoryQuery,
            goal_id: cleanGoalId,
            run_id: cleanRunId,
            limit,
          }),
        )
      ).data,
    enabled: Boolean(cleanMemoryQuery),
  });

  return {
    traces,
    snapshots,
    vectorMemory,
  };
}
