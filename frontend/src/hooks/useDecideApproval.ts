"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postJson } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import { useUIStore } from "@/store/ui";
import type { Approval, DecideRequest } from "@/types/entities";
import type { ApiEnvelope } from "@/lib/api";

type DecideVars = { id: string } & Pick<DecideRequest, "decision" | "reason">;

export function useDecideApproval() {
  const queryClient = useQueryClient();
  const mode = useUIStore((s) => s.mode);

  return useMutation({
    mutationFn: ({ id, decision, reason }: DecideVars) =>
      postJson<Pick<DecideRequest, "decision" | "reason">, Approval>(
        `/approvals/${id}/decide`,
        { decision, reason },
        {
          headers: {
            "x-clawops-actor-mode": mode,
            "x-clawops-actor-id": mode,
          },
        },
      ),
    onSuccess: (_data: ApiEnvelope<Approval>, variables: DecideVars) => {
      queryClient.invalidateQueries({ queryKey: qk.approvals() });
      queryClient.invalidateQueries({ queryKey: qk.approval(variables.id) });
      queryClient.invalidateQueries({ queryKey: qk.health() });
      queryClient.invalidateQueries({ queryKey: qk.auditLog() });
      queryClient.invalidateQueries({ queryKey: qk.governancePolicy() });
    },
  });
}
