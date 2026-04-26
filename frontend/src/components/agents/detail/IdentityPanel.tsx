import type { Agent } from "@/types/entities";
import { formatRelativeTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/Card";
import { StatusPill } from "@/components/badges/StatusPill";
import type { StatusTone } from "@/components/badges/StatusPill";

function agentStatusTone(status: Agent["status"]): StatusTone {
  if (status === "active") return "success";
  if (status === "idle") return "info";
  if (status === "stale") return "warn";
  if (status === "archived") return "muted";
  return "neutral";
}

const AGENT_STATUS_LABEL: Record<Agent["status"], string> = {
  active: "稼働中",
  idle: "待機中",
  stale: "古い",
  archived: "アーカイブ済み",
  unknown: "不明",
};

function BoolChip({ value, label }: { value: boolean; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium ring-1 ring-inset",
        value
          ? "bg-emerald-500/10 text-emerald-700 ring-emerald-500/25"
          : "bg-red-500/10 text-red-700 ring-red-500/25",
      )}
    >
      {value ? "✓" : "✗"} {label}
    </span>
  );
}

function KVRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-black/[0.06] py-2.5 last:border-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <span className="shrink-0 text-[12px] text-fg-subtle sm:w-36">{label}</span>
      <div className="min-w-0 text-[12px] text-fg sm:text-right">{children}</div>
    </div>
  );
}

interface IdentityPanelProps {
  agent: Agent;
}

export function IdentityPanel({ agent }: IdentityPanelProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>識別情報</CardTitle>
      </CardHeader>
      <CardBody>
        <KVRow label="エージェントID">
          <span className="font-mono text-fg-muted">{agent.agent_id}</span>
        </KVRow>
        <KVRow label="表示名">
          <span>{agent.display_name}</span>
        </KVRow>
        <KVRow label="役割">
          <span className="text-fg-muted">{agent.role}</span>
        </KVRow>
        <KVRow label="所有者">
          <span className="text-fg-muted">{agent.owner ?? "—"}</span>
        </KVRow>
        <KVRow label="ワークスペースパス">
          <span className="font-mono text-[11px] text-fg-subtle break-all">
            {agent.workspace_path}
          </span>
        </KVRow>
        <KVRow label="モデル提供元">
          <span className="text-fg-muted">{agent.model_provider}</span>
        </KVRow>
        <KVRow label="モデル名">
          <span className="font-mono text-fg-muted">{agent.model_name}</span>
        </KVRow>
        <KVRow label="ステータス">
          <StatusPill tone={agentStatusTone(agent.status)}>
            {AGENT_STATUS_LABEL[agent.status]}
          </StatusPill>
        </KVRow>
        <KVRow label="フラグ">
          <div className="flex flex-wrap gap-1.5 sm:justify-end">
            <BoolChip value={agent.is_configured} label="設定済み" />
            <BoolChip value={agent.is_on_disk} label="ディスク上" />
            <BoolChip value={!agent.is_stale} label="新鮮" />
          </div>
        </KVRow>
        <KVRow label="最終アクティビティ">
          <span className="text-fg-muted">
            {agent.last_activity_at
              ? formatRelativeTime(agent.last_activity_at)
              : "—"}
          </span>
        </KVRow>
      </CardBody>
    </Card>
  );
}
