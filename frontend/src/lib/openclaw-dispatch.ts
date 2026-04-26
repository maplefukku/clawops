import type { PMOSAssignmentDetail } from "@/lib/mock-pm-os-state";

const DISPATCH_TIMEOUT_MS = 3_000;
const OPENCLAW_TASKS_PATH = "/tasks";

type GatewayUrlSource = "OPENCLAW_GATEWAY_URL" | "OPENCLAW_GATEWAY_HTTP_URL";

export type OpenClawCallbackUrls = {
  assignment_detail: string;
  dispatch_receipt: string;
  status_update: string;
  completion: string;
};

export type OpenClawDispatchPayload = {
  schema_version: "2026-04-26";
  kind: "clawops.pm_assignment.dispatch";
  task_contract_id: string;
  assignment_id: string;
  goal_context: {
    goal_id: string;
    goal_title: string | null;
    goal_status: string | null;
    mission_id: string;
    mission_title: string | null;
    mission_status: string | null;
    mission_priority: string | null;
    assignee_participant_id: string;
    assignee_type: string;
    assignee_display_name: string | null;
    review_state: PMOSAssignmentDetail["review_state"];
    pm_next_action: string;
  };
  contract: NonNullable<PMOSAssignmentDetail["task_contract"]>;
  assignment: PMOSAssignmentDetail["assignment"];
  callback_urls: OpenClawCallbackUrls;
};

export type OpenClawDispatchGateway = {
  configured: boolean;
  url: string | null;
  url_source: GatewayUrlSource | null;
  endpoint: string | null;
};

export type OpenClawDispatchAudit = {
  action: "openclaw.dispatch.assignment";
  audit_id: string;
  outcome: "blocked" | "dispatched" | "failed";
  reason: string | null;
  external_side_effect: true;
  dispatch_attempted: boolean;
  warnings: string[];
};

export type OpenClawDispatchResponse = {
  status: "blocked" | "dispatched" | "failed";
  message: string;
  assignment_id: string;
  task_contract_id: string | null;
  external_side_effect: true;
  dispatch_attempted: boolean;
  gateway: OpenClawDispatchGateway;
  payload: OpenClawDispatchPayload | null;
  audit: OpenClawDispatchAudit;
  gateway_response?: {
    status: number;
    ok: boolean;
    body: unknown;
  };
};

export type OpenClawDispatchResult = {
  http_status: number;
  warnings: string[];
  response: OpenClawDispatchResponse;
};

type DispatchReadiness =
  | {
      ok: true;
      gateway: OpenClawDispatchGateway & { url: string; endpoint: string };
      dispatch_endpoint: string;
      warnings: string[];
    }
  | {
      ok: false;
      reason: string;
      http_status: number;
      gateway: OpenClawDispatchGateway;
      warnings: string[];
    };

export function buildOpenClawDispatchPayload(
  detail: PMOSAssignmentDetail,
  request: Request,
): OpenClawDispatchPayload | null {
  const contract = detail.task_contract;
  if (!contract) return null;

  const assignmentId = detail.assignment.assignment_id;
  const callbackUrls = buildCallbackUrls(request, assignmentId);

  return {
    schema_version: "2026-04-26",
    kind: "clawops.pm_assignment.dispatch",
    task_contract_id: detail.assignment.task_contract_id,
    assignment_id: assignmentId,
    goal_context: {
      goal_id: detail.assignment.goal_id,
      goal_title: detail.goal?.title ?? null,
      goal_status: detail.goal?.status ?? null,
      mission_id: detail.assignment.mission_id,
      mission_title: detail.mission?.title ?? null,
      mission_status: detail.mission?.status ?? null,
      mission_priority: detail.mission?.priority ?? null,
      assignee_participant_id: detail.assignment.assignee_participant_id,
      assignee_type: detail.assignment.assignee_type,
      assignee_display_name: detail.assignee?.display_name ?? null,
      review_state: detail.review_state,
      pm_next_action: detail.pm_next_action,
    },
    contract,
    assignment: detail.assignment,
    callback_urls: callbackUrls,
  };
}

export async function dispatchAssignmentToOpenClaw(
  detail: PMOSAssignmentDetail,
  request: Request,
): Promise<OpenClawDispatchResult> {
  const payload = buildOpenClawDispatchPayload(detail, request);
  const readiness = getDispatchReadiness();

  if (!payload) {
    return blockedResult({
      detail,
      payload,
      readiness: {
        ok: false,
        reason: "assignment task contract missing",
        http_status: 409,
        gateway: readiness.gateway,
        warnings: [
          ...readiness.warnings,
          "割り当てにタスク契約がないため、ディスパッチをブロックしました。",
        ],
      },
    });
  }

  if (!readiness.ok) {
    return blockedResult({ detail, payload, readiness });
  }

  const headers = new Headers({
    "Content-Type": "application/json",
    "X-ClawOps-Dispatch-Source": "pm-assignment",
    "X-ClawOps-Assignment-Id": payload.assignment_id,
    "X-ClawOps-Task-Contract-Id": payload.task_contract_id,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DISPATCH_TIMEOUT_MS);

  try {
    const response = await fetch(readiness.dispatch_endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: "no-store",
    });
    const body = await readResponseBody(response);
    const ok = response.ok;
    const warnings = ok
      ? readiness.warnings
      : [
          ...readiness.warnings,
          `OpenClaw GatewayがHTTP ${response.status}を返しました。ディスパッチの副作用が一部だけ発生している可能性があります。`,
        ];

    return {
      http_status: ok ? 202 : 502,
      warnings,
      response: {
        status: ok ? "dispatched" : "failed",
        message: ok
          ? "OpenClawディスパッチはGatewayに受理されました。"
          : "Gatewayへの接続後にOpenClawディスパッチが失敗しました。",
        assignment_id: payload.assignment_id,
        task_contract_id: payload.task_contract_id,
        external_side_effect: true,
        dispatch_attempted: true,
        gateway: readiness.gateway,
        payload,
        audit: {
          action: "openclaw.dispatch.assignment",
          audit_id: newAuditId(),
          outcome: ok ? "dispatched" : "failed",
          reason: ok ? null : `gateway_http_${response.status}`,
          external_side_effect: true,
          dispatch_attempted: true,
          warnings,
        },
        gateway_response: {
          status: response.status,
          ok,
          body,
        },
      },
    };
  } catch (error) {
    const warnings = [
      ...readiness.warnings,
      `OpenClaw Gatewayリクエストが失敗しました: ${error instanceof Error ? error.message : String(error)}`,
    ];

    return {
      http_status: 502,
      warnings,
      response: {
        status: "failed",
        message: "Gatewayがリクエストを受理する前にOpenClawディスパッチが失敗しました。",
        assignment_id: payload.assignment_id,
        task_contract_id: payload.task_contract_id,
        external_side_effect: true,
        dispatch_attempted: true,
        gateway: readiness.gateway,
        payload,
        audit: {
          action: "openclaw.dispatch.assignment",
          audit_id: newAuditId(),
          outcome: "failed",
          reason: "gateway_request_failed",
          external_side_effect: true,
          dispatch_attempted: true,
          warnings,
        },
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}

function blockedResult({
  detail,
  payload,
  readiness,
}: {
  detail: PMOSAssignmentDetail;
  payload: OpenClawDispatchPayload | null;
  readiness: Extract<DispatchReadiness, { ok: false }>;
}): OpenClawDispatchResult {
  const warnings = [
    ...readiness.warnings,
    "外部OpenClawディスパッチは試行されませんでした。",
  ];

  return {
    http_status: readiness.http_status,
    warnings,
    response: {
      status: "blocked",
      message:
        readiness.reason === "dispatch disabled"
          ? "ディスパッチは無効です。"
          : `ディスパッチはブロックされました: ${dispatchBlockReasonLabel(readiness.reason)}`,
      assignment_id: detail.assignment.assignment_id,
      task_contract_id: detail.assignment.task_contract_id ?? null,
      external_side_effect: true,
      dispatch_attempted: false,
      gateway: readiness.gateway,
      payload,
      audit: {
        action: "openclaw.dispatch.assignment",
        audit_id: newAuditId(),
        outcome: "blocked",
        reason: readiness.reason,
        external_side_effect: true,
        dispatch_attempted: false,
        warnings,
      },
    },
  };
}

function dispatchBlockReasonLabel(reason: string): string {
  switch (reason) {
    case "assignment task contract missing":
      return "割り当てにタスク契約がありません。";
    case "dispatch disabled on Vercel":
      return "Vercelではディスパッチが無効です。";
    case "dispatch disabled":
      return "ディスパッチが無効です。";
    case "OpenClaw Gateway URL missing":
      return "OpenClaw Gateway URLが未設定です。";
    default:
      return reason;
  }
}

function getDispatchReadiness(): DispatchReadiness {
  const gatewayConfig = getGatewayConfig();
  const gateway = gatewayConfig.gateway;
  const warnings = [
    "OpenClawディスパッチは外部副作用です。レスポンスは監査向けで、ディスパッチ試行の有無を含みます。",
    "コールバックURLはブリッジ用の雛形です。本番利用前にGateway側のコールバック処理が必要です。",
  ];

  if (isVercelRuntime()) {
    return {
      ok: false,
      reason: "dispatch disabled on Vercel",
      http_status: 409,
      gateway,
      warnings: [
        ...warnings,
        "Vercelランタイムを検出したため、CLAWOPS_ENABLE_OPENCLAW_DISPATCHは無視されます。",
      ],
    };
  }

  if (process.env.CLAWOPS_ENABLE_OPENCLAW_DISPATCH !== "true") {
    return {
      ok: false,
      reason: "dispatch disabled",
      http_status: 409,
      gateway,
      warnings,
    };
  }

  if (!gateway.url || !gateway.endpoint || !gatewayConfig.dispatch_endpoint) {
    return {
      ok: false,
      reason: "OpenClaw Gateway URL missing",
      http_status: 409,
      gateway,
      warnings: [
        ...warnings,
        "ディスパッチを有効にするには、OPENCLAW_GATEWAY_URLまたはOPENCLAW_GATEWAY_HTTP_URLを設定してください。",
      ],
    };
  }

  return {
    ok: true,
    gateway: {
      ...gateway,
      url: gateway.url,
      endpoint: gateway.endpoint,
    },
    dispatch_endpoint: gatewayConfig.dispatch_endpoint,
    warnings,
  };
}

function getGatewayConfig(): {
  gateway: OpenClawDispatchGateway;
  dispatch_endpoint: string | null;
} {
  const configured = readGatewayEnv();
  if (!configured) {
    return {
      gateway: {
        configured: false,
        url: null,
        url_source: null,
        endpoint: null,
      },
      dispatch_endpoint: null,
    };
  }

  const url = normalizeHttpUrl(configured.value);
  if (!url) {
    return {
      gateway: {
        configured: true,
        url: null,
        url_source: configured.source,
        endpoint: null,
      },
      dispatch_endpoint: null,
    };
  }

  const dispatchEndpoint = `${url}${OPENCLAW_TASKS_PATH}`;

  return {
    gateway: {
      configured: true,
      url: redactUrl(url),
      url_source: configured.source,
      endpoint: redactUrl(dispatchEndpoint),
    },
    dispatch_endpoint: dispatchEndpoint,
  };
}

function readGatewayEnv(): { value: string; source: GatewayUrlSource } | null {
  const gatewayUrl = process.env.OPENCLAW_GATEWAY_URL?.trim();
  if (gatewayUrl) return { value: gatewayUrl, source: "OPENCLAW_GATEWAY_URL" };

  const gatewayHttpUrl = process.env.OPENCLAW_GATEWAY_HTTP_URL?.trim();
  if (gatewayHttpUrl) {
    return { value: gatewayHttpUrl, source: "OPENCLAW_GATEWAY_HTTP_URL" };
  }

  return null;
}

function normalizeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol === "ws:") url.protocol = "http:";
    if (url.protocol === "wss:") url.protocol = "https:";
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.search = "";
    url.hash = "";
    return url.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function redactUrl(value: string): string {
  try {
    const url = new URL(value);
    url.username = "";
    url.password = "";
    return url.toString().replace(/\/+$/, "");
  } catch {
    return value;
  }
}

function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.NEXT_RUNTIME === "edge");
}

function buildCallbackUrls(
  request: Request,
  assignmentId: string,
): OpenClawCallbackUrls {
  const origin = requestOrigin(request);
  const encodedAssignmentId = encodeURIComponent(assignmentId);
  const dispatchBase = `${origin}/api/assignments/${encodedAssignmentId}/dispatch`;

  return {
    assignment_detail: `${origin}/api/assignments/${encodedAssignmentId}`,
    dispatch_receipt: dispatchBase,
    status_update: `${dispatchBase}/status`,
    completion: `${dispatchBase}/complete`,
  };
}

function requestOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();

  if (forwardedProto && forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  return url.origin;
}

async function readResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text.length > 2_000 ? `${text.slice(0, 2_000)}...` : text;
  }
}

function newAuditId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `audit-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
