import { db, meta } from "@/lib/data-source";

export async function GET() {
  const data = db.listAgents();
  return Response.json({ data, meta: meta() });
}
