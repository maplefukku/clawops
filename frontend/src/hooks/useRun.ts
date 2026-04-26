"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { Run } from "@/types/entities";

export function useRun(id: string | null | undefined) {
  return useQuery({
    queryKey: qk.run(id ?? ""),
    queryFn: async () => (await fetcher<Run>(`/runs/${id}`)).data,
    enabled: !!id,
  });
}
