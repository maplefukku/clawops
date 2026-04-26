import { localStore } from "@/lib/local-store";
import { memoryStore } from "@/lib/memory-store";
import {
  GOVERNANCE_POLICY_VERSION,
  type ActorContext,
} from "@/lib/governance";
import { localizeMockData } from "@/lib/mock-japanese";

function isLocalStoreUnavailable(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";

  return (
    message.includes("node:sqlite") ||
    message.includes("require is not defined") ||
    message.includes("expression is too dynamic") ||
    code === "ENOENT" ||
    code === "EACCES" ||
    code === "EPERM" ||
    code === "EROFS"
  );
}

function shouldUseMemoryStoreOnly(): boolean {
  return Boolean(process.env.VERCEL || process.env.NEXT_RUNTIME === "edge");
}

function localizeReturnValue(value: unknown) {
  if (value instanceof Promise) return value.then((resolved) => localizeMockData(resolved));
  return localizeMockData(value);
}

function wrapStoreFunction(value: unknown) {
  if (typeof value !== "function") return value;
  return (...args: unknown[]) =>
    localizeReturnValue((value as (...fnArgs: unknown[]) => unknown)(...args));
}

export const db = new Proxy(localStore, {
  get(target, prop, receiver) {
    if (shouldUseMemoryStoreOnly()) {
      return wrapStoreFunction(Reflect.get(memoryStore, prop, receiver));
    }

    const value = Reflect.get(target, prop, receiver);
    if (typeof value !== "function") return value;

    return (...args: unknown[]) => {
      try {
        return localizeReturnValue((value as (...fnArgs: unknown[]) => unknown)(...args));
      } catch (error) {
        if (!isLocalStoreUnavailable(error)) throw error;
        const fallbackValue = Reflect.get(memoryStore, prop);
        if (typeof fallbackValue !== "function") throw error;
        return localizeReturnValue(
          (fallbackValue as (...fnArgs: unknown[]) => unknown)(...args),
        );
      }
    };
  },
}) as typeof localStore;

export function meta(
  opts: {
    evidence_count?: number;
    audit_id?: string;
    actor?: ActorContext;
    raw_evidence_granted?: boolean;
    warnings?: string[];
  } = {},
) {
  const { actor, ...rest } = opts;
  return {
    generated_at: new Date().toISOString(),
    mode: "mock",
    source_confidence: "derived",
    redaction_applied: true,
    policy_version: GOVERNANCE_POLICY_VERSION,
    actor_mode: actor?.mode,
    data_freshness: {
      correlation: "partial",
      file_evidence_seconds: 0,
      live_state_seconds: 0,
      otel_status: "ok",
    },
    ...rest,
  };
}
