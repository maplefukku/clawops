"use client";

import { useState, useMemo } from "react";
import { useRuns } from "@/hooks/useRuns";
import { PageHeader, PageTitle, PageSubtitle } from "@/components/ui/Heading";
import { Card, CardBody } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Activity } from "lucide-react";
import { RunsTable } from "@/components/runs/RunsTable";
import { StatusFilter } from "@/components/runs/StatusFilter";
import type { FilterOption } from "@/components/runs/StatusFilter";
import type { RunStatus } from "@/types/entities";

function buildSubtitle(runs: { status: RunStatus }[]): string {
  const total = runs.length;
  const counts: Partial<Record<RunStatus, number>> = {};
  for (const r of runs) {
    counts[r.status] = (counts[r.status] ?? 0) + 1;
  }
  const parts = (
    [
      ["running", "実行中"],
      ["blocked", "ブロック中"],
      ["succeeded", "成功"],
      ["failed", "失敗"],
      ["cancelled", "キャンセル済み"],
    ] as [RunStatus, string][]
  )
    .filter(([s]) => counts[s])
    .map(([s, label]) => `${counts[s]} ${label}`);
  return [`${total}件の実行`, ...parts].join(" · ");
}

export default function RunsPage() {
  const { data: runs, isLoading, isError } = useRuns();
  const [filter, setFilter] = useState<FilterOption>("all");

  const filtered = useMemo(() => {
    if (!runs) return [];
    if (filter === "all") return runs;
    return runs.filter((r) => r.status === filter);
  }, [runs, filter]);

  return (
    <div>
      <PageHeader>
        <div>
          <PageTitle>実行履歴</PageTitle>
          {runs && (
            <PageSubtitle>{buildSubtitle(runs)}</PageSubtitle>
          )}
          {isLoading && (
            <div className="mt-2">
              <Skeleton className="h-3.5 w-64 rounded" />
            </div>
          )}
        </div>
      </PageHeader>

      <div className="mb-4">
        <StatusFilter value={filter} onChange={setFilter} />
      </div>

      <Card>
        <CardBody className="!px-4 !py-0">
          {isLoading && (
            <div className="space-y-3 py-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-md" />
              ))}
            </div>
          )}
          {isError && (
            <EmptyState
              icon={Activity}
              title="実行履歴の読み込みに失敗しました"
              description="APIから実行データを取得できませんでした。"
            />
          )}
          {!isLoading && !isError && <RunsTable runs={filtered} />}
        </CardBody>
      </Card>
    </div>
  );
}
