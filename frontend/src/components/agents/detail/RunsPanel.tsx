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

const columns: ColumnDef<Run>[] = [
  {
    id: "run_id",
    header: "Run",
    cell: ({ row }) => (
      <span className="font-mono text-[11px] text-fg-muted">
        {shortId(row.original.run_id)}
      </span>
    ),
  },
  {
    id: "summary",
    header: "Summary",
    cell: ({ row }) => (
      <span className="text-fg-muted text-[12px] max-w-xs line-clamp-1">
        {row.original.summary || "—"}
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => (
      <StatusPill tone={runStatusTone(row.original.status)}>
        {row.original.status}
      </StatusPill>
    ),
  },
  {
    id: "risk",
    header: "Risk",
    cell: ({ row }) => <RiskBadge tier={row.original.risk_tier} />,
  },
  {
    id: "started_at",
    header: "Started",
    cell: ({ row }) => (
      <span className="text-fg-muted text-[12px]">
        {formatRelativeTime(row.original.started_at)}
      </span>
    ),
  },
  {
    id: "duration",
    header: "Duration",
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
        <CardTitle>Runs · {runsCount}</CardTitle>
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
              title="No runs yet"
              description="This agent has not executed any runs."
            />
          }
        />
      </CardBody>
    </Card>
  );
}
