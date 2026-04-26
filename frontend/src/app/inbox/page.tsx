"use client";

import { Suspense, useState, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useDecideFounderInboxItem, useFounderHQ } from "@/hooks/useFounderHQ";
import { InboxFilters } from "@/components/founder/InboxFilters";
import { InboxList } from "@/components/founder/InboxList";
import { InboxDetail } from "@/components/founder/InboxDetail";
import { Skeleton } from "@/components/ui/Skeleton";
import { pickInitialInboxItem } from "@/lib/inbox-priority";
import { isSameDay } from "@/lib/utils";
import type {
  FounderInboxItemStatus,
  FounderInboxItemType,
  InboxDecisionAction,
} from "@/lib/mock-pm-state";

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
    <div className="flex flex-col h-full min-h-0 p-4 gap-4">
      <div className="flex items-baseline justify-between gap-4 shrink-0">
        <Skeleton className="h-6 w-24 rounded" />
        <Skeleton className="h-4 w-36 rounded" />
      </div>
      <Skeleton className="h-9 w-full rounded" />
      <div className="grid flex-1 min-h-0 grid-cols-1 gap-4 lg:grid-cols-[360px_1fr]">
        <Skeleton className="h-[520px] rounded-xl" />
        <Skeleton className="h-[520px] rounded-xl" />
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
      allItems.map((item) => {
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

  const selectedId = useMemo(() => {
    if (localItems.length === 0) return null;
    if (focusParam && localItems.some((i) => i.id === focusParam)) {
      return focusParam;
    }
    if (manualSelectedId && localItems.some((i) => i.id === manualSelectedId)) {
      return manualSelectedId;
    }
    return pickInitialInboxItem(localItems)?.id ?? null;
  }, [focusParam, localItems, manualSelectedId]);

  const filtered = localItems.filter(
    (item) =>
      (typeFilter === "all" || item.type === typeFilter) &&
      (statusFilter === "all" || item.status === statusFilter),
  );

  const selected = localItems.find((i) => i.id === selectedId) ?? null;

  const { openCount, blockingCount, todayCount } = useMemo(() => {
    const now = new Date();
    let open = 0;
    let blocking = 0;
    let today = 0;
    for (const item of localItems) {
      if (item.status === "open" || item.status === "waiting_on_pm") open++;
      if (item.type === "decision" && item.status === "open") blocking++;
      if (item.due_at && isSameDay(new Date(item.due_at), now)) today++;
    }
    return { openCount: open, blockingCount: blocking, todayCount: today };
  }, [localItems]);

  const handleDecide = useCallback(
    (id: string, selectedOptionId: string | null) => {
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
      const decision = selectedOptionId as InboxDecisionAction | null;
      void decideInboxItem
        .mutateAsync({ id, selectedOptionId: decision })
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
    <div className="flex flex-col h-full min-h-0 p-4 gap-4">
      {/* Header */}
      <div className="flex items-baseline justify-between gap-4 shrink-0">
        <h1 className="text-[18px] font-semibold text-fg">受信箱</h1>
        <p className="text-[12px] text-fg-muted">
          未完了 {openCount}件
          {blockingCount > 0 && (
            <span className="text-amber-300"> · ブロック中 {blockingCount}件</span>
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
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4">
        {/* Left: list */}
        <div className="overflow-y-auto">
          <InboxList
            items={filtered}
            selectedId={selectedId}
            onSelect={handleSelect}
          />
        </div>

        {/* Right: detail — sticky, fixed height, InboxDetail owns internal scroll */}
        <div className="surface-2 rounded-xl ring-1 ring-white/[0.06] overflow-hidden lg:sticky lg:top-4 lg:self-start lg:h-[calc(100vh-8rem)]">
          <InboxDetail item={selected} onDecide={handleDecide} />
        </div>
      </div>
    </div>
  );
}
