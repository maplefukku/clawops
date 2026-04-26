"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ListChecks } from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import { EmptyState, PageHeader, PageSubtitle, PageTitle } from "@/components/ui";
import { useFounderHQ } from "@/hooks/useFounderHQ";
import { getGoals, getRequirements, ownerLabel, statusLabel, statusTone } from "@/lib/product-state";

const REQUIREMENT_TYPE_LABEL: Record<string, string> = {
  vision: "ビジョン",
  principle: "原則",
  strategy: "戦略",
  outcome: "成果",
  functional: "機能",
  non_functional: "非機能",
  quality: "品質",
  constraint: "制約",
  research_question: "リサーチ課題",
  assumption: "仮説",
  open_question: "未解決の問い",
};

const VERIFICATION_METHOD_LABEL: Record<string, string> = {
  human_acceptance: "人間の受け入れ確認",
  pm_review: "PMレビュー",
  automated_test: "自動テスト",
  quality_gate: "品質ゲート",
  scenario_eval: "シナリオ評価",
  evidence_review: "根拠レビュー",
  production_observation: "本番観察",
};

function requirementTypeLabel(type: string): string {
  return REQUIREMENT_TYPE_LABEL[type] ?? type;
}

function verificationMethodLabel(method: string): string {
  return VERIFICATION_METHOD_LABEL[method] ?? method;
}

export default function GoalRequirementsPage() {
  const params = useParams<{ id: string }>();
  const { data } = useFounderHQ();
  const goal = getGoals(data).find((item) => item.id === params.id);
  const requirements = getRequirements(data, params.id);

  return (
    <div className="mx-auto w-full max-w-5xl">
      <PageHeader>
        <div>
          <PageTitle>要件</PageTitle>
          <PageSubtitle>
            {goal?.title ?? params.id}· PMが生成した要件と検証シグナル。
          </PageSubtitle>
        </div>
        <Link
          href={`/goals/${params.id}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-fg-muted hover:bg-black/[0.04] hover:text-fg"
        >
          <ArrowLeft size={14} aria-hidden />目標
        </Link>
      </PageHeader>

      {requirements.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="要件はまだありません"
          description="この目標にはPMOS要件がまだありません。"
          className="surface rounded-lg"
        />
      ) : (
      <div className="surface-2 overflow-hidden rounded-lg ring-1 ring-black/[0.08]">
        <div className="grid grid-cols-[minmax(0,1.4fr)_140px_140px_110px] gap-3 border-b border-black/[0.08] px-4 py-2.5 text-[11px] uppercase tracking-wider text-fg-subtle">
          <span>要件</span>
          <span>所有者</span>
          <span>検証</span>
          <span>ステータス</span>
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
                  {requirementTypeLabel(requirement.requirement_type)}· レベル {requirement.abstraction_level}
                </p>
              </div>
              <span className="text-fg-muted">{ownerLabel(requirement.owner)}</span>
              <span className="text-fg-muted">{verificationMethodLabel(requirement.verification_method)}</span>
              <StatusPill tone={statusTone(requirement.status)} dot={false}>
                {statusLabel(requirement.status)}
              </StatusPill>
            </div>
          ))}
        </div>
      </div>
      )}
    </div>
  );
}
