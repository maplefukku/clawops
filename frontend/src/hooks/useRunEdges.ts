"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { CorrelationEdge } from "@/types/entities";

export function useRunEdges(id: string | null | undefined) {
  return useQuery({
    queryKey: qk.runEdges(id ?? ""),
    queryFn: async () =>
      (await fetcher<CorrelationEdge[]>(`/runs/${id}/correlation-edges`)).data,
    enabled: !!id,
  });
}
