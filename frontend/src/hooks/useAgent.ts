"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { Agent } from "@/types/entities";

export function useAgent(id: string | null | undefined) {
  return useQuery({
    queryKey: qk.agent(id ?? ""),
    queryFn: async () => (await fetcher<Agent>(`/agents/${id}`)).data,
    enabled: !!id,
  });
}
