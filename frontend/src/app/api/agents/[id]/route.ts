import { db, meta } from "@/lib/data-source";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const data = db.getAgent(id);
  if (!data) {
    return Response.json({ error: { message: "Agent not found", code: "NOT_FOUND" } }, { status: 404 });
  }
  return Response.json({ data, meta: meta() });
}
