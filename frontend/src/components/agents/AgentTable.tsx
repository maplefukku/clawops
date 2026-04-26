"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import type { Agent } from "@/types/entities";
import { RISK_RANK } from "@/lib/risk";
import { formatRelativeTime, shortId } from "@/lib/utils";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Tooltip } from "@/components/ui/Tooltip";
import { StatusPill } from "@/components/badges/StatusPill";
import { RiskBadge } from "@/components/badges/RiskBadge";
import type { StatusTone } from "@/components/badges/StatusPill";

const AGENT_STATUS_LABEL: Record<Agent["status"], string> = {
  active: "稼働中",
  idle: "待機中",
  stale: "古い",
  archived: "アーカイブ済み",
  unknown: "不明",
};

const SANDBOX_LABEL: Record<Agent["sandbox"], string> = {
  enforced: "強制",
  best_effort: "ベストエフォート",
  off: "無効",
  unknown: "不明",
};

function agentStatusTone(status: Agent["status"]): StatusTone {
  if (status === "active") return "success";
  if (status === "idle") return "info";
  if (status === "stale") return "warn";
  if (status === "archived") return "muted";
  return "neutral";
}

function sandboxTone(sandbox: Agent["sandbox"]): StatusTone {
  if (sandbox === "enforced") return "success";
  if (sandbox === "best_effort") return "warn";
  if (sandbox === "off") return "danger";
  return "muted";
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
    id: "status",
    header: "ステータス",
    cell: ({ row }) => (
      <StatusPill tone={agentStatusTone(row.original.status)}>
        {AGENT_STATUS_LABEL[row.original.status]}
      </StatusPill>
    ),
  },
  {
    id: "risk",
    header: "リスク",
    cell: ({ row }) => <RiskBadge tier={row.original.risk_tier} />,
  },
  {
    id: "sandbox",
    header: "サンドボックス",
    cell: ({ row }) => (
      <StatusPill tone={sandboxTone(row.original.sandbox)}>
        {SANDBOX_LABEL[row.original.sandbox]}
      </StatusPill>
    ),
  },
  {
    id: "tools",
    header: "ツール (設定 / 有効 / 観測)",
    cell: ({ row }) => {
      const { configured_tools, effective_tools, observed_tools } = row.original;
      const cfg = configured_tools.length;
      const eff = effective_tools.length;
      const obs = observed_tools.length;
      const escalated = eff > cfg;
      return (
        <div className="flex items-center gap-2 tabular-nums text-[12px]">
          <span className="text-fg-muted">{cfg}</span>
          <span className="text-fg-subtle">/</span>
          <Tooltip content={escalated ? "有効ツールが設定数を超えています。権限昇格の可能性があります。" : undefined}>
            <span className={escalated ? "text-amber-700" : "text-fg-muted"}>
              {eff}
            </span>
          </Tooltip>
          <span className="text-fg-subtle">/</span>
          <span className="text-fg-muted">{obs}</span>
        </div>
      );
    },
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
  {
    id: "owner",
    header: "所有者",
    cell: ({ row }) => (
      <span className="text-fg-muted text-[12px]">
        {row.original.owner ?? "—"}
      </span>
    ),
  },
];

interface AgentTableProps {
  agents: Agent[];
  view: "inventory" | "risk";
  isLoading?: boolean;
}

export function AgentTable({ agents, view, isLoading }: AgentTableProps) {
  const router = useRouter();

  const sorted = useMemo(() => {
    if (view === "risk") {
      return agents
        .filter((a) =>
          a.risk_tier === "orange" ||
          a.risk_tier === "red" ||
          a.risk_tier === "black"
        )
        .sort((a, b) => RISK_RANK[b.risk_tier] - RISK_RANK[a.risk_tier]);
    }
    return agents;
  }, [agents, view]);

  return (
    <DataTable
      data={sorted}
      columns={columns}
      isLoading={isLoading}
      onRowClick={(agent) => router.push(`/advanced/agents/${agent.agent_id}`)}
      emptyState={
        <EmptyState
          title={view === "risk" ? "高リスクのエージェントはいません" : "エージェントが見つかりません"}
          description={
            view === "risk"
              ? "現在、すべてのエージェントは低または中リスクです。"
              : "エージェントがまだ登録されていません"
          }
        />
      }
    />
  );
}
