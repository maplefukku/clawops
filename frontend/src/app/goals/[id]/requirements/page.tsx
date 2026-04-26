"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ListChecks } from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import { EmptyState, PageHeader, PageSubtitle, PageTitle } from "@/components/ui";
import { useFounderHQ } from "@/hooks/useFounderHQ";
import { getGoals, getRequirements, ownerLabel, statusTone } from "@/lib/product-state";

export default function GoalRequirementsPage() {
  const params = useParams<{ id: string }>();
  const { data } = useFounderHQ();
  const goal = getGoals(data).find((item) => item.id === params.id);
  const requirements = getRequirements(data, params.id);

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader>
        <div>
          <PageTitle>Requirements</PageTitle>
          <PageSubtitle>
            {goal?.title ?? params.id} · PM-generated requirements and verification signals.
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

      {requirements.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No requirements yet"
          description="This goal does not have PMOS requirements yet."
          className="surface rounded-lg"
        />
      ) : (
      <div className="surface-2 overflow-hidden rounded-lg ring-1 ring-black/[0.08]">
        <div className="grid grid-cols-[minmax(0,1.4fr)_140px_140px_110px] gap-3 border-b border-black/[0.08] px-4 py-2.5 text-[11px] uppercase tracking-wider text-fg-subtle">
          <span>Requirement</span>
          <span>Owner</span>
          <span>Verification</span>
          <span>Status</span>
        </div>
        <div className="divide-y divide-black/[0.07]">
          {requirements.map((requirement) => (
            <div
              key={requirement.id}
              className="grid grid-cols-1 gap-2 px-4 py-3 text-[13px] md:grid-cols-[minmax(0,1.4fr)_140px_140px_110px] md:gap-3"
            >
              <div className="min-w-0">
                <p className="font-medium text-fg">{requirement.title}</p>
                <p className="mt-1 text-[12px] text-fg-subtle">
                  {requirement.requirement_type} · level {requirement.abstraction_level}
                </p>
              </div>
              <span className="text-fg-muted">{ownerLabel(requirement.owner)}</span>
              <span className="text-fg-muted">{requirement.verification_method}</span>
              <StatusPill tone={statusTone(requirement.status)} dot={false}>
                {requirement.status}
              </StatusPill>
            </div>
          ))}
        </div>
      </div>
      )}
    </div>
  );
}
