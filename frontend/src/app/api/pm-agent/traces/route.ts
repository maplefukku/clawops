import { NextRequest } from "next/server";
import { meta } from "@/lib/mock-db";
import { listPMAgentTraces } from "@/lib/pm-agent/tracing";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const limitParam = searchParams.get("limit");
  const data = listPMAgentTraces({
    runId: searchParams.get("run_id") ?? undefined,
    goalId: searchParams.get("goal_id") ?? undefined,
    limit: limitParam ? Number(limitParam) : undefined,
  });
  return Response.json({ data, meta: meta() });
}
