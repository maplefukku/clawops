import {
  defaultActorId,
  normalizeActorMode,
  requireHumanApprovalForAction,
  type ActorContext,
  type HumanApprovalForActionResult,
} from "./governance";

type AllowedHumanApprovalForActionResult = Extract<
  HumanApprovalForActionResult,
  { allowed: true }
>;
type BlockedHumanApprovalForActionResult = Extract<
  HumanApprovalForActionResult,
  { allowed: false }
>;

export type HumanApprovalApiGuardResult =
  | {
      ok: true;
      gate: AllowedHumanApprovalForActionResult;
    }
  | {
      ok: false;
      gate: BlockedHumanApprovalForActionResult;
      response: Response;
    };

export type OperatorRequestGuardResult =
  | {
      ok: true;
      source: "localhost" | "demo_token";
    }
  | {
      ok: false;
      reason: string;
      response: Response;
    };

const LOCALHOST_NAMES = new Set(["localhost", "127.0.0.1", "::1"]);

export function actorFromRequest(req: Request): ActorContext {
  const mode = normalizeActorMode(req.headers.get("x-clawops-actor-mode"));
  const actor_id =
    req.headers.get("x-clawops-actor-id")?.trim() || defaultActorId(mode);

  return { actor_id, mode };
}

function hostnameFromHeader(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed === "::1") return "::1";

  if (trimmed.startsWith("[")) {
    const end = trimmed.indexOf("]");
    if (end > 0) return trimmed.slice(1, end).toLowerCase();
  }

  return trimmed.split(":")[0]?.toLowerCase() || null;
}

function hostnameFromRequestUrl(req: Request): string | null {
  try {
    const hostname = new URL(req.url).hostname.toLowerCase();
    return hostname.startsWith("[") && hostname.endsWith("]")
      ? hostname.slice(1, -1)
      : hostname;
  } catch {
    return null;
  }
}

function isLocalhostName(hostname: string | null): boolean {
  return hostname !== null && LOCALHOST_NAMES.has(hostname);
}

function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL);
}

function isLocalhostDevRequest(req: Request): boolean {
  if (isVercelRuntime()) return false;

  return (
    isLocalhostName(hostnameFromRequestUrl(req)) ||
    isLocalhostName(hostnameFromHeader(req.headers.get("host")))
  );
}

function hasDemoOperatorToken(req: Request): boolean {
  const expected = process.env.CLAWOPS_DEMO_OPERATOR_TOKEN?.trim();
  if (!expected) return false;

  const actual = req.headers.get("x-clawops-demo-token")?.trim();
  return actual === expected;
}

export function requireOperatorRequest(req: Request): OperatorRequestGuardResult {
  if (hasDemoOperatorToken(req)) {
    return { ok: true, source: "demo_token" };
  }

  if (isLocalhostDevRequest(req)) {
    return { ok: true, source: "localhost" };
  }

  const reason =
    "Operator mutation requires a localhost dev request or a valid demo operator token.";

  return {
    ok: false,
    reason,
    response: Response.json(
      {
        error: {
          message: reason,
          code: "OPERATOR_AUTH_REQUIRED",
        },
      },
      { status: 403 },
    ),
  };
}

export function newRequestId(): string {
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function requireHumanApprovalForApiAction(
  action: string,
  opts: {
    data?: unknown;
    status?: number;
    actor?: ActorContext;
    request_id?: string;
    meta?: Record<string, unknown>;
  } = {},
): HumanApprovalApiGuardResult {
  const gate = requireHumanApprovalForAction(action);

  if (gate.allowed) {
    return { ok: true, gate };
  }

  return {
    ok: false,
    gate,
    response: Response.json(
      {
        error: {
          message: gate.reasons.join(" "),
          code: gate.error_code,
          action: gate.canonical_action,
        },
        ...(opts.data === undefined ? {} : { data: opts.data }),
        meta: {
          policy_version: gate.policy_version,
          actor_mode: opts.actor?.mode,
          request_id: opts.request_id,
          approval_required: true,
          required_actor_mode: gate.required_actor_mode,
          action: gate.canonical_action,
          ...opts.meta,
        },
      },
      { status: opts.status ?? 403 },
    ),
  };
}
