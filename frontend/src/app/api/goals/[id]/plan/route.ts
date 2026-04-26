import { z } from "zod";
import { db, meta } from "@/lib/mock-db";
import { idempotencyKey, notFound, parseRequest } from "@/app/api/pm-os-utils";

const PlanGoalRequestZ = z.object({
  planning_mode: z.enum(["draft", "approval_ready", "dispatch_preview"]).optional(),
  idempotency_key: z.string().min(1).optional(),
});

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const parsed = await parseRequest(req, PlanGoalRequestZ);
  if (!parsed.ok) return parsed.response;

  const data = db.planPMOSGoal(id, {
    planning_mode: parsed.data.planning_mode,
    idempotencyKey: idempotencyKey(req, parsed.data),
  });

  if (!data) return notFound("Goal not found");
  return Response.json({
    data,
    meta: meta({ warnings: ["Mock plan only; OpenClaw dispatch is not connected."] }),
  });
}
