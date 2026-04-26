"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import type { PolicyDecisionRecord } from "@/types/entities";

export function useRunPolicyDecisions(id: string | null | undefined) {
  return useQuery({
    queryKey: ["runs", id ?? "", "policyDecisions"],
    queryFn: async () =>
      (await fetcher<PolicyDecisionRecord[]>(`/runs/${id}/policy-decisions`)).data,
    enabled: !!id,
  });
}
