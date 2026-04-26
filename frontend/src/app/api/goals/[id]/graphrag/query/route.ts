import { NextRequest } from "next/server";
import { z } from "zod";
import { meta } from "@/lib/mock-db";
import { queryPMAgentGraphRAG } from "@/lib/pm-agent/graphrag-query";
import { notFound, parseRequest } from "@/app/api/pm-os-utils";

export const dynamic = "force-dynamic";

const NodeTypeZ = z.enum([
  "goal",
  "requirement",
  "mission",
  "task_contract",
  "assignment",
  "agent",
  "evidence",
  "decision",
]);

const GraphRAGQueryRequestZ = z.object({
  query: z.string().min(1),
  subject_id: z.string().min(1).optional(),
  node_types: z.array(NodeTypeZ).optional(),
  limit: z.number().int().positive().max(50).optional(),
});

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const parsed = await parseRequest(req, GraphRAGQueryRequestZ);
  if (!parsed.ok) return parsed.response;

  const data = queryPMAgentGraphRAG({
    goalId: id,
    query: parsed.data.query,
    subjectId: parsed.data.subject_id,
    nodeTypes: parsed.data.node_types,
    limit: parsed.data.limit,
  });

  if (!data) return notFound("Goal not found");
  return Response.json({
    data,
    meta: meta({ evidence_count: data.hits.flatMap((hit) => hit.evidence_refs).length }),
  });
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const query = req.nextUrl.searchParams.get("query") ?? "";
  if (!query.trim()) {
    return Response.json(
      { error: { message: "query is required", code: "VALIDATION_ERROR" } },
      { status: 400 },
    );
  }

  const limitParam = req.nextUrl.searchParams.get("limit");
  const nodeTypes = req.nextUrl.searchParams.getAll("node_type");
  const data = queryPMAgentGraphRAG({
    goalId: id,
    query,
    subjectId: req.nextUrl.searchParams.get("subject_id") ?? undefined,
    nodeTypes: nodeTypes.length > 0 ? (nodeTypes as z.infer<typeof NodeTypeZ>[]) : undefined,
    limit: limitParam ? Number(limitParam) : undefined,
  });

  if (!data) return notFound("Goal not found");
  return Response.json({
    data,
    meta: meta({ evidence_count: data.hits.flatMap((hit) => hit.evidence_refs).length }),
  });
}
