import { cn, formatRelativeTime } from "@/lib/utils";
import { StatusPill } from "@/components/badges/StatusPill";
import { RiskBadge } from "@/components/badges/RiskBadge";
import { PolicyBadge } from "@/components/badges/PolicyBadge";
import { EvidenceCount } from "@/components/badges/EvidenceCount";
import { EmptyState } from "@/components/ui/EmptyState";
import { Clock } from "lucide-react";
import type { Event } from "@/types/entities";
import type { StatusTone } from "@/components/badges/StatusPill";

const RISK_DOT: Record<string, string> = {
  green: "bg-[var(--color-risk-green)]",
  yellow: "bg-[var(--color-risk-yellow)]",
  orange: "bg-[var(--color-risk-orange)]",
  red: "bg-[var(--color-risk-red)]",
  black: "bg-[var(--color-risk-black)] ring-1 ring-red-500/40",
};

function eventTone(status: Event["status"]): StatusTone {
  if (status === "ok") return "success";
  if (status === "warn") return "warn";
  if (status === "error") return "danger";
  if (status === "blocked") return "danger";
  return "info";
}

const EVENT_TYPE_LABEL: Record<Event["event_type"], string> = {
  info: "情報",
  model_call: "モデル呼び出し",
  tool_call: "ツール呼び出し",
  policy_check: "ポリシー確認",
  approval_request: "承認リクエスト",
  approval_decided: "承認判断",
  side_effect: "副作用",
  artifact_created: "成果物作成",
  snapshot_taken: "スナップショット作成",
  error: "エラー",
};

const REDACTION_LABEL: Record<string, string> = {
  clean: "秘匿なし",
  redacted: "秘匿済み",
  denied: "拒否",
};

interface TimelineListProps {
  events: Event[];
}

export function TimelineList({ events }: TimelineListProps) {
  if (events.length === 0) {
    return (
      <EmptyState
        icon={Clock}
        title="イベントはありません"
        description="この実行にはタイムラインイベントが記録されていません。"
      />
    );
  }

  return (
    <div className="relative">
      <div
        className="absolute left-[15px] top-4 bottom-4 w-px bg-black/[0.07]"
        aria-hidden="true"
      />
      <div className="space-y-3">
        {events.map((event) => (
          <div key={event.event_id} className="flex gap-4">
            <div className="relative flex flex-col items-center shrink-0 w-8">
              <span
                className={cn(
                  "size-2 rounded-full mt-3.5 z-10 ring-2 ring-[var(--color-bg)]",
                  RISK_DOT[event.risk_tier] ?? "bg-zinc-500",
                )}
              />
            </div>
            <div className="flex-1 min-w-0 pb-3">
              <div className="surface-2 rounded-md p-3 hairline">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <StatusPill tone={eventTone(event.status)} dot={false}>
                    {EVENT_TYPE_LABEL[event.event_type] ?? event.event_type}
                  </StatusPill>
                  <span className="font-mono text-[11.5px] text-fg tracking-tight">
                    {event.action_name}
                  </span>
                  <span className="ml-auto font-mono text-[11px] text-fg-subtle whitespace-nowrap shrink-0">
                    {formatRelativeTime(event.occurred_at)}
                  </span>
                </div>
                <p className="text-[12.5px] text-fg-muted leading-relaxed">{event.summary}</p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  {event.policy_decision && (
                    <PolicyBadge decision={event.policy_decision} />
                  )}
                  {event.risk_tier !== "green" && (
                    <RiskBadge tier={event.risk_tier} />
                  )}
                  <EvidenceCount count={event.evidence_count} />
                  {event.redaction_status !== "clean" && (
                    <StatusPill tone="warn" dot={false}>
                      {REDACTION_LABEL[event.redaction_status] ?? event.redaction_status}
                    </StatusPill>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
