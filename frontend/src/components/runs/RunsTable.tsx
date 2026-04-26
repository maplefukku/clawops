"use client";

import { useRouter } from "next/navigation";
import { cn, formatDuration, shortId } from "@/lib/utils";
import { RelativeTime } from "@/components/ui/RelativeTime";
import { StatusPill } from "@/components/badges/StatusPill";
import { RiskBadge } from "@/components/badges/RiskBadge";
import { ConfidenceBadge } from "@/components/badges/ConfidenceBadge";
import type { Run, RunStatus } from "@/types/entities";
import type { StatusTone } from "@/components/badges/StatusPill";

function statusTone(s: RunStatus): StatusTone {
  if (s === "running") return "running";
  if (s === "blocked") return "warn";
  if (s === "succeeded") return "success";
  if (s === "failed") return "danger";
  return "muted";
}

const RUN_STATUS_LABEL: Record<RunStatus, string> = {
  queued: "待機中",
  running: "実行中",
  succeeded: "成功",
  failed: "失敗",
  cancelled: "キャンセル済み",
  blocked: "ブロック中",
};

function formatCost(v: number | null): string {
  if (v === null) return "—";
  return `$${v.toFixed(2)}`;
}

const TRIGGER_LABEL: Record<Run["trigger_type"], string> = {
  user: "ユーザー",
  cron: "定期実行",
  heartbeat: "ハートビート",
  agent: "エージェント",
  system: "システム",
};

interface RunsTableProps {
  runs: Run[];
}

export function RunsTable({ runs }: RunsTableProps) {
  const router = useRouter();

  if (runs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-[14px] font-medium text-fg">実行が見つかりません</p>
        <p className="text-[12px] text-fg-muted mt-1">別のフィルターを試してください。</p>
      </div>
    );
  }

  return (
    <div className="scrollbar-none w-full overflow-x-auto">
      <table className="w-full min-w-[860px] text-[12.5px]">
        <thead>
          <tr className="border-b border-black/[0.08]">
            {(
              [
                "実行",
                "エージェント",
                "ステータス",
                "リスク",
                "トリガー",
                "信頼度",
                "開始",
                "所要時間",
                "コスト",
              ] as const
            ).map((col) => (
              <th
                key={col}
                className="px-3 py-2.5 text-left text-[11px] font-medium text-fg-subtle uppercase tracking-wider whitespace-nowrap first:pl-0 last:pr-0"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-black/[0.06]">
          {runs.map((run) => (
            <tr
              key={run.run_id}
              onClick={() => router.push(`/advanced/runs/${run.run_id}`)}
              className={cn(
                "group cursor-pointer transition-colors duration-[180ms] ease-out",
                "hover:bg-black/[0.025]",
              )}
            >
              <td className="px-3 py-3 pl-0 max-w-[240px]">
                <span className="font-mono text-[11.5px] text-fg-muted tracking-tight">
                  {shortId(run.run_id)}
                </span>
                <p className="text-[12px] text-fg-subtle mt-0.5 truncate">{run.summary}</p>
              </td>
              <td className="px-3 py-3">
                <span className="text-[12.5px] text-fg">{run.agent_display_name}</span>
                <p className="font-mono text-[10.5px] text-fg-subtle mt-0.5 tracking-tight">
                  {shortId(run.agent_id, 6)}
                </p>
              </td>
              <td className="px-3 py-3">
                <StatusPill tone={statusTone(run.status)}>{RUN_STATUS_LABEL[run.status]}</StatusPill>
              </td>
              <td className="px-3 py-3">
                <RiskBadge tier={run.risk_tier} />
              </td>
              <td className="px-3 py-3">
                <span className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium bg-black/[0.04] text-fg-muted ring-1 ring-inset ring-black/[0.10]">
                  {TRIGGER_LABEL[run.trigger_type]}
                </span>
              </td>
              <td className="px-3 py-3">
                <ConfidenceBadge level={run.correlation_confidence} />
              </td>
              <td className="px-3 py-3 text-fg-muted whitespace-nowrap">
                <RelativeTime iso={run.started_at} fallback="—" />
              </td>
              <td className="px-3 py-3 font-mono text-fg-muted tabular-nums whitespace-nowrap">
                {run.duration_ms !== null ? formatDuration(run.duration_ms) : "—"}
              </td>
              <td className="px-3 py-3 pr-0 font-mono tabular-nums text-fg-muted whitespace-nowrap">
                {formatCost(run.cost_usd)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
