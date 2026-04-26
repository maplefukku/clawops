export type LocalAccessMode = "local" | "tailnet" | "lan";
export type LocalAccessRuntimeMode = LocalAccessMode | "unknown";

export type LocalAccessCheckStatus = "ok" | "warn" | "error";

export interface LocalAccessUrl {
  label: string;
  url: string;
  primary?: boolean;
}

export interface LocalAccessCheck {
  id: string;
  title: string;
  status: LocalAccessCheckStatus;
  detail: string;
}

export interface LocalAccessTailscale {
  installed: boolean;
  running: boolean;
  backendState: string | null;
  version: string | null;
  ip4: string | null;
  dnsName: string | null;
  hostName: string | null;
  error: string | null;
}

export interface LocalAccessCommandSet {
  local: string;
  tailnet: string;
  doctor: string;
}

export interface LocalAccessStatus {
  generatedAt: string;
  isDev: boolean;
  canConfigure: boolean;
  mode: LocalAccessRuntimeMode;
  configuredMode: LocalAccessMode | null;
  port: number;
  bindHost: string | null;
  allowedDevOrigins: string[];
  urls: LocalAccessUrl[];
  configuredUrls: LocalAccessUrl[];
  configPath: string;
  tailscale: LocalAccessTailscale;
  checks: LocalAccessCheck[];
  commands: LocalAccessCommandSet;
}

export interface LocalAccessConfigureResult {
  status: LocalAccessStatus;
  written: {
    config: boolean;
    env: boolean;
  };
  restartRequired: boolean;
}
