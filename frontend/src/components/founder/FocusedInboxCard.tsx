"use client";

import Link from "next/link";
import { Pin, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { StatusPill } from "@/components/badges/StatusPill";
import { RiskBadge } from "@/components/badges/RiskBadge";
import { INBOX_RISK_TIER } from "@/lib/risk";
import type { FounderInboxItem, FounderInboxItemType, Mission } from "@/lib/mock-pm-state";

const TYPE_LABEL: Record<FounderInboxItemType, string> = {
  approval: "承認",
  decision: "判断",
  review: "レビュー",
  blocked: "ブロック",
  escalation: "エスカレーション",
  human_task: "人間タスク",
  fyi: "FYI",
};

interface FocusedInboxCardProps {
  item: FounderInboxItem;
  blockedMission?: Mission;
  onClear?: () => void;
}

export function FocusedInboxCard({
  item,
  blockedMission,
  onClear,
}: FocusedInboxCardProps) {
  return (
    <Card className="ring-1 ring-amber-500/25">
      <div className="px-4 py-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Pin size={12} className="text-amber-700 shrink-0" />
            <span className="text-[11px] font-medium text-amber-700">
              この会話の対象
            </span>
            <StatusPill tone="warn" dot={false} className="shrink-0">
              {TYPE_LABEL[item.type]}
            </StatusPill>
          </div>
          {onClear && (
            <button
              onClick={onClear}
              className="text-fg-subtle hover:text-fg transition-colors"
              aria-label="ピン留めを解除"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <p className="text-[14px] font-medium text-fg leading-snug">
          {item.title}
        </p>

        {item.pm_recommendation && (
          <p className="text-[12.5px] text-fg-muted leading-relaxed">
            <span className="text-fg-subtle">PM推奨: </span>
            {item.pm_recommendation.summary}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-fg-muted pt-0.5">
          <RiskBadge tier={INBOX_RISK_TIER[item.risk]} showLabel />
          {blockedMission && (
            <span>
              <span className="text-fg-subtle">影響: </span>
              {blockedMission.title}
            </span>
          )}
          <Link
            href={`/inbox?focus=${item.id}`}
            className="ml-auto text-fg-muted hover:text-fg transition-colors"
          >
            Inboxで開く →
          </Link>
        </div>
      </div>
    </Card>
  );
}
