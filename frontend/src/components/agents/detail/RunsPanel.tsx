"use client";

import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import type { Run } from "@/types/entities";
import { formatRelativeTime, formatDuration, shortId } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusPill } from "@/components/badges/StatusPill";
import { RiskBadge } from "@/components/badges/RiskBadge";
import type { StatusTone } from "@/components/badges/StatusPill";

function runStatusTone(status: Run["status"]): StatusTone {
  if (status === "succeeded") return "success";
  if (status === "running") return "running";
  if (status === "failed") return "danger";
  if (status === "blocked") return "warn";
  if (status === "cancelled") return "muted";
  return "neutral";
}

const RUN_STATUS_LABEL: Record<Run["status"], string> = {
  queued: "待機中",
  running: "実行中",
  succeeded: "成功",
  failed: "失敗",
  cancelled: "キャンセル済み",
  blocked: "ブロック中",
};

const columns: ColumnDef<Run>[] = [
  {
    id: "run_id",
    header: "実行",
    cell: ({ row }) => (
      <span className="font-mono text-[11px] text-fg-muted">
        {shortId(row.original.run_id)}
      </span>
    ),
  },
  {
    id: "summary",
    header: "概要",
    cell: ({ row }) => (
      <span className="text-fg-muted text-[12px] max-w-xs line-clamp-1">
        {row.original.summary || "—"}
      </span>
    ),
  },
  {
    id: "status",
    header: "ステータス",
    cell: ({ row }) => (
      <StatusPill tone={runStatusTone(row.original.status)}>
        {RUN_STATUS_LABEL[row.original.status]}
      </StatusPill>
    ),
  },
  {
    id: "risk",
    header: "リスク",
    cell: ({ row }) => <RiskBadge tier={row.original.risk_tier} />,
  },
  {
    id: "started_at",
    header: "開始",
    cell: ({ row }) => (
      <span className="text-fg-muted text-[12px]">
        {formatRelativeTime(row.original.started_at)}
      </span>
    ),
  },
  {
    id: "duration",
    header: "所要時間",
    cell: ({ row }) => (
      <span className="text-fg-muted text-[12px] tabular-nums">
        {row.original.duration_ms != null
          ? formatDuration(row.original.duration_ms)
          : "—"}
      </span>
    ),
  },
];

interface RunsPanelProps {
  runs: Run[] | undefined;
  runsCount: number;
  isLoading: boolean;
}

export function RunsPanel({ runs, runsCount, isLoading }: RunsPanelProps) {
  const router = useRouter();

  return (
    <Card>
      <CardHeader>
        <CardTitle>実行 · {runsCount}</CardTitle>
      </CardHeader>
      <CardBody className="!px-0 !py-0">
        <DataTable
          data={runs ?? []}
          columns={columns}
          isLoading={isLoading}
          onRowClick={(run) => router.push(`/advanced/runs/${run.run_id}`)}
          className="!rounded-none !surface-none"
          emptyState={
            <EmptyState
              title="実行はまだありません"
              description="このエージェントはまだ実行していません。"
            />
          }
        />
      </CardBody>
    </Card>
  );
}
