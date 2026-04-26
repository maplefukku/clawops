"use client";

import Link from "next/link";
import { ArrowRight, Bot } from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import { PageHeader, PageSubtitle, PageTitle, Skeleton } from "@/components/ui";
import { useFounderHQ } from "@/hooks/useFounderHQ";
import {
  assignmentLoadByOwner,
  deriveAssignments,
  getAgents,
  ownerLabel,
  statusLabel,
} from "@/lib/product-state";

const AVAILABILITY_TONE = {
  available: "success",
  running: "running",
  blocked: "warn",
  waiting: "warn",
  offline: "danger",
} as const;

const LOAD_LABEL: Record<string, string> = {
  idle: "待機中",
  low: "低",
  medium: "中",
  high: "高",
  busy: "稼働中",
  overloaded: "過負荷",
};

function loadLabel(loadValue: string): string {
  return LOAD_LABEL[loadValue] ?? loadValue;
}

export default function ProductAgentsPage() {
  const { data, isLoading } = useFounderHQ();
  const agents = getAgents(data);
  const load = assignmentLoadByOwner(deriveAssignments(data));

  if (isLoading && agents.length === 0) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-4">
        <Skeleton className="h-8 w-48 rounded" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader>
        <div>
          <PageTitle>エージェント</PageTitle>
          <PageSubtitle>プロダクト向けの名簿です。能力、割り当て負荷、稼働状況、PMが次に委任すべき先を示します。
          </PageSubtitle>
        </div>
        <Link
          href="/advanced/agents"
          className="inline-flex h-9 items-center rounded-md px-3 text-[13px] font-medium text-fg-subtle hover:bg-black/[0.04] hover:text-fg-muted"
        >詳細エージェント
        </Link>
      </PageHeader>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {agents.map((agent) => (
          <Link
            key={agent.id}
            href={`/agents/${agent.id}/status`}
            className="surface-2 block rounded-lg p-4 ring-1 ring-black/[0.08] transition-colors hover:bg-black/[0.035] hover:ring-black/[0.14]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="mb-2 flex items-center gap-2">
                  <Bot size={15} className="text-fg-subtle" aria-hidden />
                  <h2 className="text-[15px] font-semibold text-fg">{agent.name}</h2>
                </div>
                <p className="text-[12.5px] leading-relaxed text-fg-muted">{agent.role}</p>
              </div>
              <ArrowRight size={14} className="shrink-0 text-fg-subtle" aria-hidden />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatusPill tone={AVAILABILITY_TONE[agent.availability]} dot>
                {statusLabel(agent.availability)}
              </StatusPill>
              <span className="text-[12px] text-fg-muted">
                進行中の割り当て {load[agent.id] ?? 0}件
              </span>
              <span className="text-[12px] text-fg-muted">負荷: {loadLabel(agent.load)}</span>
            </div>
            {agent.current_task && (
              <p className="mt-3 text-[12.5px] leading-relaxed text-fg-subtle">現在: {agent.current_task}
              </p>
            )}
          </Link>
        ))}

        <div className="rounded-lg border border-dashed border-black/[0.14] p-4">
          <h2 className="text-[15px] font-semibold text-fg">サブPMの成長</h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-fg-muted">レビュー滞留、ミッション数、領域の反復が委任を正当化する場合、PMは限定的なサブPMを提案できます。
          </p>
          <p className="mt-3 text-[12px] text-fg-subtle">候補シグナル: {ownerLabel("clawops-qa")}低負荷でレビュー作業を持っています。
          </p>
        </div>
      </div>
    </div>
  );
}
