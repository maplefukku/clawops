"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { GovernancePolicy } from "@/types/entities";

export function useGovernancePolicy() {
  return useQuery({
    queryKey: qk.governancePolicy(),
    queryFn: async () =>
      (await fetcher<GovernancePolicy>("/governance/policy")).data,
  });
}
