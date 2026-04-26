import { db, meta } from "@/lib/mock-db";
import { buildEvidenceAccess, GOVERNANCE_POLICY_VERSION } from "@/lib/governance";
import { actorFromRequest, newRequestId } from "@/lib/governance-server";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const actor = actorFromRequest(req);
  const requestId = newRequestId();
  const rawRequested = new URL(req.url).searchParams.get("raw") === "true";
  const record = db.getEvidence(id);

  if (!record) {
    const audit = db.recordAudit({
      actor_id: actor.actor_id,
      actor_mode: actor.mode,
      action: rawRequested ? "evidence.raw" : "evidence.redacted",
      target_type: "evidence",
      target_id: id,
      outcome: "denied",
      policy_version: GOVERNANCE_POLICY_VERSION,
      reason: "Evidence record not found.",
      redaction_applied: true,
      request_id: requestId,
    });
    return Response.json(
      {
        error: { message: "Evidence not found", code: "NOT_FOUND" },
        meta: meta({ evidence_count: 0, audit_id: audit.audit_id, actor }),
      },
      { status: 404 },
    );
  }

  const { data, gate } = buildEvidenceAccess(record, actor, rawRequested);
  const audit = db.recordAudit({
    actor_id: actor.actor_id,
    actor_mode: actor.mode,
    action: rawRequested ? "evidence.raw" : "evidence.redacted",
    target_type: "evidence",
    target_id: id,
    outcome: gate.outcome,
    policy_version: gate.policy_version,
    reason: gate.reason,
    redaction_applied: !gate.raw_granted,
    request_id: requestId,
  });

  if (rawRequested && !gate.raw_granted) {
    return Response.json(
      {
        error: { message: gate.reason, code: "RAW_EVIDENCE_DENIED" },
        data,
        meta: meta({
          evidence_count: 1,
          audit_id: audit.audit_id,
          actor,
          raw_evidence_granted: false,
        }),
      },
      { status: 403 },
    );
  }

  return Response.json({
    data,
    meta: meta({
      evidence_count: 1,
      audit_id: audit.audit_id,
      actor,
      raw_evidence_granted: gate.raw_granted,
    }),
  });
}
