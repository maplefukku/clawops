"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postJson } from "@/lib/api";
import { qk } from "@/lib/queryKeys";
import type {
  PMAgentRunRequest,
  PMAgentRunResult,
} from "@/lib/pm-agent/types";

function normalizeRunRequest(input: PMAgentRunRequest): PMAgentRunRequest {
  const actionType = input.action_type?.trim();
  return {
    goal_id: input.goal_id.trim(),
    intent: input.intent.trim(),
    action_type: actionType ? actionType : null,
  };
}

export function usePMAgentRun() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: PMAgentRunRequest) =>
      (
        await postJson<PMAgentRunRequest, PMAgentRunResult>(
          "/pm-agent/run",
          normalizeRunRequest(input),
        )
      ).data,
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: qk.pmAgent() }),
        queryClient.invalidateQueries({ queryKey: qk.goal(result.goal_id) }),
        queryClient.invalidateQueries({ queryKey: qk.goals() }),
      ]);
    },
  });
}
