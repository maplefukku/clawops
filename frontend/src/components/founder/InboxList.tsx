"use client";

import { RelativeTime } from "@/components/ui/RelativeTime";
import { cn } from "@/lib/utils";
import { StatusPill, type StatusTone } from "@/components/badges/StatusPill";
import { RiskBadge } from "@/components/badges/RiskBadge";
import { ConfidenceBadge } from "@/components/badges/ConfidenceBadge";
import type { FounderInboxItem, FounderInboxItemStatus, FounderInboxItemType } from "@/lib/mock-pm-state";
import type { RiskTier } from "@/types/enums";

const TYPE_TONE: Record<FounderInboxItemType, StatusTone> = {
  approval: "danger",
  decision: "warn",
  review: "info",
  blocked: "warn",
  escalation: "danger",
  human_task: "neutral",
  fyi: "muted",
};

const TYPE_LABEL: Record<FounderInboxItemType, string> = {
  approval: "承認",
  decision: "判断",
  review: "レビュー",
  blocked: "ブロック",
  escalation: "エスカレーション",
  human_task: "人間タスク",
  fyi: "参考情報",
};

const STATUS_TONE: Record<FounderInboxItemStatus, StatusTone> = {
  open: "warn",
  waiting_on_pm: "running",
  done: "success",
  deferred: "muted",
};

const STATUS_LABEL: Record<FounderInboxItemStatus, string> = {
  open: "未対応",
  waiting_on_pm: "PM待ち",
  done: "完了",
  deferred: "延期",
};

const RISK_MAP: Record<"low" | "medium" | "high", RiskTier> = {
  low: "green",
  medium: "yellow",
  high: "red",
};

export function InboxList({
  items,
  selectedId,
  onSelect,
}: {
  items: FounderInboxItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (items.length === 0) {
    return (
      <p className="text-[12px] text-fg-muted px-3 py-6 text-center">
        今あなたが決めることはありません。PM が進めています。
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {items.map((item) => {
        const selected = item.id === selectedId;
        return (
          <button
            key={item.id}
            onClick={() => onSelect(item.id)}
            className={cn(
              "surface w-full rounded-lg p-3 text-left transition-colors duration-150",
              selected
                ? "border-[var(--color-border-strong)] bg-black/[0.04]"
                : "hover:border-[var(--color-border-strong)] hover:bg-black/[0.02]",
            )}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <StatusPill tone={TYPE_TONE[item.type]} dot={false} className="shrink-0">
                {TYPE_LABEL[item.type]}
              </StatusPill>
              <StatusPill tone={STATUS_TONE[item.status]} dot={false} className="shrink-0">
                {STATUS_LABEL[item.status]}
              </StatusPill>
            </div>
            <p className="font-medium text-[13px] text-fg leading-snug mb-1.5">
              {item.title}
            </p>
            <p className="line-clamp-2 text-[11.5px] leading-relaxed text-fg-muted mb-2">
              {item.why_human_needed}
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              {item.due_at && (
                <span className="text-[11px] text-fg-muted">
                  期限 <RelativeTime iso={item.due_at} fallback="—" />
                </span>
              )}
              <RiskBadge tier={RISK_MAP[item.risk]} showLabel={false} />
              <ConfidenceBadge level={item.confidence} showLabel={false} />
            </div>
          </button>
        );
      })}
    </div>
  );
}
