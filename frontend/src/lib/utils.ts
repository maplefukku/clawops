import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatRelativeTime(input: Date | string | number): string {
  const date = typeof input === "object" ? input : new Date(input);
  const diffMs = date.getTime() - Date.now();
  const absMs = Math.abs(diffMs);
  const suffix = diffMs >= 0 ? "後" : "前";
  const sec = Math.round(absMs / 1000);
  if (sec < 5) return "今";
  if (sec < 60) return `${sec}秒${suffix}`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}分${suffix}`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}時間${suffix}`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day}日${suffix}`;
  return date.toLocaleDateString("ja-JP");
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const min = Math.floor(sec / 60);
  const remSec = Math.round(sec % 60);
  if (min < 60) return `${min}m ${remSec}s`;
  const hr = Math.floor(min / 60);
  const remMin = min % 60;
  return `${hr}h ${remMin}m`;
}

export function shortId(id: string, len = 8): string {
  if (id.length <= len + 3) return id;
  return id.slice(0, len);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
