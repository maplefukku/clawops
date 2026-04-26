import { NextRequest } from "next/server";
import { db, meta } from "@/lib/mock-db";

export async function GET(req: NextRequest) {
  const goalId = req.nextUrl.searchParams.get("goal_id") ?? undefined;
  const data = db.getPMOSAutonomyLedger(goalId);
  return Response.json({ data, meta: meta({ evidence_count: data.length }) });
}
