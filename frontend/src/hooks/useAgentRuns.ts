"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { Run } from "@/types/entities";

export function useAgentRuns(id: string | null | undefined) {
  return useQuery({
    queryKey: qk.agentRuns(id ?? ""),
    queryFn: async () => (await fetcher<Run[]>(`/agents/${id}/runs`)).data,
    enabled: !!id,
  });
}
