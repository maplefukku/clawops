import { z } from "zod";
import { db, meta } from "@/lib/mock-db";
import { notFound, parseRequest } from "@/app/api/pm-os-utils";

const AutonomyPatchRequestZ = z.object({
  autonomy_level: z.number().int().min(0).max(4).optional(),
  allowed_initiatives: z.array(z.string().min(1)).optional(),
  approval_required_actions: z.array(z.string().min(1)).optional(),
  budget_limits: z.record(z.string(), z.unknown()).optional(),
  parallelism_limits: z.record(z.string(), z.unknown()).optional(),
  interrupt_rules: z.record(z.string(), z.unknown()).optional(),
  kill_switches: z.array(z.string().min(1)).optional(),
  status: z.enum(["draft", "active", "paused", "superseded", "revoked"]).optional(),
});

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const data = db.getPMOSGoalAutonomy(id);
  if (!data) return notFound("Goal autonomy envelope not found");
  return Response.json({ data, meta: meta() });
}

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const parsed = await parseRequest(req, AutonomyPatchRequestZ);
  if (!parsed.ok) return parsed.response;

  const data = db.patchPMOSGoalAutonomy(id, parsed.data);
  if (!data) return notFound("Goal autonomy envelope not found");
  return Response.json({ data, meta: meta() });
}
