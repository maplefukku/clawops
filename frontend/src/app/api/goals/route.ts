import { z } from "zod";
import { db, meta } from "@/lib/mock-db";
import { idempotencyKey, parseRequest } from "@/app/api/pm-os-utils";

const CreateGoalRequestZ = z.object({
  goal_id: z.string().min(1).optional(),
  title: z.string().min(1),
  description: z.string().min(1).optional(),
  desired_outcome: z.string().min(1).nullable().optional(),
  priority: z.enum(["p0", "p1", "p2", "p3"]).optional(),
  target_start_at: z.string().nullable().optional(),
  target_end_at: z.string().nullable().optional(),
  success_criteria: z.array(z.string().min(1)).optional(),
  created_by_actor_id: z.string().min(1).optional(),
  idempotency_key: z.string().min(1).optional(),
});

export async function GET() {
  const data = db.listPMOSGoals();
  return Response.json({ data, meta: meta() });
}

export async function POST(req: Request) {
  const parsed = await parseRequest(req, CreateGoalRequestZ);
  if (!parsed.ok) return parsed.response;

  const data = db.createPMOSGoal({
    goal_id: parsed.data.goal_id,
    title: parsed.data.title,
    description: parsed.data.description,
    desired_outcome: parsed.data.desired_outcome,
    priority: parsed.data.priority,
    target_start_at: parsed.data.target_start_at,
    target_end_at: parsed.data.target_end_at,
    success_criteria: parsed.data.success_criteria,
    created_by_actor_id: parsed.data.created_by_actor_id,
    idempotencyKey: idempotencyKey(req, parsed.data),
  });

  return Response.json({ data, meta: meta() }, { status: 201 });
}
