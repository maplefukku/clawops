export type ApiMeta = {
  generated_at: string;
  mode?: "mock" | "local" | "live";
  evidence_count?: number;
  redaction_applied?: boolean;
  policy_version?: string;
  actor_mode?: string;
  audit_id?: string;
  raw_evidence_granted?: boolean;
  warnings?: string[];
  data_freshness?: {
    live_state_seconds?: number;
    file_evidence_seconds?: number;
    otel_status?: "ok" | "degraded" | "unavailable";
    correlation?: "complete" | "partial" | "unavailable";
  };
};

export type ApiEnvelope<T> = {
  data: T;
  meta: ApiMeta;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE && process.env.NEXT_PUBLIC_API_BASE !== ""
    ? process.env.NEXT_PUBLIC_API_BASE
    : "/api";

export class ApiError extends Error {
  status: number;
  url: string;
  body?: unknown;
  constructor(opts: {
    status: number;
    url: string;
    message: string;
    body?: unknown;
  }) {
    super(opts.message);
    this.status = opts.status;
    this.url = opts.url;
    this.body = opts.body;
  }
}

export async function fetcher<T>(
  path: string,
  init?: RequestInit,
): Promise<ApiEnvelope<T>> {
  const url = path.startsWith("http")
    ? path
    : `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;

  const res = await fetch(url, {
    cache: "no-store",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    /* empty */
  }

  if (!res.ok) {
    throw new ApiError({
      status: res.status,
      url,
      message:
        (payload as { error?: { message?: string } })?.error?.message ??
        `${res.status} ${res.statusText}`,
      body: payload,
    });
  }

  return payload as ApiEnvelope<T>;
}

export async function postJson<TIn, TOut>(
  path: string,
  body: TIn,
  init?: RequestInit,
): Promise<ApiEnvelope<TOut>> {
  return fetcher<TOut>(path, {
    ...init,
    method: "POST",
    body: JSON.stringify(body),
    headers: init?.headers,
  });
}
