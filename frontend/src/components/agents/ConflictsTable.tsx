"use client";

import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import type { Agent } from "@/types/entities";
import { formatRelativeTime, shortId } from "@/lib/utils";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusPill } from "@/components/badges/StatusPill";

type ConflictRecommendation = NonNullable<Agent["conflict"]["recommendation"]>;

function recommendationLabel(r: ConflictRecommendation): string {
  if (r === "re_register") return "再登録";
  if (r === "archive") return "アーカイブ";
  if (r === "ignore") return "無視";
  return "調査";
}

const columns: ColumnDef<Agent>[] = [
  {
    id: "agent",
    header: "エージェント",
    cell: ({ row }) => (
      <div className="min-w-0">
        <p className="text-fg font-medium text-[13px] leading-none">
          {row.original.display_name}
        </p>
        <p className="font-mono text-[11px] text-fg-subtle mt-1">
          {shortId(row.original.agent_id, 12)}
        </p>
      </div>
    ),
  },
  {
    id: "reason",
    header: "理由",
    cell: ({ row }) => (
      <span className="text-fg-muted text-[12px]">
        {row.original.conflict.reason ?? "—"}
      </span>
    ),
  },
  {
    id: "recommendation",
    header: "推奨",
    cell: ({ row }) =>
      row.original.conflict.recommendation ? (
        <StatusPill tone="warn">
          {recommendationLabel(row.original.conflict.recommendation)}
        </StatusPill>
      ) : (
        <span className="text-fg-subtle text-[12px]">—</span>
      ),
  },
  {
    id: "last_activity",
    header: "最終アクティビティ",
    cell: ({ row }) =>
      row.original.last_activity_at ? (
        <span className="text-fg-muted text-[12px]">
          {formatRelativeTime(row.original.last_activity_at)}
        </span>
      ) : (
        <span className="text-fg-subtle text-[12px]">—</span>
      ),
  },
];

interface ConflictsTableProps {
  agents: Agent[];
  isLoading?: boolean;
}

export function ConflictsTable({ agents, isLoading }: ConflictsTableProps) {
  const router = useRouter();
  const conflicted = agents.filter((a) => a.conflict.has);

  return (
    <DataTable
      data={conflicted}
      columns={columns}
      isLoading={isLoading}
      onRowClick={(agent) => router.push(`/advanced/agents/${agent.agent_id}`)}
      emptyState={
        <EmptyState
          title="競合は検出されていません"
          description="すべてのエージェントが競合チェックを通過しました。"
        />
      }
    />
  );
}
