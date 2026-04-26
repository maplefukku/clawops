import { NextRequest } from "next/server";
import { ZodError } from "zod";
import { db, meta } from "@/lib/mock-db";
import { evaluateApprovalGate, GOVERNANCE_POLICY_VERSION } from "@/lib/governance";
import {
  actorFromRequest,
  newRequestId,
  requireOperatorRequest,
} from "@/lib/governance-server";
import { DecideRequestZ } from "@/types/entities";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const actor = actorFromRequest(req);
  const requestId = newRequestId();
  const operatorRequest = requireOperatorRequest(req);

  if (!operatorRequest.ok) {
    db.recordAudit({
      actor_id: actor.actor_id,
      actor_mode: actor.mode,
      action: "approval.decide",
      target_type: "approval",
      target_id: id,
      outcome: "denied",
      policy_version: GOVERNANCE_POLICY_VERSION,
      reason: operatorRequest.reason,
      redaction_applied: true,
      request_id: requestId,
    });

    return operatorRequest.response;
  }

  let parsed: ReturnType<typeof DecideRequestZ.parse>;
  try {
    parsed = DecideRequestZ.parse(await req.json());
  } catch (err) {
    if (err instanceof ZodError) {
      const firstIssue = err.issues[0];
      return Response.json(
        { error: { message: firstIssue?.message ?? "Invalid request", code: "VALIDATION_ERROR" } },
        { status: 400 },
      );
    }
    return Response.json({ error: { message: "Bad request", code: "BAD_REQUEST" } }, { status: 400 });
  }

  const existing = db.getApproval(id);
  if (!existing) {
    db.recordAudit({
      actor_id: actor.actor_id,
      actor_mode: actor.mode,
      action: "approval.decide",
      target_type: "approval",
      target_id: id,
      outcome: "denied",
      policy_version: GOVERNANCE_POLICY_VERSION,
      reason: "Approval not found.",
      redaction_applied: true,
      request_id: requestId,
    });
    return Response.json({ error: { message: "Approval not found", code: "NOT_FOUND" } }, { status: 404 });
  }

  if (existing.status !== "pending") {
    const audit = db.recordAudit({
      actor_id: actor.actor_id,
      actor_mode: actor.mode,
      action: "approval.decide",
      target_type: "approval",
      target_id: id,
      outcome: "denied",
      policy_version: GOVERNANCE_POLICY_VERSION,
      reason: "Approval already decided.",
      redaction_applied: true,
      request_id: requestId,
    });
    return Response.json(
      { error: { message: "Approval already decided", code: "CONFLICT" }, data: existing, meta: meta({ audit_id: audit.audit_id, actor }) },
      { status: 409 },
    );
  }

  const decision = parsed.decision === "approve" ? "approve" : "deny";
  const operatorActor = { actor_id: actor.actor_id, mode: "operator" as const };
  const gate = evaluateApprovalGate(existing, decision, operatorActor);

  if (!gate.allowed) {
    const audit = db.recordAudit({
      actor_id: actor.actor_id,
      actor_mode: actor.mode,
      action: `approval.${decision}`,
      target_type: "approval",
      target_id: id,
      outcome: gate.outcome,
      policy_version: gate.policy_version,
      reason: gate.reasons.join(" "),
      redaction_applied: true,
      request_id: requestId,
    });

    return Response.json(
      {
        error: {
          message: gate.reasons.join(" "),
          code: "GOVERNANCE_GATE_BLOCKED",
        },
        data: existing,
        meta: meta({ audit_id: audit.audit_id, actor }),
      },
      { status: 403 },
    );
  }

  const data = db.decideApproval(id, {
    decision,
    actor: actor.actor_id,
    reason: parsed.reason,
    idempotencyKey: parsed.idempotency_key,
  });
  const audit = db.recordAudit({
    actor_id: actor.actor_id,
    actor_mode: actor.mode,
    action: `approval.${decision}`,
    target_type: "approval",
    target_id: id,
    outcome: gate.outcome,
    policy_version: gate.policy_version,
    reason: parsed.reason || gate.reasons.join(" "),
    redaction_applied: true,
    request_id: requestId,
  });

  return Response.json({ data, meta: meta({ audit_id: audit.audit_id, actor }) });
}
