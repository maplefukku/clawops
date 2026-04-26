"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetcher, postJson } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type {
  LocalAccessConfigureResult,
  LocalAccessMode,
  LocalAccessStatus,
} from "@/types/local-access";

export function useLocalAccess() {
  return useQuery({
    queryKey: qk.localAccess(),
    queryFn: async () =>
      (await fetcher<LocalAccessStatus>("/local-access/status")).data,
    refetchInterval: 30_000,
  });
}

export function useConfigureLocalAccess() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (mode: LocalAccessMode = "tailnet") =>
      (
        await postJson<{ mode: LocalAccessMode }, LocalAccessConfigureResult>(
          "/local-access/configure",
          { mode },
        )
      ).data,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.localAccess() });
    },
  });
}
