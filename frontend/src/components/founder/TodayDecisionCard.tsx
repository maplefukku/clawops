"use client";

import Link from "next/link";
import { isSameDay } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import type {
  FounderInboxItem,
  InboxDecisionAction,
  Mission,
} from "@/lib/mock-pm-state";

function formatDueClock(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(now.getDate() + 1);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  if (isSameDay(d, now)) return `今日 ${hh}:${mm}`;
  if (isSameDay(d, tomorrowDate)) return `明日 ${hh}:${mm}`;
  return `${d.getMonth() + 1}/${d.getDate()} ${hh}:${mm}`;
}

interface TodayDecisionCardProps {
  item: FounderInboxItem;
  blockedMission?: Mission;
  pending?: boolean;
  onDecide?: (selectedOptionId: InboxDecisionAction | null) => void;
  onLater?: () => void;
}

export function TodayDecisionCard({
  item,
  blockedMission,
  pending,
  onDecide,
  onLater,
}: TodayDecisionCardProps) {
  const recommended = item.pm_recommendation;
  const recommendedOption = item.options.find(
    (option) => option.id === recommended?.option_id,
  );
  const primaryLabel =
    recommendedOption?.id === "approve_once"
      ? "承認"
      : recommendedOption?.label ?? "判断する";

  return (
    <section className="space-y-4 rounded-lg border border-black/[0.08] bg-white px-4 py-4 sm:px-5 sm:py-5">
      <div className="flex gap-4">
        <div className="grid size-12 shrink-0 place-items-center rounded-full bg-amber-50 ring-1 ring-amber-100">
          <span className="size-3 rounded-full bg-amber-600" aria-hidden />
        </div>
        <div className="min-w-0 space-y-2">
          <p className="text-[12px] font-medium text-fg-subtle">今日</p>
          <h2 className="text-[22px] font-semibold leading-tight text-fg sm:text-[24px]">
            {item.title}
          </h2>
          <p className="max-w-2xl text-[14px] leading-relaxed text-fg-muted">
            {item.why_human_needed}
          </p>
        </div>
      </div>

      {recommended && (
        <div className="space-y-1 border-l border-black/[0.12] pl-3">
          <p className="text-[12px] font-medium text-fg-subtle">PM推奨</p>
          <p className="text-[14px] leading-relaxed text-fg">{recommended.summary}</p>
          <p className="text-[12.5px] leading-relaxed text-fg-muted">
            {recommended.rationale}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[12px] text-fg-muted">
        {blockedMission && <span>停止中: {blockedMission.title}</span>}
        {item.due_at && <span>期限: {formatDueClock(item.due_at)}</span>}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button
          type="button"
          variant="primary"
          size="md"
          loading={pending}
          onClick={() => onDecide?.(recommended?.option_id ?? null)}
          className="w-full sm:w-auto"
        >
          {primaryLabel}
        </Button>
        <Link
          href={`/pm?focus=${item.id}`}
          className="inline-flex h-9 w-full items-center justify-center rounded-md border border-[var(--color-border)] bg-white px-3 text-[13px] font-medium text-fg transition-colors hover:bg-black/[0.04] sm:w-auto"
        >
          PMに聞く
        </Link>
        <button
          type="button"
          onClick={onLater}
          className="inline-flex h-9 w-full items-center justify-center rounded-md px-3 text-[13px] font-medium text-fg-muted transition-colors hover:bg-black/[0.04] hover:text-fg sm:w-auto"
        >
          あとで
        </button>
      </div>
    </section>
  );
}
