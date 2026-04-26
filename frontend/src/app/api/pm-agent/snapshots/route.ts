import { NextRequest } from "next/server";
import { meta } from "@/lib/mock-db";
import { listPMAgentSnapshots } from "@/lib/pm-agent/snapshot";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const limitParam = searchParams.get("limit");
  const data = listPMAgentSnapshots({
    runId: searchParams.get("run_id") ?? undefined,
    goalId: searchParams.get("goal_id") ?? undefined,
    limit: limitParam ? Number(limitParam) : undefined,
  });
  return Response.json({ data, meta: meta() });
}
