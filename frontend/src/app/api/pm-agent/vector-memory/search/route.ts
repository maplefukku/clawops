import { NextRequest } from "next/server";
import { z } from "zod";
import { meta } from "@/lib/mock-db";
import { searchPMAgentVectorMemory } from "@/lib/pm-agent/vector-memory";
import { parseRequest } from "@/app/api/pm-os-utils";

export const dynamic = "force-dynamic";

const VectorMemorySearchRequestZ = z.object({
  query: z.string().min(1),
  goal_id: z.string().min(1).optional(),
  run_id: z.string().min(1).optional(),
  limit: z.number().int().positive().max(50).optional(),
});

export async function POST(req: Request) {
  const parsed = await parseRequest(req, VectorMemorySearchRequestZ);
  if (!parsed.ok) return parsed.response;

  const data = searchPMAgentVectorMemory({
    query: parsed.data.query,
    goalId: parsed.data.goal_id,
    runId: parsed.data.run_id,
    limit: parsed.data.limit,
  });

  return Response.json({ data, meta: meta() });
}

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("query") ?? "";
  if (!query.trim()) {
    return Response.json(
      { error: { message: "query is required", code: "VALIDATION_ERROR" } },
      { status: 400 },
    );
  }

  const limitParam = req.nextUrl.searchParams.get("limit");
  const data = searchPMAgentVectorMemory({
    query,
    goalId: req.nextUrl.searchParams.get("goal_id") ?? undefined,
    runId: req.nextUrl.searchParams.get("run_id") ?? undefined,
    limit: limitParam ? Number(limitParam) : undefined,
  });

  return Response.json({ data, meta: meta() });
}
