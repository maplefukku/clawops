"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { Approval } from "@/types/entities";

export function useApprovals() {
  return useQuery({
    queryKey: qk.approvals(),
    queryFn: async () => (await fetcher<Approval[]>("/approvals")).data,
  });
}
