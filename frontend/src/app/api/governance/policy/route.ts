import { db, meta } from "@/lib/mock-db";

export async function GET() {
  const data = db.governancePolicy();
  return Response.json({ data, meta: meta() });
}
