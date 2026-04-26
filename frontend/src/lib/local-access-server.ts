import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { join } from "node:path";
import type {
  LocalAccessCheck,
  LocalAccessConfigureResult,
  LocalAccessMode,
  LocalAccessRuntimeMode,
  LocalAccessStatus,
  LocalAccessTailscale,
  LocalAccessUrl,
} from "@/types/local-access";

type LocalAccessFileConfig = {
  mode?: LocalAccessMode;
  port?: number;
  bindHost?: string;
  urls?: LocalAccessUrl[];
  allowedDevOrigins?: string[];
  updatedAt?: string;
};

type TailscaleStatusJson = {
  Version?: unknown;
  BackendState?: unknown;
  TailscaleIPs?: unknown;
  Self?: {
    DNSName?: unknown;
    HostName?: unknown;
    TailscaleIPs?: unknown;
  };
};

const ACCESS_DIR = ".clawops";
const ACCESS_FILE = "local-access.json";

function accessDir() {
  return join(/*turbopackIgnore: true*/ process.cwd(), ACCESS_DIR);
}

function accessFilePath() {
  return join(/*turbopackIgnore: true*/ process.cwd(), ACCESS_DIR, ACCESS_FILE);
}

function splitList(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function uniq(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)));
}

function uniqUrls(values: LocalAccessUrl[]): LocalAccessUrl[] {
  const seen = new Set<string>();
  const urls: LocalAccessUrl[] = [];
  for (const value of values) {
    if (seen.has(value.url)) continue;
    seen.add(value.url);
    urls.push(value);
  }
  return urls;
}

function normalizeMode(value: unknown): LocalAccessMode | null {
  if (value === "local" || value === "tailnet" || value === "lan") {
    return value;
  }
  return null;
}

function parsePort(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65_535) return null;
  return parsed;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

function firstIpv4(value: unknown): string | null {
  const values = Array.isArray(value) ? value : [];
  const found = values.find(
    (item): item is string =>
      typeof item === "string" && item.includes(".") && !item.includes(":"),
  );
  return found ?? null;
}

function trimDnsName(value: string | null): string | null {
  return value ? value.replace(/\.$/, "") : null;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "stderr" in error &&
    (typeof (error as { stderr?: unknown }).stderr === "string" ||
      Buffer.isBuffer((error as { stderr?: unknown }).stderr))
  ) {
    const stderr = (error as { stderr?: string | Buffer }).stderr;
    const text = Buffer.isBuffer(stderr) ? stderr.toString("utf8") : stderr;
    if (text?.trim()) return text.trim();
  }
  return String(error);
}

function findExecutable(command: string): string | null {
  const lookup = process.platform === "win32" ? "where" : "which";
  try {
    const output = execFileSync(lookup, [command], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 1_000,
    });
    return output.split(/\r?\n/)[0]?.trim() || null;
  } catch {
    return null;
  }
}

export function getTailscaleStatus(): LocalAccessTailscale {
  const binary = findExecutable("tailscale");
  if (!binary) {
    return {
      installed: false,
      running: false,
      backendState: null,
      version: null,
      ip4: null,
      dnsName: null,
      hostName: null,
      error: "tailscale command was not found",
    };
  }

  try {
    const output = execFileSync(binary, ["status", "--json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 2_000,
    });
    const parsed = JSON.parse(output) as TailscaleStatusJson;
    const backendState = stringOrNull(parsed.BackendState);
    const self = parsed.Self;
    const ip4 = firstIpv4(parsed.TailscaleIPs) ?? firstIpv4(self?.TailscaleIPs);

    return {
      installed: true,
      running: backendState === "Running",
      backendState,
      version: stringOrNull(parsed.Version),
      ip4,
      dnsName: trimDnsName(stringOrNull(self?.DNSName)),
      hostName: stringOrNull(self?.HostName),
      error: null,
    };
  } catch (error) {
    return {
      installed: true,
      running: false,
      backendState: null,
      version: null,
      ip4: null,
      dnsName: null,
      hostName: null,
      error: errorMessage(error),
    };
  }
}

function readAccessConfig(): LocalAccessFileConfig {
  const path = accessFilePath();
  if (!existsSync(path)) return {};

  try {
    const parsed = JSON.parse(readFileSync(path, "utf8")) as LocalAccessFileConfig;
    const mode = normalizeMode(parsed.mode) ?? undefined;
    const port = parsePort(parsed.port) ?? undefined;
    const bindHost = stringOrNull(parsed.bindHost) ?? undefined;
    const urls = Array.isArray(parsed.urls)
      ? parsed.urls.filter(
          (url): url is LocalAccessUrl =>
            typeof url?.label === "string" && typeof url?.url === "string",
        )
      : undefined;
    const allowedDevOrigins = Array.isArray(parsed.allowedDevOrigins)
      ? parsed.allowedDevOrigins.filter(
          (origin): origin is string => typeof origin === "string" && origin !== "",
        )
      : undefined;

    return { mode, port, bindHost, urls, allowedDevOrigins };
  } catch {
    return {};
  }
}

function localIpv4s(): string[] {
  const interfaces = networkInterfaces();
  const ips: string[] = [];
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries ?? []) {
      if (entry.internal) continue;
      if (entry.family !== "IPv4") continue;
      ips.push(entry.address);
    }
  }
  return uniq(ips);
}

function urlsForMode(mode: LocalAccessMode, port: number, tailscale: LocalAccessTailscale) {
  if (mode === "local") {
    return [{ label: "Localhost", url: `http://127.0.0.1:${port}`, primary: true }];
  }

  if (mode === "tailnet") {
    const urls: LocalAccessUrl[] = [];
    if (tailscale.ip4) {
      urls.push({ label: "Tailnet IP", url: `http://${tailscale.ip4}:${port}`, primary: true });
    }
    if (tailscale.dnsName) {
      urls.push({ label: "MagicDNS", url: `http://${tailscale.dnsName}:${port}` });
    }
    return urls;
  }

  return localIpv4s().map((ip, index) => ({
    label: index === 0 ? "LAN IP" : `LAN IP ${index + 1}`,
    url: `http://${ip}:${port}`,
    primary: index === 0,
  }));
}

function allowedOriginsForMode(
  mode: LocalAccessMode,
  tailscale: LocalAccessTailscale,
): string[] {
  if (mode === "tailnet") {
    return uniq([
      "localhost",
      "127.0.0.1",
      tailscale.ip4 ?? "",
      tailscale.dnsName ?? "",
    ]);
  }

  if (mode === "lan") {
    return uniq(["localhost", "127.0.0.1", ...localIpv4s()]);
  }

  return ["localhost", "127.0.0.1"];
}

function bindHostForMode(mode: LocalAccessMode, tailscale: LocalAccessTailscale): string {
  if (mode === "tailnet") {
    if (!tailscale.running || !tailscale.ip4) {
      throw new Error("Tailscale is not running or does not have an IPv4 address.");
    }
    return tailscale.ip4;
  }
  if (mode === "lan") return "0.0.0.0";
  return "127.0.0.1";
}

function requestUrl(request?: Request): LocalAccessUrl | null {
  const host = request?.headers.get("host");
  if (!host) return null;
  const proto = request?.headers.get("x-forwarded-proto") ?? "http";
  return { label: "Current browser", url: `${proto}://${host}` };
}

export function isLoopbackRequest(request: Request): boolean {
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

function buildChecks(opts: {
  mode: LocalAccessRuntimeMode;
  configuredMode: LocalAccessMode | null;
  bindHost: string | null;
  urls: LocalAccessUrl[];
  allowedDevOrigins: string[];
  tailscale: LocalAccessTailscale;
}): LocalAccessCheck[] {
  const { mode, configuredMode, bindHost, urls, allowedDevOrigins, tailscale } = opts;
  const checks: LocalAccessCheck[] = [];

  checks.push({
    id: "tailscale",
    title: "Tailscale",
    status: tailscale.running ? "ok" : tailscale.installed ? "warn" : "error",
    detail: tailscale.running
      ? `Running as ${tailscale.dnsName ?? tailscale.hostName ?? tailscale.ip4 ?? "this device"}.`
      : tailscale.error ?? "Tailscale is installed but not running.",
  });

  if (mode === "tailnet") {
    checks.push({
      id: "bind",
      title: "Dev server bind",
      status: bindHost === tailscale.ip4 ? "ok" : "warn",
      detail:
        bindHost === tailscale.ip4
          ? `Bound to ${bindHost}.`
          : `Runtime bind is ${bindHost ?? "unknown"}; expected ${tailscale.ip4 ?? "tailnet IP"}.`,
    });
  } else if (configuredMode === "tailnet") {
    checks.push({
      id: "restart",
      title: "Tailnet start",
      status: "warn",
      detail: "Tailnet config is prepared. Restart with pnpm dev:tailnet to activate it.",
    });
  } else {
    checks.push({
      id: "bind",
      title: "Dev server bind",
      status: mode === "local" ? "ok" : "warn",
      detail:
        mode === "local"
          ? "Runtime is local-only."
          : "Runtime mode is unknown; use pnpm dev:tailnet for remote device access.",
    });
  }

  const expectedOrigins = uniq([tailscale.ip4 ?? "", tailscale.dnsName ?? ""]);
  if (expectedOrigins.length > 0) {
    const hasOrigins = expectedOrigins.every((origin) => allowedDevOrigins.includes(origin));
    checks.push({
      id: "allowed-dev-origins",
      title: "Next dev origins",
      status: mode === "tailnet" && hasOrigins ? "ok" : "warn",
      detail: mode === "tailnet" && hasOrigins
        ? "Tailnet hosts are allowed for Next.js dev resources."
        : "Run pnpm dev:tailnet to activate Tailnet hosts.",
    });
  }

  checks.push({
    id: "remote-url",
    title: "Remote URL",
    status: urls.length > 0 ? "ok" : "warn",
    detail: urls.length > 0 ? urls[0]!.url : "No remote URL is available yet.",
  });

  return checks;
}

export function getLocalAccessStatus(request?: Request): LocalAccessStatus {
  const fileConfig = readAccessConfig();
  const tailscale = getTailscaleStatus();
  const runtimeMode =
    normalizeMode(process.env.CLAWOPS_ACCESS_MODE) ??
    (process.env.NODE_ENV === "development" ? "unknown" : "local");
  const configuredMode = normalizeMode(fileConfig.mode);
  const port =
    parsePort(process.env.CLAWOPS_DEV_PORT) ??
    parsePort(process.env.PORT) ??
    fileConfig.port ??
    3000;
  const bindHost = stringOrNull(process.env.CLAWOPS_BIND_HOST);
  const runtimeUrls = splitList(process.env.CLAWOPS_REMOTE_URLS).map((url, index) => ({
    label: index === 0 ? "Runtime URL" : `Runtime URL ${index + 1}`,
    url,
    primary: index === 0,
  }));
  const computedRuntimeUrls =
    runtimeUrls.length > 0 && runtimeMode !== "unknown"
      ? runtimeUrls
      : runtimeMode === "local" || runtimeMode === "tailnet" || runtimeMode === "lan"
        ? urlsForMode(runtimeMode, port, tailscale)
        : [];
  const current = requestUrl(request);
  const urls = uniqUrls([...computedRuntimeUrls, ...(current ? [current] : [])]);
  const configuredUrls = fileConfig.urls ?? [];
  const allowedDevOrigins = uniq([
    ...splitList(process.env.CLAWOPS_ALLOWED_DEV_ORIGINS),
    ...(fileConfig.allowedDevOrigins ?? []),
  ]);

  const status: LocalAccessStatus = {
    generatedAt: new Date().toISOString(),
    isDev: process.env.NODE_ENV === "development",
    canConfigure: Boolean(request && process.env.NODE_ENV === "development" && isLoopbackRequest(request)),
    mode: runtimeMode,
    configuredMode,
    port,
    bindHost,
    allowedDevOrigins,
    urls,
    configuredUrls,
    configPath: accessFilePath(),
    tailscale,
    checks: [],
    commands: {
      local: "pnpm dev:local",
      tailnet: "pnpm dev:tailnet",
      doctor: "pnpm access:doctor",
    },
  };

  status.checks = buildChecks({
    mode: status.mode,
    configuredMode: status.configuredMode,
    bindHost: status.bindHost,
    urls: uniqUrls([...status.configuredUrls, ...status.urls]),
    allowedDevOrigins: status.allowedDevOrigins,
    tailscale: status.tailscale,
  });

  return status;
}

function writeAccessConfig(config: Required<Pick<LocalAccessFileConfig, "mode" | "port" | "bindHost" | "urls" | "allowedDevOrigins">>) {
  mkdirSync(accessDir(), { recursive: true });
  writeFileSync(
    accessFilePath(),
    `${JSON.stringify({ ...config, updatedAt: new Date().toISOString() }, null, 2)}\n`,
  );
}

export function configureLocalAccess(
  mode: LocalAccessMode,
  request: Request,
  port = 3000,
): LocalAccessConfigureResult {
  const tailscale = getTailscaleStatus();
  const bindHost = bindHostForMode(mode, tailscale);
  const urls = urlsForMode(mode, port, tailscale);
  const allowedDevOrigins = allowedOriginsForMode(mode, tailscale);

  writeAccessConfig({
    mode,
    port,
    bindHost,
    urls,
    allowedDevOrigins,
  });

  return {
    status: getLocalAccessStatus(request),
    written: {
      config: true,
      env: false,
    },
    restartRequired: true,
  };
}
