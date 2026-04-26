"use client";

import { Suspense, useState, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useDecideFounderInboxItem, useFounderHQ } from "@/hooks/useFounderHQ";
import { InboxFilters } from "@/components/founder/InboxFilters";
import { InboxList } from "@/components/founder/InboxList";
import { InboxDetail } from "@/components/founder/InboxDetail";
import { Skeleton } from "@/components/ui/Skeleton";
import { pickInitialInboxItem, sortInboxItemsByPriority } from "@/lib/inbox-priority";
import { isSameDay } from "@/lib/utils";
import type { FounderInboxItemStatus, FounderInboxItemType, InboxDecisionAction } from "@/lib/mock-pm-state";

type TypeFilterValue = FounderInboxItemType | "all";
type StatusFilterValue = FounderInboxItemStatus | "all";

export default function InboxPage() {
  return (
    <Suspense fallback={<InboxPageLoading />}>
      <InboxPageInner />
    </Suspense>
  );
}

function InboxPageLoading() {
  return (
    <div className="flex min-h-0 flex-col gap-4">
      <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <Skeleton className="h-6 w-24 rounded" />
        <Skeleton className="h-4 w-36 rounded" />
      </div>
      <Skeleton className="h-9 w-full rounded" />
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]">
        <Skeleton className="h-[520px] rounded-lg" />
        <Skeleton className="h-[520px] rounded-lg" />
      </div>
    </div>
  );
}

function InboxPageInner() {
  const searchParams = useSearchParams();
  const { data, isLoading } = useFounderHQ();
  const decideInboxItem = useDecideFounderInboxItem();
  const allItems = useMemo(() => data?.inbox ?? [], [data?.inbox]);

  const [typeFilter, setTypeFilter] = useState<TypeFilterValue>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("all");
  const [optimisticDoneAt, setOptimisticDoneAt] = useState<Record<string, string>>({});

  const focusParam = searchParams.get("focus");
  const [manualSelectedId, setManualSelectedId] = useState<string | null>(null);

  const localItems = useMemo(
    () =>
      sortInboxItemsByPriority(allItems).map((item) => {
        const decidedAt = optimisticDoneAt[item.id];
        if (!decidedAt) return item;
        return {
          ...item,
          status: "done" as const,
          decided_at: decidedAt,
        };
      }),
    [allItems, optimisticDoneAt],
  );

  const filtered = useMemo(
    () =>
      localItems.filter((item) => {
        if (typeFilter !== "all" && item.type !== typeFilter) return false;
        if (statusFilter !== "all" && item.status !== statusFilter) return false;
        return true;
      }),
    [localItems, statusFilter, typeFilter],
  );

  const selectedId = useMemo(() => {
    if (filtered.length === 0) return null;
    if (focusParam && filtered.some((i) => i.id === focusParam)) {
      return focusParam;
    }
    if (manualSelectedId && filtered.some((i) => i.id === manualSelectedId)) {
      return manualSelectedId;
    }
    return pickInitialInboxItem(filtered)?.id ?? null;
  }, [filtered, focusParam, manualSelectedId]);

  const selected = localItems.find((i) => i.id === selectedId) ?? null;

  const { openCount, blockingCount, todayCount } = useMemo(() => {
    const now = new Date();
    let open = 0;
    let blocking = 0;
    let today = 0;
    for (const item of localItems) {
      if (item.status === "open" || item.status === "waiting_on_pm") open++;
      if (
        item.status === "open" &&
        (item.type === "approval" || item.type === "decision" || item.type === "blocked" || item.type === "escalation")
      ) {
        blocking++;
      }
      if (item.due_at && isSameDay(new Date(item.due_at), now)) today++;
    }
    return { openCount: open, blockingCount: blocking, todayCount: today };
  }, [localItems]);

  const handleDecide = useCallback(
    (id: string, selectedOptionId: InboxDecisionAction | null) => {
      const decidedAt = new Date().toISOString();
      const updated = localItems.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "done" as const,
              decided_at: decidedAt,
            }
          : item,
      );
      setOptimisticDoneAt((current) => ({ ...current, [id]: decidedAt }));
      const next = pickInitialInboxItem(updated.filter((i) => i.id !== id));
      setManualSelectedId(next?.id ?? null);
      void decideInboxItem
        .mutateAsync({ id, selectedOptionId })
        .catch(() =>
          setOptimisticDoneAt((current) => {
            const nextOptimistic = { ...current };
            delete nextOptimistic[id];
            return nextOptimistic;
          }),
        );
    },
    [decideInboxItem, localItems],
  );

  const handleSelect = useCallback((id: string) => {
    setManualSelectedId(id);
  }, []);

  if (isLoading && localItems.length === 0) return <InboxPageLoading />;

  return (
    <div className="flex min-h-[calc(100dvh-9rem)] flex-col gap-4">
      {/* Header */}
      <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h1 className="text-[20px] font-semibold text-fg">Inbox</h1>
        <p className="text-[12px] text-fg-muted">
          未完了 {openCount}件
          {blockingCount > 0 && (
            <span className="text-amber-700"> · ブロック中 {blockingCount}件</span>
          )}
          {todayCount > 0 && ` · 今日 ${todayCount}件`}
        </p>
      </div>

      {/* Filters */}
      <div className="shrink-0">
        <InboxFilters
          type={typeFilter}
          status={statusFilter}
          onTypeChange={setTypeFilter}
          onStatusChange={setStatusFilter}
        />
      </div>

      {/* Master-detail grid */}
      <div className="grid flex-1 grid-cols-1 gap-4 lg:min-h-0 lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]">
        {/* Left: list */}
        <div className="max-h-[42dvh] overflow-y-auto pr-1 lg:max-h-none">
          <InboxList
            items={filtered}
            selectedId={selectedId}
            onSelect={handleSelect}
          />
        </div>

        {/* Right: detail — sticky, fixed height, InboxDetail owns internal scroll */}
        <div className="surface min-h-[520px] overflow-hidden rounded-lg lg:sticky lg:top-4 lg:h-[calc(100dvh-8rem)] lg:min-h-0 lg:self-start">
          <InboxDetail item={selected} onDecide={handleDecide} />
        </div>
      </div>
    </div>
  );
}
