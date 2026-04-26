import { notFound } from "@/app/api/pm-os-utils";
import { db, meta } from "@/lib/mock-db";
import { dispatchAssignmentToOpenClaw } from "@/lib/openclaw-dispatch";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const assignment = db.getPMOSAssignment(id);
  if (!assignment) return notFound("Assignment not found");

  const result = await dispatchAssignmentToOpenClaw(assignment, request);

  return Response.json(
    {
      data: result.response,
      meta: meta({
        warnings: result.warnings,
      }),
    },
    { status: result.http_status },
  );
}
