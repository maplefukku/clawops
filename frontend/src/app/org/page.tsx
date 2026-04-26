"use client";

import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import { PageHeader, PageSubtitle, PageTitle } from "@/components/ui";
import { useFounderHQ } from "@/hooks/useFounderHQ";
import {
  assignmentLoadByOwner,
  deriveAssignments,
  getAgents,
  ownerLabel,
} from "@/lib/product-state";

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

export default function OrgPage() {
  const { data } = useFounderHQ();
  const assignments = deriveAssignments(data);
  const agents = getAgents(data);
  const load = assignmentLoadByOwner(assignments);
  const blocked = assignments.filter(
    (assignment) => assignment.status === "blocked" || assignment.status === "waiting_on_human",
  ).length;
  const reviewQueue = assignments.filter((assignment) => assignment.reviewRequired).length;

  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader>
        <div>
          <PageTitle>組織</PageTitle>
          <PageSubtitle>PM/OMが負荷、レビューの詰まり、委任準備、サブPMの成長を見守ります。
          </PageSubtitle>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <section className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
          <div className="flex items-center gap-2">
            <Building2 size={15} className="text-fg-subtle" aria-hidden />
            <h2 className="text-[15px] font-semibold text-fg">組織ヘルス</h2>
          </div>
          <div className="mt-4 space-y-3 text-[13px]">
            <HealthRow label="状態" value={<StatusPill tone={blocked > 0 ? "warn" : "success"}>{blocked > 0 ? "負荷高め" : "正常"}</StatusPill>} />
            <HealthRow label="停止中の作業" value={String(blocked)} />
            <HealthRow label="レビューキュー" value={String(reviewQueue)} />
            <HealthRow label="人間への割り込み負荷" value={blocked > 0 ? "集中対応" : "低"} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/org/health" className="inline-flex h-8 items-center rounded-md bg-black/[0.04] px-3 text-[12px] font-medium text-fg-muted ring-1 ring-inset ring-black/[0.10] hover:bg-black/[0.06] hover:text-fg">ヘルス詳細
            </Link>
            <Link href="/org/delegation" className="inline-flex h-8 items-center rounded-md px-3 text-[12px] font-medium text-fg-muted hover:bg-black/[0.04] hover:text-fg">委任
            </Link>
          </div>
        </section>

        <section className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold text-fg">参加者の負荷</h2>
            <Link href="/agents" className="inline-flex items-center gap-1 text-[12px] font-medium text-fg-muted hover:text-fg">エージェント
              <ArrowRight size={12} aria-hidden />
            </Link>
          </div>
          <div className="divide-y divide-black/[0.07]">
            {agents.map((agent) => (
              <div key={agent.id} className="grid grid-cols-1 gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_100px_120px]">
                <div className="min-w-0">
                  <p className="font-medium text-fg">{agent.name}</p>
                  <p className="mt-1 truncate text-[12px] text-fg-subtle">{agent.role}</p>
                </div>
                <span className="text-[12.5px] text-fg-muted">{load[agent.id] ?? 0}件稼働中</span>
                <StatusPill tone={agent.load === "high" ? "warn" : agent.load === "idle" ? "muted" : "running"} dot={false}>
                  {loadLabel(agent.load)}
                </StatusPill>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-4 surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
        <h2 className="text-[15px] font-semibold text-fg">OM推奨</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-fg-muted">有料ベータ目標の所有権はルートPMに残します。料金判断でリリースQAが解除され、レビュー量が増えた後にだけ、限定的なQAサブPM境界を準備します。
        </p>
        <p className="mt-2 text-[12px] text-fg-subtle">
          候補: {ownerLabel("clawops-qa")} · 許可操作はQAタスク作成、QA割り当て、修正依頼、ルートPMへのエスカレーションです。
        </p>
      </section>
    </div>
  );
}

function HealthRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-fg-subtle">{label}</span>
      <span className="font-medium text-fg">{value}</span>
    </div>
  );
}
