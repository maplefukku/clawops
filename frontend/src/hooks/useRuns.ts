"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { Run } from "@/types/entities";

export function useRuns() {
  return useQuery({
    queryKey: qk.runs(),
    queryFn: async () => (await fetcher<Run[]>("/runs")).data,
  });
}
