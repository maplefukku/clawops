import { db, meta } from "@/lib/mock-db";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const data = db.getApproval(id);
  if (!data) {
    return Response.json({ error: { message: "Approval not found", code: "NOT_FOUND" } }, { status: 404 });
  }
  return Response.json({ data, meta: meta() });
}
