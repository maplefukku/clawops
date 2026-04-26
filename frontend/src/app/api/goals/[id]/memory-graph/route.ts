import { meta } from "@/lib/mock-db";
import {
  buildGoalMemoryGraph,
  findAssignmentOwnerFit,
  findBlockers,
  findRelatedEvidence,
} from "@/lib/pm-memory-graph";
import { notFound } from "@/app/api/pm-os-utils";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const graph = buildGoalMemoryGraph(id);
  if (!graph) return notFound("Goal not found");

  const subjectId = new URL(req.url).searchParams.get("subject_id") ?? id;

  return Response.json({
    data: {
      ...graph,
      queries: {
        blockers: findBlockers(id),
        related_evidence: findRelatedEvidence(subjectId),
        assignment_owner_fit: findAssignmentOwnerFit(id),
      },
    },
    meta: meta({
      evidence_count: graph.nodes.filter((node) => node.type === "evidence").length,
    }),
  });
}
