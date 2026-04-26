import { z } from "zod";
import { db, meta } from "@/lib/mock-db";
import { notFound, parseRequest } from "@/app/api/pm-os-utils";

const PatchGoalRequestZ = z.object({
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  desired_outcome: z.string().min(1).nullable().optional(),
  status: z
    .enum([
      "draft",
      "needs_clarification",
      "planning",
      "awaiting_plan_approval",
      "active",
      "paused",
      "blocked",
      "at_risk",
      "completed",
      "cancelled",
      "failed",
      "archived",
    ])
    .optional(),
  priority: z.enum(["p0", "p1", "p2", "p3"]).optional(),
  target_start_at: z.string().nullable().optional(),
  target_end_at: z.string().nullable().optional(),
  actual_completed_at: z.string().nullable().optional(),
  success_criteria: z.array(z.string().min(1)).optional(),
});

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const data = db.getPMOSGoal(id);
  if (!data) return notFound("Goal not found");
  return Response.json({ data, meta: meta({ evidence_count: data.deliverables.length }) });
}

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const parsed = await parseRequest(req, PatchGoalRequestZ);
  if (!parsed.ok) return parsed.response;

  const data = db.patchPMOSGoal(id, parsed.data);
  if (!data) return notFound("Goal not found");
  return Response.json({ data, meta: meta({ evidence_count: data.deliverables.length }) });
}
