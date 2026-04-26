"use client";

import { useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronRight, RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn, shortId } from "@/lib/utils";
import { StatusPill, type StatusTone } from "@/components/badges/StatusPill";
import { RelativeTime } from "@/components/ui/RelativeTime";
import { useUIStore, type AppMode } from "@/store/ui";
import { usePMHealth } from "@/hooks/useFounderHQ";
import { useDataSourceMode } from "@/hooks/useHealth";
import type { PMHealth } from "@/lib/mock-pm-state";

const FOUNDER_ROUTES = new Set([
  "home",
  "goals",
  "inbox",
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
  if (segments.length === 0) return { main: "Home" };

  const first = segments[0]!;
  const second = segments[1];

  const founderLabels: Record<string, string> = {
    home: "Home",
    goals: "Goals",
    inbox: "Inbox",
    work: "Work",
    assignments: "Assignments",
    agents: "Agents",
    pm: "PM",
    autonomy: "Autonomy",
    org: "Org",
    deliverables: "Deliverables",
  };

  if (founderLabels[first]) {
    if (first === "goals" && second === "new") {
      return { main: "Goals", sub: "New" };
    }
    if (first === "goals" && second) {
      const third = segments[2];
      const goalSub: Record<string, string> = {
        requirements: "Requirements",
        plan: "Plan",
        deliverables: "Deliverables",
        autonomy: "Autonomy",
      };
      return {
        main: "Goals",
        sub: third ? goalSub[third] ?? shortId(second) : shortId(second),
      };
    }
    if (first === "agents" && second) {
      const third = segments[2];
      return { main: "Agents", sub: third === "status" ? `Status · ${shortId(second)}` : shortId(second) };
    }
    if (first === "assignments" && second) {
      return { main: "Assignments", sub: shortId(second) };
    }
    if (first === "org" && second) {
      const orgLabels: Record<string, string> = {
        health: "Health",
        delegation: "Delegation",
      };
      return { main: "Org", sub: orgLabels[second] ?? second };
    }
    return { main: founderLabels[first]! };
  }

  if (first === "advanced") {
    const advancedLabels: Record<string, string> = {
      health: "Health",
      governance: "Governance",
      agents: "Agents",
      runs: "Runs",
      approvals: "Approvals",
    };
    if (!second) return { main: "Advanced" };
    const sectionLabel = advancedLabels[second] ?? second;
    const third = segments[2];
    if (!third) return { main: "Advanced", sub: sectionLabel };
    const detailLabel =
      second === "agents"
        ? `Agent · ${shortId(third)}`
        : second === "runs"
          ? `Run · ${shortId(third)}`
          : shortId(third);
    return { main: `Advanced · ${sectionLabel}`, sub: detailLabel };
  }

  // v1 redirects: legacy flat /agents/* and /runs/* still resolved here.
  const legacyLabels: Record<string, string> = {
    health: "Health",
    governance: "Governance",
    agents: "Agents",
    runs: "Runs",
    approvals: "Approvals",
  };
  const main = legacyLabels[first] ?? first;
  if (!second) return { main };
  const sub =
    first === "agents"
      ? `Agent · ${shortId(second)}`
      : first === "runs"
        ? `Run · ${shortId(second)}`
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
  const labels: Record<AppMode, { full: string; short: string }> = {
    inspector: { full: "PM OS", short: "PM" },
    operator: { full: "Advanced", short: "Adv" },
  };

  return (
    <div className="surface flex w-[148px] items-center gap-px rounded-md p-0.5 sm:w-[190px]">
      {(["inspector", "operator"] as AppMode[]).map((m) => {
        const active = mode === m;
        return (
          <button
            type="button"
            key={m}
            onClick={() => setMode(m)}
            className={cn(
              "min-w-0 flex-1 rounded-[5px] px-1 py-1 text-[11px] font-medium transition-all duration-[180ms] ease-out sm:text-[12px]",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]",
              active
                ? "bg-white text-[var(--color-fg)] ring-1 ring-inset ring-[var(--color-border)]"
                : "text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]",
            )}
          >
            <span className="sm:hidden">{labels[m].short}</span>
            <span className="hidden sm:inline">{labels[m].full}</span>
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
    <>
      <span title={label} className="flex sm:hidden">
        <StatusPill tone={tone} dot>
          <span className="sr-only">{label}</span>
        </StatusPill>
      </span>
      <span className="hidden sm:flex">
        <StatusPill tone={tone} dot>
          {label}
        </StatusPill>
      </span>
    </>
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
        title="PMデータを更新"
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
    <>
      <button
        type="button"
        onClick={handleRefresh}
        className={cn(
          "flex size-7 items-center justify-center rounded-md text-[var(--color-fg-subtle)] transition-colors duration-[180ms] ease-out hover:text-[var(--color-fg-muted)] sm:hidden",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]",
        )}
        title="PMデータを更新"
      >
        <RefreshCw
          size={12}
          className={cn(isFetching && "animate-spin")}
          aria-hidden
        />
      </button>
      <button
        type="button"
        onClick={handleRefresh}
        className={cn(
          "hidden items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-[var(--color-fg-muted)] transition-colors duration-[180ms] ease-out hover:text-[var(--color-fg)] sm:flex",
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
    </>
  );
}

function DataSourcePill() {
  const { data: mode } = useDataSourceMode();
  const isLive = mode === "live";
  const label = isLive ? "LIVE" : "MOCK DATA";
  const compactLabel = isLive ? "LIVE" : "MOCK";

  return (
    <StatusPill
      tone={isLive ? "success" : "warn"}
      dot={false}
      className="rounded-md px-1.5 text-[10px] tracking-normal"
    >
      <span className="sm:hidden">{compactLabel}</span>
      <span className="hidden sm:inline">{label}</span>
    </StatusPill>
  );
}

export function TopBar() {
  const pathname = usePathname();
  const { main, sub } = deriveTitle(pathname);
  const founder = isFounderRoute(pathname);

  return (
    <header className="sticky top-0 z-20 flex min-h-[52px] flex-shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 px-3 py-2 backdrop-blur sm:px-4 md:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-1.5 text-[12px]">
        <Image
          src="/clawops-icon.svg"
          alt=""
          width={16}
          height={16}
          unoptimized
          className="size-4 shrink-0 rounded"
          aria-hidden
        />
        <span className="hidden shrink-0 text-[var(--color-fg-subtle)] sm:inline">
          ClawOps
        </span>
        <ChevronRight className="hidden size-3 text-[var(--color-fg-subtle)] sm:block" />
        <span className="truncate font-medium text-[var(--color-fg)]">
          {main}
        </span>
        {sub && (
          <>
            <ChevronRight className="hidden size-3 text-[var(--color-fg-subtle)] min-[420px]:block" />
            <span className="hidden truncate font-medium text-[var(--color-fg-muted)] min-[420px]:inline">
              {sub}
            </span>
          </>
        )}
      </div>

      <div className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-2 md:gap-3">
        <DataSourcePill />
        <ModeToggle />
        <PMHealthPill compact={founder} />
        <SyncIndicator compact={founder} />
      </div>
    </header>
  );
}
