import { db, meta } from "@/lib/data-source";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const data = db.agentRuns(id);
  return Response.json({ data, meta: meta() });
}
