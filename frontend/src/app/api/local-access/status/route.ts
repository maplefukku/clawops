import type { LocalAccessStatus } from "@/types/local-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function meta() {
  return {
    generated_at: new Date().toISOString(),
    mode: "local",
  };
}

function productionStatus(): LocalAccessStatus {
  return {
    generatedAt: new Date().toISOString(),
    isDev: false,
    canConfigure: false,
    mode: "local",
    configuredMode: null,
    port: 3000,
    bindHost: null,
    allowedDevOrigins: [],
    urls: [],
    configuredUrls: [],
    configPath: "",
    tailscale: {
      installed: false,
      running: false,
      backendState: null,
      version: null,
      ip4: null,
      dnsName: null,
      hostName: null,
      error: "Local access status is only available in development.",
    },
    checks: [
      {
        id: "development-only",
        title: "Development only",
        status: "warn",
        detail: "Local access setup is disabled outside next dev.",
      },
    ],
    commands: {
      local: "pnpm dev:local",
      tailnet: "pnpm dev:tailnet",
      doctor: "pnpm access:doctor",
    },
  };
}

export async function GET(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return Response.json({
      data: productionStatus(),
      meta: meta(),
    });
  }

  const { getLocalAccessStatus } = await import("@/lib/local-access-server");
  return Response.json({
    data: getLocalAccessStatus(request),
    meta: meta(),
  });
}
