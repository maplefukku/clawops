import { db, meta } from "@/lib/mock-db";

export async function GET() {
  return Response.json({ data: db.founderHQ(), meta: meta() });
}
