"use client";

import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import { useUIStore } from "@/store/ui";
import type { EvidenceAccess } from "@/types/entities";

export function useEvidence(
  id: string | null,
  opts: { raw?: boolean; enabled?: boolean } = {},
) {
  const mode = useUIStore((s) => s.mode);
  const raw = opts.raw ?? false;

  return useQuery({
    queryKey: qk.evidence(id ?? "", raw, mode),
    enabled: !!id && (opts.enabled ?? true),
    retry: false,
    queryFn: async () => {
      const query = raw ? "?raw=true" : "";
      return (
        await fetcher<EvidenceAccess>(`/evidence/${id}${query}`, {
          headers: {
            "x-clawops-actor-mode": mode,
            "x-clawops-actor-id": mode,
          },
        })
      ).data;
    },
  });
}
