"use client";

import { cn } from "@/lib/utils";
import type { FounderInboxItemStatus, FounderInboxItemType } from "@/lib/mock-pm-state";

type TypeFilterValue = FounderInboxItemType | "all";
type StatusFilterValue = FounderInboxItemStatus | "all";

const TYPE_FILTERS: { label: string; value: TypeFilterValue }[] = [
  { label: "すべて", value: "all" },
  { label: "承認", value: "approval" },
  { label: "判断", value: "decision" },
  { label: "レビュー", value: "review" },
  { label: "ブロック", value: "blocked" },
  { label: "エスカレーション", value: "escalation" },
  { label: "人間タスク", value: "human_task" },
  { label: "参考情報", value: "fyi" },
];

const STATUS_FILTERS: { label: string; value: StatusFilterValue }[] = [
  { label: "全ステータス", value: "all" },
  { label: "未対応", value: "open" },
  { label: "PM待ち", value: "waiting_on_pm" },
  { label: "完了", value: "done" },
  { label: "延期", value: "deferred" },
];

export function InboxFilters({
  type,
  status,
  onTypeChange,
  onStatusChange,
}: {
  type: TypeFilterValue;
  status: StatusFilterValue;
  onTypeChange: (v: TypeFilterValue) => void;
  onStatusChange: (v: StatusFilterValue) => void;
}) {
  const renderButton = <T extends string>(
    filter: { label: string; value: T },
    activeValue: T,
    onChange: (value: T) => void,
  ) => {
    const active = activeValue === filter.value;
    return (
      <button
        key={filter.value}
        onClick={() => onChange(filter.value)}
        className={cn(
          "inline-flex items-center rounded-md px-2.5 py-1 text-[12px] font-medium ring-1 ring-inset transition-all duration-150",
          active
            ? "bg-white text-fg ring-[var(--color-border)]"
            : "bg-transparent text-fg-muted ring-transparent hover:bg-black/[0.04] hover:text-fg",
        )}
      >
        {filter.label}
      </button>
    );
  };

  return (
    <div className="space-y-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-2.5">
      <div className="flex flex-wrap gap-1.5">
        {TYPE_FILTERS.map((f) => renderButton(f, type, onTypeChange))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {STATUS_FILTERS.map((f) => renderButton(f, status, onStatusChange))}
      </div>
    </div>
  );
}
