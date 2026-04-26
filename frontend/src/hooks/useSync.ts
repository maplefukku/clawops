"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postJson } from "@/lib/api";
import { qk } from "@/lib/queryKeys";

export function useSync() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      postJson<Record<string, never>, { synced_at: string }>("/sync", {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.health() });
      queryClient.invalidateQueries({ queryKey: qk.founderHQ() });
    },
  });
}
