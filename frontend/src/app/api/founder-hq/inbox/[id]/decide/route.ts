import { NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { db, meta } from "@/lib/mock-db";
import {
  evaluateFounderInboxDecisionGate,
  GOVERNANCE_POLICY_VERSION,
} from "@/lib/governance";
import {
  actorFromRequest,
  newRequestId,
  requireOperatorRequest,
} from "@/lib/governance-server";

const InboxDecisionActionZ = z.enum([
  "approve_once",
  "deny",
  "ask_pm_to_replan",
  "delegate_to_human",
  "pause_goal",
]);

const InboxDecisionRequestZ = z.object({
  selected_option_id: InboxDecisionActionZ.nullable().optional(),
  reason: z.string().max(500).optional(),
  idempotency_key: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const actor = actorFromRequest(req);
  const requestId = newRequestId();

  let parsed: z.infer<typeof InboxDecisionRequestZ>;
  try {
    parsed = InboxDecisionRequestZ.parse(await req.json());
  } catch (err) {
    if (err instanceof ZodError) {
      return Response.json(
        {
          error: {
            message: err.issues[0]?.message ?? "Invalid request",
            code: "VALIDATION_ERROR",
          },
        },
        { status: 400 },
      );
    }
    return Response.json(
      { error: { message: "Bad request", code: "BAD_REQUEST" } },
      { status: 400 },
    );
  }

  const existing = db.founderHQ().inbox.find((item) => item.id === id) ?? null;

  if (!existing) {
    db.recordAudit({
      actor_id: actor.actor_id,
      actor_mode: actor.mode,
      action: "inbox.decide",
      target_type: "approval",
      target_id: id,
      outcome: "denied",
      policy_version: GOVERNANCE_POLICY_VERSION,
      reason: "Inbox item not found.",
      redaction_applied: true,
      request_id: requestId,
    });
    return Response.json(
      { error: { message: "Inbox item not found", code: "NOT_FOUND" } },
      { status: 404 },
    );
  }

  if (existing.status !== "open") {
    return Response.json({
      data: existing,
      meta: meta({ evidence_count: existing.evidence_refs.length, actor }),
    });
  }

  const selectedOptionId =
    parsed.selected_option_id ?? existing.pm_recommendation.option_id ?? null;
  const operatorGuard = requireOperatorRequest(req);
  const gate = evaluateFounderInboxDecisionGate(existing, selectedOptionId, {
    operatorAuthenticated: operatorGuard.ok,
  });

  if (!gate.allowed) {
    const audit = db.recordAudit({
      actor_id: actor.actor_id,
      actor_mode: actor.mode,
      action: `inbox.${gate.decision ?? "decide"}`,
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
          code: gate.error_code,
          required_actor_mode: gate.required_actor_mode,
        },
        data: existing,
        meta: {
          ...meta({
            evidence_count: existing.evidence_refs.length,
            audit_id: audit.audit_id,
            actor,
          }),
          request_id: requestId,
          operator_auth_required: gate.operator_auth_required,
          operator_auth_reason: operatorGuard.ok ? null : operatorGuard.reason,
          decision: gate.decision,
          risk_tier: gate.risk_tier,
          confidence: gate.confidence,
          privileged_actions: gate.privileged_actions,
        },
      },
      { status: 403 },
    );
  }

  const data = db.decideInboxItem(id, {
    selectedOptionId: parsed.selected_option_id ?? null,
    reason: parsed.reason,
    actor: actor.actor_id,
    idempotencyKey: parsed.idempotency_key,
  });

  return Response.json({
    data,
    meta: meta({ evidence_count: data?.evidence_refs.length, actor }),
  });
}
