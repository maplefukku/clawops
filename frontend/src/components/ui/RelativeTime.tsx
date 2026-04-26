"use client";

import { useSyncExternalStore } from "react";
import { formatRelativeTime } from "@/lib/utils";

const subscribers = new Set<() => void>();
let intervalId: ReturnType<typeof setInterval> | null = null;
const REFRESH_MS = 30_000;

function subscribe(cb: () => void): () => void {
  subscribers.add(cb);
  if (!intervalId) {
    intervalId = setInterval(() => {
      subscribers.forEach((s) => s());
    }, REFRESH_MS);
  }
  return () => {
    subscribers.delete(cb);
    if (subscribers.size === 0 && intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };
}

const getClientSnapshot = () => Date.now();
const getServerSnapshot = () => 0;

interface RelativeTimeProps {
  iso: string;
  fallback?: string;
}

export function RelativeTime({ iso, fallback = "" }: RelativeTimeProps) {
  const now = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  if (now === 0) {
    return <span suppressHydrationWarning>{fallback}</span>;
  }
  return <span suppressHydrationWarning>{formatRelativeTime(iso)}</span>;
}
