"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { Agent } from "@/types/entities";

export function useAgents() {
  return useQuery({
    queryKey: qk.agents(),
    queryFn: async () => (await fetcher<Agent[]>("/agents")).data,
  });
}
