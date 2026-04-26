"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, PackageCheck } from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import { EmptyState, PageHeader, PageSubtitle, PageTitle } from "@/components/ui";
import { useFounderHQ } from "@/hooks/useFounderHQ";
import { deriveDeliverables, getGoals, ownerLabel, statusTone } from "@/lib/product-state";

export default function GoalDeliverablesPage() {
  const params = useParams<{ id: string }>();
  const { data } = useFounderHQ();
  const goal = getGoals(data).find((item) => item.id === params.id);
  const deliverables = deriveDeliverables(data, params.id);

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader>
        <div>
          <PageTitle>Goal deliverables</PageTitle>
          <PageSubtitle>
            {goal?.title ?? params.id} · Output packets tied to quality gates and evidence.
          </PageSubtitle>
        </div>
        <Link
          href={`/goals/${params.id}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-fg-muted hover:bg-black/[0.04] hover:text-fg"
        >
          <ArrowLeft size={14} aria-hidden />
          Goal
        </Link>
      </PageHeader>

      {deliverables.length === 0 ? (
        <EmptyState
          icon={PackageCheck}
          title="No deliverables yet"
          description="This goal does not have deliverables or requirement-derived outputs yet."
          className="surface rounded-lg"
        />
      ) : null}

      <div className="grid grid-cols-1 gap-3">
        {deliverables.map((deliverable) => (
          <section
            key={deliverable.id}
            className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[14px] font-semibold text-fg">{deliverable.title}</h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">
                  {deliverable.source}
                </p>
              </div>
              <StatusPill tone={statusTone(deliverable.status)} dot={false}>
                {deliverable.status.replace(/_/g, " ")}
              </StatusPill>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[12px] text-fg-muted">
              <span>Owner: {ownerLabel(deliverable.owner)}</span>
              <span>Evidence: {deliverable.evidenceRefs.length || "PM pending"}</span>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
