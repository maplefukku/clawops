import { z } from "zod";
import { db, meta } from "@/lib/mock-db";
import { idempotencyKey, notFound, parseRequest } from "@/app/api/pm-os-utils";

const RefineRequirementsRequestZ = z.object({
  focus: z.string().min(1).optional(),
  idempotency_key: z.string().min(1).optional(),
});

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const parsed = await parseRequest(req, RefineRequirementsRequestZ);
  if (!parsed.ok) return parsed.response;

  const data = db.refinePMOSRequirements(id, {
    focus: parsed.data.focus,
    idempotencyKey: idempotencyKey(req, parsed.data),
  });

  if (!data) return notFound("Goal not found");
  return Response.json({ data, meta: meta({ evidence_count: 0 }) });
}
