"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import { PageHeader, PageSubtitle, PageTitle, Skeleton } from "@/components/ui";
import { useFounderHQ } from "@/hooks/useFounderHQ";
import { deriveDeliverables, getActiveGoal, ownerLabel, statusTone } from "@/lib/product-state";

export default function DeliverablesPage() {
  const { data, isLoading } = useFounderHQ();
  const goal = getActiveGoal(data);
  const deliverables = deriveDeliverables(data, goal?.id);

  if (isLoading && deliverables.length === 0) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4">
        <Skeleton className="h-8 w-48 rounded" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader>
        <div>
          <PageTitle>Deliverables</PageTitle>
          <PageSubtitle>
            Reviewed outputs PM can use for completion reports, launch gates, and human approvals.
          </PageSubtitle>
        </div>
      </PageHeader>

      <div className="space-y-3">
        {deliverables.map((deliverable) => (
          <Link
            key={deliverable.id}
            href={`/goals/${deliverable.goalId}/deliverables`}
            className="surface-2 block rounded-lg p-4 ring-1 ring-black/[0.08] transition-colors hover:bg-black/[0.035] hover:ring-black/[0.14]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[14px] font-semibold text-fg">{deliverable.title}</h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">
                  {deliverable.source}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusPill tone={statusTone(deliverable.status)} dot={false}>
                  {deliverable.status.replace(/_/g, " ")}
                </StatusPill>
                <ArrowRight size={13} className="text-fg-subtle" aria-hidden />
              </div>
            </div>
            <p className="mt-3 text-[12px] text-fg-subtle">
              Owner: {ownerLabel(deliverable.owner)} · Evidence refs: {deliverable.evidenceRefs.length || "pending"}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
