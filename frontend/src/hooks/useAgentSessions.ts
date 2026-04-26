"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";

export function useAgentSessions(id: string | null | undefined) {
  return useQuery({
    queryKey: qk.agentSessions(id ?? ""),
    queryFn: async () =>
      (
        await fetcher<
          {
            session_id: string;
            started_at: string;
            ended_at: string | null;
            runs_count: number;
          }[]
        >(`/agents/${id}/sessions`)
      ).data,
    enabled: !!id,
  });
}
