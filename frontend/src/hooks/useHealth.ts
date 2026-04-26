"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { Health } from "@/types/entities";

export function useHealth() {
  return useQuery({
    queryKey: qk.health(),
    queryFn: async () => (await fetcher<Health>("/health")).data,
    refetchInterval: 30_000,
  });
}

export function useDataSourceMode() {
  return useQuery({
    queryKey: ["health", "meta", "mode"] as const,
    queryFn: async () => (await fetcher<Health>("/health")).meta.mode ?? "mock",
    refetchInterval: 30_000,
  });
}
