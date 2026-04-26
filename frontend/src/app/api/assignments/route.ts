import { NextRequest } from "next/server";
import { db, meta } from "@/lib/mock-db";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const data = db.listPMOSAssignments({
    goalId: searchParams.get("goal_id") ?? undefined,
    status: searchParams.get("status") ?? undefined,
    assigneeParticipantId: searchParams.get("assignee_participant_id") ?? undefined,
  });

  return Response.json({ data, meta: meta() });
}
