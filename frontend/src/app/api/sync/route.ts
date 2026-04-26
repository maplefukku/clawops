import { db, meta } from "@/lib/data-source";

export async function POST() {
  return Response.json({ data: db.sync(), meta: meta() });
}
