"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import { PageHeader, PageSubtitle, PageTitle } from "@/components/ui";
import { useFounderHQ } from "@/hooks/useFounderHQ";
import {
  assignmentLoadByOwner,
  deriveAssignments,
  getAgents,
  ownerLabel,
  statusLabel,
  statusTone,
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

export default function AgentStatusPage() {
  const params = useParams<{ id: string }>();
  const { data } = useFounderHQ();
  const agent = getAgents(data).find((item) => item.id === params.id);
  const assignments = deriveAssignments(data).filter((item) => item.owner === params.id);
  const load = assignmentLoadByOwner(deriveAssignments(data));

  if (!agent) {
    return (
      <div className="mx-auto w-full max-w-2xl">
        <div className="surface-2 rounded-lg p-5 ring-1 ring-black/[0.08]">
          <h1 className="text-[18px] font-semibold text-fg">エージェントが見つかりません</h1>
          <Link href="/agents" className="mt-4 inline-flex text-[13px] text-fg-muted hover:text-fg">エージェント一覧へ戻る
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader>
        <div>
          <PageTitle>{agent.name}</PageTitle>
          <PageSubtitle>{agent.role}</PageSubtitle>
        </div>
        <Link
          href="/agents"
          className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-fg-muted hover:bg-black/[0.04] hover:text-fg"
        >
          <ArrowLeft size={14} aria-hidden />エージェント
        </Link>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <section className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
          <h2 className="mb-3 text-[15px] font-semibold text-fg">稼働ステータス</h2>
          <div className="space-y-3 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-fg-subtle">稼働可否</span>
              <StatusPill tone={AVAILABILITY_TONE[agent.availability]}>{statusLabel(agent.availability)}</StatusPill>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-fg-subtle">現在の負荷</span>
              <span className="font-medium text-fg">{loadLabel(agent.load)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-fg-subtle">進行中の割り当て</span>
              <span className="font-medium text-fg">{load[agent.id] ?? 0}</span>
            </div>
          </div>
        </section>

        <section className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
          <h2 className="text-[15px] font-semibold text-fg">割り当て済み作業</h2>
          {assignments.length === 0 ? (
            <p className="mt-2 text-[13px] text-fg-muted">PMは{agent.name}に進行中のタスク契約を割り当てていません。
            </p>
          ) : (
            <div className="mt-3 divide-y divide-black/[0.07]">
              {assignments.map((assignment) => (
                <Link
                  key={assignment.id}
                  href={`/assignments/${assignment.id}`}
                  className="flex items-center justify-between gap-3 py-3 text-[13px] transition-colors hover:bg-black/[0.02]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-fg">{assignment.taskTitle}</p>
                    <p className="mt-1 truncate text-[12px] text-fg-subtle">
                      {assignment.missionTitle} · {ownerLabel(assignment.owner)}
                    </p>
                  </div>
                  <StatusPill tone={statusTone(assignment.status)} dot={false}>
                    {statusLabel(assignment.status)}
                  </StatusPill>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
