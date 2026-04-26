import { db, meta } from "@/lib/mock-db";
import { notFound } from "@/app/api/pm-os-utils";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const data = db.getPMOSAssignment(id);
  if (!data) return notFound("Assignment not found");
  return Response.json({
    data,
    meta: meta({ evidence_count: data.evidence_summary.length }),
  });
}
