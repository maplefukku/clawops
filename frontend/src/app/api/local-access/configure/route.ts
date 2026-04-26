import type { LocalAccessMode } from "@/types/local-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function meta() {
  return {
    generated_at: new Date().toISOString(),
    mode: "local",
  };
}

function isMode(value: unknown): value is LocalAccessMode {
  return value === "local" || value === "tailnet" || value === "lan";
}

function isLoopbackRequest(request: Request): boolean {
  const host = request.headers.get("host") ?? "";
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();

  const hostIsLoopback =
    host.startsWith("localhost:") ||
    host === "localhost" ||
    host.startsWith("127.") ||
    host.startsWith("[::1]");

  const forwardedIsLoopback =
    !forwardedFor ||
    forwardedFor === "::1" ||
    forwardedFor === "::ffff:127.0.0.1" ||
    forwardedFor.startsWith("127.");

  return hostIsLoopback && forwardedIsLoopback;
}

function errorResponse(status: number, message: string) {
  return Response.json(
    {
      error: { message },
      meta: meta(),
    },
    { status },
  );
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return errorResponse(404, "Local access configuration is only available in development.");
  }

  if (!isLoopbackRequest(request)) {
    return errorResponse(403, "Local access can only be configured from localhost.");
  }

  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const mode = isMode((body as { mode?: unknown })?.mode)
    ? (body as { mode: LocalAccessMode }).mode
    : "tailnet";
  const portValue = (body as { port?: unknown })?.port;
  const port =
    typeof portValue === "number" && Number.isInteger(portValue) && portValue > 0
      ? portValue
      : 3000;

  try {
    const { configureLocalAccess } = await import("@/lib/local-access-server");
    const result = configureLocalAccess(mode, request, port);
    return Response.json({ data: result, meta: meta() });
  } catch (error) {
    const { getLocalAccessStatus } = await import("@/lib/local-access-server");
    return Response.json(
      {
        data: getLocalAccessStatus(request),
        error: {
          message: error instanceof Error ? error.message : String(error),
        },
        meta: meta(),
      },
      { status: 400 },
    );
  }
}
