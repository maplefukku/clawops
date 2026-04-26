"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { Approval } from "@/types/entities";

export function useApproval(id: string | null | undefined) {
  return useQuery({
    queryKey: qk.approval(id ?? ""),
    queryFn: async () => (await fetcher<Approval>(`/approvals/${id}`)).data,
    enabled: !!id,
  });
}
