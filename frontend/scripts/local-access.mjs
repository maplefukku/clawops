#!/usr/bin/env node

import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { networkInterfaces } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const accessDir = join(projectRoot, ".clawops");
const accessPath = join(accessDir, "local-access.json");
const envPath = join(projectRoot, ".env.local");
const envHeader = "# ClawOps local access";
const managedEnvKeys = ["CLAWOPS_ALLOWED_DEV_ORIGINS"];

function uniq(values) {
  return Array.from(new Set(values.filter(Boolean)));
}

function parseArgs(argv) {
  const command = argv[0] ?? "status";
  const flags = new Map();
  for (let i = 1; i < argv.length; i += 1) {
    const item = argv[i];
    if (!item?.startsWith("--")) continue;
    const [key, inlineValue] = item.slice(2).split("=", 2);
    if (!key) continue;
    if (inlineValue !== undefined) {
      flags.set(key, inlineValue);
    } else if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
      flags.set(key, argv[i + 1]);
      i += 1;
    } else {
      flags.set(key, "true");
    }
  }
  return { command, flags };
}

function parsePort(value) {
  const port = Number(value ?? 3000);
  if (!Number.isInteger(port) || port <= 0 || port > 65_535) {
    throw new Error(`Invalid port: ${value}`);
  }
  return port;
}

function findExecutable(command) {
  const lookup = process.platform === "win32" ? "where" : "which";
  try {
    const output = execFileSync(lookup, [command], {
      cwd: projectRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 1_000,
    });
    return output.split(/\r?\n/)[0]?.trim() || null;
  } catch {
    return null;
  }
}

function firstIpv4(values) {
  if (!Array.isArray(values)) return null;
  return values.find((value) => typeof value === "string" && value.includes(".") && !value.includes(":")) ?? null;
}

function trimDns(value) {
  return typeof value === "string" && value !== "" ? value.replace(/\.$/, "") : null;
}

function getTailscaleStatus() {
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
      cwd: projectRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 2_000,
    });
    const parsed = JSON.parse(output);
    const backendState = typeof parsed.BackendState === "string" ? parsed.BackendState : null;
    const self = parsed.Self ?? {};
    const ip4 = firstIpv4(parsed.TailscaleIPs) ?? firstIpv4(self.TailscaleIPs);
    return {
      installed: true,
      running: backendState === "Running",
      backendState,
      version: typeof parsed.Version === "string" ? parsed.Version : null,
      ip4,
      dnsName: trimDns(self.DNSName),
      hostName: typeof self.HostName === "string" ? self.HostName : null,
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
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function localIpv4s() {
  const ips = [];
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.internal || entry.family !== "IPv4") continue;
      ips.push(entry.address);
    }
  }
  return uniq(ips);
}

function targetForMode(mode, port, tailscale) {
  if (mode === "local") {
    return {
      mode,
      port,
      bindHost: "127.0.0.1",
      urls: [{ label: "Localhost", url: `http://127.0.0.1:${port}`, primary: true }],
      allowedDevOrigins: ["localhost", "127.0.0.1"],
    };
  }

  if (mode === "tailnet") {
    if (!tailscale.running || !tailscale.ip4) {
      throw new Error("Tailscale is not running or does not have an IPv4 address.");
    }
    const urls = [{ label: "Tailnet IP", url: `http://${tailscale.ip4}:${port}`, primary: true }];
    if (tailscale.dnsName) {
      urls.push({ label: "MagicDNS", url: `http://${tailscale.dnsName}:${port}` });
    }
    return {
      mode,
      port,
      bindHost: tailscale.ip4,
      urls,
      allowedDevOrigins: uniq(["localhost", "127.0.0.1", tailscale.ip4, tailscale.dnsName ?? ""]),
    };
  }

  if (mode === "lan") {
    const urls = localIpv4s().map((ip, index) => ({
      label: index === 0 ? "LAN IP" : `LAN IP ${index + 1}`,
      url: `http://${ip}:${port}`,
      primary: index === 0,
    }));
    return {
      mode,
      port,
      bindHost: "0.0.0.0",
      urls,
      allowedDevOrigins: uniq(["localhost", "127.0.0.1", ...localIpv4s()]),
    };
  }

  throw new Error(`Unsupported mode: ${mode}`);
}

function readConfig() {
  if (!existsSync(accessPath)) return null;
  try {
    return JSON.parse(readFileSync(accessPath, "utf8"));
  } catch {
    return null;
  }
}

function writeConfig(config) {
  mkdirSync(accessDir, { recursive: true });
  writeFileSync(
    accessPath,
    `${JSON.stringify({ ...config, updatedAt: new Date().toISOString() }, null, 2)}\n`,
  );
}

function upsertEnv(entries) {
  const existing = existsSync(envPath) ? readFileSync(envPath, "utf8").split(/\r?\n/) : [];
  const managed = new Set(managedEnvKeys);
  const lines = existing.filter((line) => {
    if (line === envHeader) return false;
    const key = line.split("=", 1)[0];
    return !managed.has(key);
  });

  while (lines.length > 0 && lines[lines.length - 1] === "") {
    lines.pop();
  }
  if (lines.length > 0) lines.push("");
  lines.push(envHeader);

  for (const key of managedEnvKeys) {
    const value = entries[key];
    if (value !== undefined) lines.push(`${key}=${String(value).replace(/\r?\n/g, "")}`);
  }

  writeFileSync(envPath, `${lines.join("\n")}\n`);
}

function isPortAvailable(host, port) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => {
      server.close(() => resolve(true));
    });
    server.listen(port, host);
  });
}

function copyToClipboard(value) {
  if (process.platform !== "darwin") return false;
  const result = spawnSync("pbcopy", {
    input: value,
    stdio: ["pipe", "ignore", "ignore"],
  });
  return result.status === 0;
}

function printTarget(target) {
  const primaryUrl = target.urls.find((url) => url.primary)?.url ?? target.urls[0]?.url;
  console.log("");
  console.log("ClawOps local access");
  console.log(`Mode: ${target.mode}`);
  console.log(`Bind: ${target.bindHost}:${target.port}`);
  console.log(`Allowed dev origins: ${target.allowedDevOrigins.join(", ")}`);
  console.log("");
  if (target.urls.length > 0) {
    console.log("Open from another device in the same Tailscale tailnet:");
    for (const item of target.urls) {
      console.log(`  ${item.label}: ${item.url}`);
    }
  } else {
    console.log("No remote URL was detected for this mode.");
  }
  if (primaryUrl && copyToClipboard(primaryUrl)) {
    console.log("");
    console.log("Primary URL copied to clipboard.");
  }
  console.log("");
}

function printTailscale(tailscale) {
  console.log("Tailscale");
  console.log(`  Installed: ${tailscale.installed ? "yes" : "no"}`);
  console.log(`  Running: ${tailscale.running ? "yes" : "no"}`);
  console.log(`  State: ${tailscale.backendState ?? "-"}`);
  console.log(`  IP: ${tailscale.ip4 ?? "-"}`);
  console.log(`  DNS: ${tailscale.dnsName ?? "-"}`);
  if (tailscale.error) console.log(`  Error: ${tailscale.error}`);
}

async function start(flags) {
  const mode = flags.get("mode") ?? "tailnet";
  const port = parsePort(flags.get("port") ?? process.env.PORT ?? "3000");
  const tailscale = getTailscaleStatus();
  const target = targetForMode(mode, port, tailscale);
  const available = await isPortAvailable(target.bindHost, target.port);

  if (!available) {
    throw new Error(`Port ${target.port} is not available on ${target.bindHost}.`);
  }

  writeConfig(target);
  upsertEnv({
    CLAWOPS_ALLOWED_DEV_ORIGINS: target.allowedDevOrigins.join(","),
  });
  printTarget(target);

  const nextBin = join(projectRoot, "node_modules", ".bin", process.platform === "win32" ? "next.cmd" : "next");
  if (!existsSync(nextBin)) {
    throw new Error("Next.js binary was not found. Run pnpm install first.");
  }

  const child = spawn(nextBin, ["dev", "-H", target.bindHost, "-p", String(target.port)], {
    cwd: projectRoot,
    env: {
      ...process.env,
      PORT: String(target.port),
      CLAWOPS_ACCESS_MODE: target.mode,
      CLAWOPS_BIND_HOST: target.bindHost,
      CLAWOPS_DEV_PORT: String(target.port),
      CLAWOPS_REMOTE_URLS: target.urls.map((item) => item.url).join(","),
      CLAWOPS_ALLOWED_DEV_ORIGINS: target.allowedDevOrigins.join(","),
    },
    stdio: "inherit",
  });

  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

function status() {
  const tailscale = getTailscaleStatus();
  const config = readConfig();
  printTailscale(tailscale);
  console.log("");
  console.log("ClawOps config");
  console.log(`  Config: ${accessPath}`);
  console.log(`  Exists: ${config ? "yes" : "no"}`);
  if (config) {
    console.log(`  Mode: ${config.mode ?? "-"}`);
    console.log(`  Bind: ${config.bindHost ?? "-"}:${config.port ?? "-"}`);
    for (const item of config.urls ?? []) {
      console.log(`  ${item.label}: ${item.url}`);
    }
  }
}

function doctor() {
  const tailscale = getTailscaleStatus();
  printTailscale(tailscale);
  console.log("");

  const problems = [];
  if (!tailscale.installed) problems.push("Install Tailscale and sign in.");
  if (tailscale.installed && !tailscale.running) problems.push("Start Tailscale before using pnpm dev:tailnet.");
  if (tailscale.running && !tailscale.ip4) problems.push("Tailscale is running but no IPv4 address was reported.");

  if (problems.length === 0) {
    const target = targetForMode("tailnet", 3000, tailscale);
    console.log("Tailnet setup is ready.");
    printTarget(target);
    return 0;
  }

  console.log("Issues");
  for (const problem of problems) {
    console.log(`  - ${problem}`);
  }
  return 1;
}

async function main() {
  const { command, flags } = parseArgs(process.argv.slice(2));
  if (command === "start") {
    await start(flags);
    return;
  }
  if (command === "doctor") {
    process.exitCode = doctor();
    return;
  }
  if (command === "status") {
    status();
    return;
  }

  console.log("Usage:");
  console.log("  node scripts/local-access.mjs start --mode tailnet [--port 3000]");
  console.log("  node scripts/local-access.mjs doctor");
  console.log("  node scripts/local-access.mjs status");
  process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
