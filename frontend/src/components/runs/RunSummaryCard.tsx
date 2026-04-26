import { cn, formatDuration } from "@/lib/utils";
import { StatusPill } from "@/components/badges/StatusPill";
import { RiskBadge } from "@/components/badges/RiskBadge";
import { ConfidenceBadge } from "@/components/badges/ConfidenceBadge";
import { Card, CardBody } from "@/components/ui/Card";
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

interface KVItem {
  label: string;
  value: React.ReactNode;
}

function KVCell({ label, value }: KVItem) {
  return (
    <div className="flex flex-col gap-1 min-w-0">
      <span className="text-[10.5px] font-medium text-fg-subtle uppercase tracking-wider">
        {label}
      </span>
      <div className="text-[13px]">{value}</div>
    </div>
  );
}

export function RunSummaryCard({ run }: { run: Run }) {
  return (
    <Card className="mb-6">
      <CardBody>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-4 pb-4 border-b border-black/[0.08]">
          <KVCell
            label="ステータス"
            value={<StatusPill tone={statusTone(run.status)}>{RUN_STATUS_LABEL[run.status]}</StatusPill>}
          />
          <KVCell label="リスク" value={<RiskBadge tier={run.risk_tier} />} />
          <KVCell
            label="所要時間"
            value={
              <span className="font-mono tabular-nums text-fg-muted">
                {run.duration_ms !== null ? formatDuration(run.duration_ms) : "—"}
              </span>
            }
          />
          <KVCell
            label="コスト"
            value={
              <span className="font-mono tabular-nums text-fg-muted">
                {formatCost(run.cost_usd)}
              </span>
            }
          />
          <KVCell
            label="信頼度"
            value={<ConfidenceBadge level={run.correlation_confidence} />}
          />
        </div>

        <div className="mt-4 space-y-1.5">
          <MonoIdLine label="タスクID" value={run.task_id} />
          <MonoIdLine label="セッションID" value={run.session_id} />
          <MonoIdLine label="トレースID" value={run.trace_id} />
        </div>
      </CardBody>
    </Card>
  );
}

function MonoIdLine({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10.5px] font-medium text-fg-subtle uppercase tracking-wider w-20 shrink-0">
        {label}
      </span>
      <span
        className={cn(
          "font-mono text-[11.5px] tracking-tight",
          value ? "text-fg-muted" : "text-fg-subtle",
        )}
      >
        {value ?? "—"}
      </span>
    </div>
  );
}
