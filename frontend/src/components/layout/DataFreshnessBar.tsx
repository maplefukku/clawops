"use client";

import { usePathname } from "next/navigation";
import { StatusPill, type StatusTone } from "@/components/badges/StatusPill";
import { useDataSourceMode, useHealth } from "@/hooks/useHealth";

type DataMode = "mock" | "live" | "fallback";

const DATA_MODE_LABEL: Record<DataMode, string> = {
  mock: "モック",
  live: "ライブ",
  fallback: "フォールバック",
};

const CORRELATION_LABEL: Record<"complete" | "partial" | "unavailable", string> = {
  complete: "完了",
  partial: "一部",
  unavailable: "利用不可",
};

function normalizeDataMode(
  mode: "mock" | "local" | "live" | undefined,
): DataMode {
  if (mode === "mock" || mode === "live") return mode;
  return "fallback";
}

function dataModeTone(mode: DataMode): StatusTone {
  if (mode === "live") return "success";
  if (mode === "fallback") return "warn";
  return "info";
}

function secondsLabel(seconds: number | null | undefined): string {
  if (seconds == null) return "利用不可";
  if (seconds < 60) return `${seconds}秒前`;
  const min = Math.round(seconds / 60);
  if (min < 60) return `${min}分前`;
  const hr = Math.round(min / 60);
  return `${hr}時間前`;
}

function liveTone(s: number | null | undefined): StatusTone {
  if (s == null) return "muted";
  if (s < 30) return "success";
  if (s < 120) return "warn";
  return "danger";
}

function fileTone(s: number | null | undefined): StatusTone {
  if (s == null) return "muted";
  if (s < 600) return "success";
  if (s < 3600) return "warn";
  return "danger";
}

function otelTone(s: number | null | undefined): StatusTone {
  if (s == null) return "muted";
  if (s < 60) return "success";
  if (s < 600) return "warn";
  return "danger";
}

function correlationTone(
  status: "complete" | "partial" | "unavailable",
): StatusTone {
  if (status === "complete") return "success";
  if (status === "partial") return "warn";
  return "danger";
}

function SkeletonChip() {
  return <span className="skeleton w-24 h-4 rounded-full" />;
}

export function DataFreshnessBar() {
  const pathname = usePathname();

  // Only render on /advanced/* pages
  if (!pathname.startsWith("/advanced/")) return null;

  return <DataFreshnessBarInner />;
}

// Separated so useHealth() is not called on non-advanced pages
function DataFreshnessBarInner() {
  const { isLoading, data } = useHealth();
  const { isLoading: isModeLoading, data: rawDataMode } = useDataSourceMode();
  const dataMode = normalizeDataMode(rawDataMode);

  return (
    <div className="scrollbar-none min-h-9 flex-shrink-0 overflow-x-auto border-b border-[var(--color-border)] bg-[var(--color-surface)] px-3 sm:px-4 md:px-6">
      <div className="flex min-w-max items-center gap-2 py-1.5 sm:gap-3">
        {isModeLoading ? (
          <SkeletonChip />
        ) : (
          <StatusPill
            tone={dataModeTone(dataMode)}
            className="text-[10.5px] capitalize"
            dot
          >モード · {DATA_MODE_LABEL[dataMode]}
          </StatusPill>
        )}
        <StatusPill tone="info" className="text-[10.5px]" dot={false}>ライブ対象 · エージェント/実行/ヘルス/同期
        </StatusPill>
        <StatusPill tone="muted" className="text-[10.5px]" dot={false}>PM/目標/受信箱 · モック
        </StatusPill>
        {isLoading || !data ? (
          <>
            <SkeletonChip />
            <SkeletonChip />
            <SkeletonChip />
            <SkeletonChip />
          </>
        ) : (
          <>
            <StatusPill
              tone={liveTone(data.data_freshness.live_state_seconds)}
              className="text-[10.5px]"
              dot
            >ライブ · {secondsLabel(data.data_freshness.live_state_seconds)}
            </StatusPill>
            <StatusPill
              tone={fileTone(data.data_freshness.file_evidence_seconds)}
              className="text-[10.5px]"
              dot
            >ファイル · {secondsLabel(data.data_freshness.file_evidence_seconds)}
            </StatusPill>
            <StatusPill
              tone={otelTone(data.data_freshness.otel_seconds)}
              className="text-[10.5px]"
              dot
            >テレメトリ ·{" "}
              {data.data_freshness.otel_seconds == null
                ? "利用不可"
                : secondsLabel(data.data_freshness.otel_seconds)}
            </StatusPill>
            <StatusPill
              tone={correlationTone(data.data_freshness.correlation_status)}
              className="text-[10.5px]"
              dot
            >相関 · {CORRELATION_LABEL[data.data_freshness.correlation_status]}
            </StatusPill>
          </>
        )}
      </div>
    </div>
  );
}
