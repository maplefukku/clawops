"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { Claim } from "@/types/entities";

export function useRunClaims(id: string | null | undefined) {
  return useQuery({
    queryKey: qk.runClaims(id ?? ""),
    queryFn: async () => (await fetcher<Claim[]>(`/runs/${id}/claims`)).data,
    enabled: !!id,
  });
}
