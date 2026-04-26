"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type { Event } from "@/types/entities";

export function useRunEvents(id: string | null | undefined) {
  return useQuery({
    queryKey: qk.runEvents(id ?? ""),
    queryFn: async () => (await fetcher<Event[]>(`/runs/${id}/events`)).data,
    enabled: !!id,
  });
}
