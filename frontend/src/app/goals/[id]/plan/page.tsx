"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Route } from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import { EmptyState, PageHeader, PageSubtitle, PageTitle } from "@/components/ui";
import { useFounderHQ } from "@/hooks/useFounderHQ";
import { getGoals, getMissions, ownerLabel, statusTone } from "@/lib/product-state";

export default function GoalPlanPage() {
  const params = useParams<{ id: string }>();
  const { data } = useFounderHQ();
  const goal = getGoals(data).find((item) => item.id === params.id);
  const missions = getMissions(data, params.id);

  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader>
        <div>
          <PageTitle>PM plan</PageTitle>
          <PageSubtitle>
            {goal?.title ?? params.id} · Goal to mission to task contract depth.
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

      <p className="mb-4 text-[11px] text-fg-subtle">
        mock plan only / OpenClaw dispatch not connected
      </p>

      {missions.length === 0 ? (
        <EmptyState
          icon={Route}
          title="No PM plan yet"
          description="This goal does not have missions or task contracts yet."
          className="surface rounded-lg"
        />
      ) : null}

      <div className="space-y-3">
        {missions.map((mission) => (
          <section
            key={mission.id}
            className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-fg">{mission.title}</h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">
                  {mission.outcome}
                </p>
              </div>
              <StatusPill tone={statusTone(mission.state)} dot>
                {mission.state}
              </StatusPill>
            </div>

            <div className="mt-4 divide-y divide-black/[0.07]">
              {mission.plan.map((step, index) => (
                <div
                  key={step.id}
                  className="grid grid-cols-1 gap-2 py-3 first:pt-0 last:pb-0 md:grid-cols-[32px_minmax(0,1fr)_130px_110px]"
                >
                  <span className="font-mono text-[11px] text-fg-subtle">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <p className="text-[13px] font-medium text-fg">{step.title}</p>
                    {step.depends_on && step.depends_on.length > 0 && (
                      <p className="mt-1 text-[11.5px] text-fg-subtle">
                        After {step.depends_on.join(", ")}
                      </p>
                    )}
                  </div>
                  <span className="text-[12.5px] text-fg-muted">{ownerLabel(step.owner)}</span>
                  <StatusPill tone={statusTone(step.state)} dot={step.state === "running"}>
                    {step.state}
                  </StatusPill>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
