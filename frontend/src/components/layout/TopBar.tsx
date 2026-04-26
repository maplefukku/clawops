"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { RefreshCw, Moon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn, shortId } from "@/lib/utils";
import { StatusPill, type StatusTone } from "@/components/badges/StatusPill";
import { RelativeTime } from "@/components/ui/RelativeTime";
import { useUIStore, type AppMode } from "@/store/ui";
import { usePMHealth } from "@/hooks/useFounderHQ";
import type { PMHealth } from "@/lib/mock-pm-state";

const FOUNDER_ROUTES = new Set([
  "home",
  "goals",
  "inbox",
  "more",
  "pm",
  "work",
  "assignments",
  "agents",
  "autonomy",
  "org",
  "deliverables",
]);

function isFounderRoute(pathname: string): boolean {
  const first = pathname.split("/").filter(Boolean)[0];
  return first !== undefined && FOUNDER_ROUTES.has(first);
}

function deriveTitle(pathname: string): { main: string; sub?: string } {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return { main: "今日" };

  const first = segments[0]!;
  const second = segments[1];

  const founderLabels: Record<string, string> = {
    home: "今日",
    goals: "目標",
    inbox: "受信箱",
    more: "その他",
    work: "作業",
    assignments: "割り当て",
    agents: "エージェント",
    pm: "相談",
    autonomy: "自律性",
    org: "組織",
    deliverables: "成果物",
  };

  if (founderLabels[first]) {
    return { main: founderLabels[first]! };
  }

  if (first === "advanced") {
    const advancedLabels: Record<string, string> = {
      health: "ヘルス",
      governance: "ガバナンス",
      agents: "エージェント",
      runs: "実行履歴",
      approvals: "承認",
    };
    if (!second) return { main: "詳細" };
    const sectionLabel = advancedLabels[second] ?? second;
    const third = segments[2];
    if (!third) return { main: "詳細", sub: sectionLabel };
    const detailLabel =
      second === "agents"
        ? `エージェント · ${shortId(third)}`
        : second === "runs"
          ? `実行 · ${shortId(third)}`
          : shortId(third);
    return { main: `詳細 · ${sectionLabel}`, sub: detailLabel };
  }

  // v1 redirects: legacy flat /agents/* and /runs/* still resolved here.
  const legacyLabels: Record<string, string> = {
    health: "ヘルス",
    governance: "ガバナンス",
    agents: "エージェント",
    "pm-agent": "PMエージェント",
    runs: "実行履歴",
    approvals: "承認",
  };
  const main = legacyLabels[first] ?? first;
  if (!second) return { main };
  const sub =
    first === "agents"
      ? `エージェント · ${shortId(second)}`
      : first === "runs"
        ? `実行 · ${shortId(second)}`
        : second;
  return { main, sub };
}

function pmHealthDisplay(status: PMHealth["status"]): { tone: StatusTone; label: string } {
  if (status === "healthy") return { tone: "success", label: "PM正常" };
  if (status === "degraded") return { tone: "warn", label: "PM不安定" };
  return { tone: "danger", label: "PM停止" };
}

function ModeToggle() {
  const mode = useUIStore((s) => s.mode);
  const setMode = useUIStore((s) => s.setMode);
  const labels: Record<AppMode, string> = {
    inspector: "インスペクター",
    operator: "運用者",
  };

  return (
    <div className="flex items-center rounded-md surface p-0.5 w-[200px] gap-px">
      {(["inspector", "operator"] as AppMode[]).map((m) => {
        const active = mode === m;
        return (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={cn(
              "flex-1 rounded-[5px] py-1 text-[12px] font-medium transition-all duration-[180ms] ease-out",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]",
              active
                ? "bg-white/[0.06] text-[var(--color-fg)] ring-1 ring-inset ring-white/[0.1]"
                : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]",
            )}
          >
            {labels[m]}
          </button>
        );
      })}
    </div>
  );
}

function PMHealthPill({ compact = false }: { compact?: boolean }) {
  const pmHealth = usePMHealth();
  const { tone, label } = pmHealthDisplay(pmHealth.status);

  if (compact) {
    return (
      <span title={label} className="flex items-center">
        <StatusPill tone={tone} dot>
          <span className="sr-only">{label}</span>
        </StatusPill>
      </span>
    );
  }

  return (
    <StatusPill tone={tone} dot>
      {label}
    </StatusPill>
  );
}

function SyncIndicator({ compact = false }: { compact?: boolean }) {
  const pmHealth = usePMHealth();
  const qc = useQueryClient();
  const [isFetching, setIsFetching] = useState(false);

  const lastSync = pmHealth.last_sync_at;

  async function handleRefresh() {
    setIsFetching(true);
    await qc.invalidateQueries({ queryKey: ["founder-hq"] });
    setIsFetching(false);
  }

  if (compact) {
    return (
      <button
        onClick={handleRefresh}
        className={cn(
          "flex items-center justify-center size-7 rounded-md text-[var(--color-fg-subtle)] transition-colors duration-[180ms] ease-out hover:text-[var(--color-fg-muted)]",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]",
        )}
        title="同期"
      >
        <RefreshCw
          size={12}
          className={cn(isFetching && "animate-spin")}
          aria-hidden
        />
      </button>
    );
  }

  return (
    <button
      onClick={handleRefresh}
      className={cn(
        "flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-[var(--color-fg-muted)] transition-colors duration-[180ms] ease-out hover:text-[var(--color-fg)]",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]",
      )}
      title="PMデータを更新"
    >
      <RefreshCw
        size={14}
        className={cn(isFetching && "animate-spin")}
        aria-hidden
      />
      <span>
        {lastSync ? (
          <>
            同期 <RelativeTime iso={lastSync} fallback="—" />
          </>
        ) : (
          "同期中…"
        )}
      </span>
    </button>
  );
}

function ThemeToggle() {
  return (
    <button
      className={cn(
        "flex items-center justify-center size-8 rounded-md text-[var(--color-fg-muted)] transition-colors duration-[180ms] ease-out hover:text-[var(--color-fg)]",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]",
      )}
      aria-label="テーマ切り替え（ダークのみ）"
    >
      <Moon size={14} aria-hidden />
    </button>
  );
}

export function TopBar() {
  const pathname = usePathname();
  const { main, sub } = deriveTitle(pathname);
  const founder = isFounderRoute(pathname);

  return (
    <header className="flex items-center justify-between h-[52px] px-6 flex-shrink-0 bg-[var(--color-bg)]/80 backdrop-blur border-b border-white/[0.06] sticky top-0 z-10">
      <div className="flex items-center gap-2">
        <h1 className="text-sm font-medium text-[var(--color-fg)]">{main}</h1>
        {sub && (
          <>
            <span className="text-[var(--color-fg-subtle)] text-sm">/</span>
            <span className="text-sm font-medium text-[var(--color-fg-muted)]">
              {sub}
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        {!founder && <ModeToggle />}
        <PMHealthPill compact={founder} />
        <SyncIndicator compact={founder} />
        {!founder && <ThemeToggle />}
      </div>
    </header>
  );
}
