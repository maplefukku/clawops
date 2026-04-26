import { z } from "zod";
import { meta } from "@/lib/mock-db";
import { runPMAgent } from "@/lib/pm-agent/runtime";
import { parseRequest } from "@/app/api/pm-os-utils";

export const dynamic = "force-dynamic";

const PMAgentRunRequestZ = z.object({
  goal_id: z.string().min(1),
  intent: z.string().min(1),
  action_type: z.string().min(1).nullable().optional(),
});

export async function POST(req: Request) {
  const parsed = await parseRequest(req, PMAgentRunRequestZ);
  if (!parsed.ok) return parsed.response;

  const data = runPMAgent({
    goal_id: parsed.data.goal_id,
    intent: parsed.data.intent,
    action_type: parsed.data.action_type ?? null,
  });

  return Response.json(
    {
      data,
      meta: meta({
        evidence_count: data.context?.linked_records.evidence_refs.length ?? 0,
        warnings: data.error ? [data.error.message] : undefined,
      }),
    },
    { status: data.error?.code === "GOAL_NOT_FOUND" ? 404 : 200 },
  );
}
