import { db as mockDb, meta as mockMeta } from "@/lib/mock-db";
import {
  openClawLiveStore,
  shouldUseOpenClawLive,
} from "@/lib/openclaw-live-store";

type MockDb = typeof mockDb;

function isLiveStoreSelected(): boolean {
  return shouldUseOpenClawLive();
}

function appendWarning(existing: string[] | undefined, warning: string): string[] {
  return existing ? [...existing, warning] : [warning];
}

export const db = new Proxy(mockDb, {
  get(target, prop, receiver) {
    if (!isLiveStoreSelected()) return Reflect.get(target, prop, receiver);
    const liveValue = Reflect.get(openClawLiveStore, prop);
    if (typeof liveValue !== "function") return Reflect.get(target, prop, receiver);

    return (...args: unknown[]) => {
      try {
        return (liveValue as (...fnArgs: unknown[]) => unknown)(...args);
      } catch (error) {
        console.warn("OpenClaw live data unavailable, falling back to mock data.", error);
        const fallbackValue = Reflect.get(target, prop, receiver);
        if (typeof fallbackValue !== "function") return fallbackValue;
        return (fallbackValue as (...fnArgs: unknown[]) => unknown)(...args);
      }
    };
  },
}) as MockDb;

export function meta(opts: Parameters<typeof mockMeta>[0] = {}) {
  if (!isLiveStoreSelected()) return mockMeta(opts);
  return {
    ...mockMeta({
      ...opts,
      warnings: appendWarning(
        opts.warnings,
        "Local OpenClaw live mode is enabled. Unsupported views still use mock-only data.",
      ),
    }),
    mode: "live" as const,
    source_confidence: "observed",
    data_freshness: {
      ...mockMeta().data_freshness,
      correlation: "partial" as const,
      otel_status: "unavailable" as const,
    },
  };
}
