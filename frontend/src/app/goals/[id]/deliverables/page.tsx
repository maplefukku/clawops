"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, PackageCheck } from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import { EmptyState, PageHeader, PageSubtitle, PageTitle } from "@/components/ui";
import { useFounderHQ } from "@/hooks/useFounderHQ";
import { deriveDeliverables, getGoals, ownerLabel, statusLabel, statusTone } from "@/lib/product-state";

export default function GoalDeliverablesPage() {
  const params = useParams<{ id: string }>();
  const { data } = useFounderHQ();
  const goal = getGoals(data).find((item) => item.id === params.id);
  const deliverables = deriveDeliverables(data, params.id);

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader>
        <div>
          <PageTitle>目標の成果物</PageTitle>
          <PageSubtitle>
            {goal?.title ?? params.id}· 品質ゲートと根拠に紐づく出力パケット。
          </PageSubtitle>
        </div>
        <Link
          href={`/goals/${params.id}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-fg-muted hover:bg-black/[0.04] hover:text-fg"
        >
          <ArrowLeft size={14} aria-hidden />目標
        </Link>
      </PageHeader>

      {deliverables.length === 0 ? (
        <EmptyState
          icon={PackageCheck}
          title="成果物はまだありません"
          description="この目標には、成果物または要件から導出された出力がまだありません。"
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
                {statusLabel(deliverable.status)}
              </StatusPill>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[12px] text-fg-muted">
              <span>所有者: {ownerLabel(deliverable.owner)}</span>
              <span>根拠: {deliverable.evidenceRefs.length || "PM待ち"}</span>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
