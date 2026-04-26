import { buildPMContextPack, buildPMOSContextPack } from "@/lib/pm-context-pack";
import { db, meta } from "@/lib/mock-db";
import { notFound } from "@/app/api/pm-os-utils";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const pmosSnapshot = db.getPMOSGoal(id);

  if (pmosSnapshot) {
    const data = buildPMOSContextPack(pmosSnapshot, db.getPMOSGoalAutonomy(id));

    return Response.json({
      data,
      meta: {
        ...meta({
          evidence_count: data.relevant_evidence_refs.length,
          warnings: [
            "Context pack excludes raw logs and returns evidence references only.",
          ],
        }),
        source: "pmos",
      },
    });
  }

  const state = db.founderHQ();
  const data = buildPMContextPack(state, id);

  if (!data) return notFound("Goal context pack not found");

  return Response.json({
    data,
    meta: {
      ...meta({
        evidence_count: data.relevant_evidence_refs.length,
        warnings: [
          "Context pack source is founderHQ fallback because no PMOS goal snapshot was found.",
          "Context pack excludes raw logs and returns evidence references only.",
        ],
      }),
      source: "founder_hq_fallback",
    },
  });
}
