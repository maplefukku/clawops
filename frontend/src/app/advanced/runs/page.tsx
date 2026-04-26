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
      ["running", "running"],
      ["blocked", "blocked"],
      ["succeeded", "succeeded"],
      ["failed", "failed"],
      ["cancelled", "cancelled"],
    ] as [RunStatus, string][]
  )
    .filter(([s]) => counts[s])
    .map(([s, label]) => `${counts[s]} ${label}`);
  return [`${total} run${total !== 1 ? "s" : ""}`, ...parts].join(" · ");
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
          <PageTitle>Runs</PageTitle>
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
              title="Failed to load runs"
              description="Could not fetch run data from the API."
            />
          )}
          {!isLoading && !isError && <RunsTable runs={filtered} />}
        </CardBody>
      </Card>
    </div>
  );
}
