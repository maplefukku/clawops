import { db, meta } from "@/lib/data-source";
import { listPMAgentApprovals } from "@/lib/pm-agent/persistence";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const data =
    db.getApproval(id) ??
    listPMAgentApprovals().find((approval) => approval.approval_id === id) ??
    null;
  if (!data) {
    return Response.json({ error: { message: "Approval not found", code: "NOT_FOUND" } }, { status: 404 });
  }
  return Response.json({ data, meta: meta() });
}
