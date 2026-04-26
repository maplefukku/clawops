"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ListChecks,
  PackageCheck,
  Route,
  Sparkles,
} from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  EmptyState,
  PageActions,
  PageHeader,
  PageSubtitle,
  PageTitle,
} from "@/components/ui";
import { useFounderHQ, usePlanPMGoal } from "@/hooks/useFounderHQ";
import {
  deriveAssignments,
  deriveDeliverables,
  getGoals,
  getMissions,
  getRequirements,
  statusLabel,
  statusTone,
} from "@/lib/product-state";

const DETAIL_LINKS = [
  {
    href: "requirements",
    label: "要件",
    description: "PMが生成した要件ツリーと検証シグナル。",
    icon: ListChecks,
  },
  {
    href: "plan",
    label: "計画",
    description: "目標からミッション、タスク契約までの実行深度。",
    icon: Route,
  },
  {
    href: "deliverables",
    label: "成果物",
    description: "品質ゲートと根拠に紐づく出力パケット。",
    icon: PackageCheck,
  },
] as const;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
}

export default function GoalDetailPage() {
  const params = useParams<{ id: string }>();
  const { data } = useFounderHQ();
  const planGoal = usePlanPMGoal();
  const goal = getGoals(data).find((item) => item.id === params.id);
  const missions = getMissions(data, params.id);
  const requirements = getRequirements(data, params.id);
  const assignments = deriveAssignments(data, params.id);
  const deliverables = deriveDeliverables(data, params.id);

  if (!goal) {
    return (
      <EmptyState
        title="目標が見つかりません"
        description="この目標は現在のPM状態に存在しません。"
        action={
          <Link
            href="/goals"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-white px-3 text-[12px] font-medium text-fg hover:bg-black/[0.04]"
          >
            <ArrowLeft size={14} aria-hidden />目標
          </Link>
        }
      />
    );
  }

  const completedAssignments = assignments.filter(
    (assignment) => assignment.status === "done",
  ).length;
  const progress =
    assignments.length === 0
      ? 0
      : Math.round((completedAssignments / assignments.length) * 100);
  const planWarnings = planGoal.data?.meta.warnings ?? [];
  const generatedPlan = planGoal.data?.data;
  const planActionLabel =
    missions.length === 0 ? "PMに計画させる" : "PM計画を更新";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <PageHeader>
        <div className="min-w-0">
          <PageTitle>{goal.title}</PageTitle>
          <PageSubtitle>{goal.desired_outcome}</PageSubtitle>
        </div>
        <PageActions className="sm:justify-end">
          <Button
            type="button"
            variant="primary"
            onClick={() => planGoal.mutate(goal.id)}
            loading={planGoal.isPending}
            disabled={planGoal.isPending}
          >
            <Sparkles size={14} aria-hidden />
            {planGoal.isPending ? "計画中..." : planActionLabel}
          </Button>
          <Link
            href="/goals"
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-fg-muted hover:bg-black/[0.04] hover:text-fg"
          >
            <ArrowLeft size={14} aria-hidden />目標
          </Link>
        </PageActions>
      </PageHeader>

      {generatedPlan ? (
        <div
          role="status"
          className="rounded-md border border-[var(--color-border)] bg-white px-3 py-2 text-[12px] text-fg-muted"
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-fg">PM計画 {statusLabel(generatedPlan.status)}。
            </span>
            <span>{generatedPlan.missions.length}件のミッション準備済み。</span>
            <Link
              href={`/goals/${goal.id}/plan`}
              className="font-medium text-fg underline-offset-2 hover:underline"
            >計画を開く
            </Link>
          </div>
          {planWarnings.length > 0 ? (
            <p className="mt-1 text-[11.5px] text-fg-subtle">
              {planWarnings.join(" ")}
            </p>
          ) : null}
        </div>
      ) : null}

      {planGoal.isError ? (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700"
        >
          {planGoal.error instanceof Error
            ? planGoal.error.message
            : "PM計画の生成に失敗しました。"}
        </div>
      ) : null}

      <Card>
        <CardBody className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <GoalMetric label="ステータス">
            <StatusPill tone={statusTone(goal.status)} dot>
              {statusLabel(goal.status)}
            </StatusPill>
          </GoalMetric>
          <GoalMetric label="期限">{formatDate(goal.target_end_at)}</GoalMetric>
          <GoalMetric label="進捗">{progress}% の割り当て完了</GoalMetric>
          <GoalMetric label="所有者">{goal.owner}</GoalMetric>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {DETAIL_LINKS.map(({ href, label, description, icon: Icon }) => (
          <Link
            key={href}
            href={`/goals/${goal.id}/${href}`}
            className="surface flex min-h-28 flex-col justify-between rounded-lg p-4 transition-colors hover:border-[var(--color-border-strong)] hover:bg-black/[0.02]"
          >
            <div className="flex items-start gap-2">
              <Icon className="mt-0.5 size-4 shrink-0 text-fg-subtle" aria-hidden />
              <div className="min-w-0">
                <h2 className="text-[14px] font-semibold text-fg">{label}</h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">
                  {description}
                </p>
              </div>
            </div>
            <ArrowRight className="ml-auto mt-3 size-4 text-fg-subtle" aria-hidden />
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <SummaryCard title="ミッション" value={missions.length}>
          ブロック中 {missions.filter((mission) => mission.state === "blocked").length}件
        </SummaryCard>
        <SummaryCard title="要件" value={requirements.length}>
          充足済み {requirements.filter((item) => item.status === "satisfied").length}件
        </SummaryCard>
        <SummaryCard title="成果物" value={deliverables.length}>
          受理済み {deliverables.filter((item) => item.status === "accepted").length}件
        </SummaryCard>
      </div>
    </div>
  );
}

function GoalMetric({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-fg-subtle">{label}</p>
      <div className="mt-1.5 text-[13px] font-medium text-fg">{children}</div>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  children,
}: {
  title: string;
  value: number;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardBody>
        <p className="text-[22px] font-semibold tabular-nums text-fg">{value}</p>
        <p className="mt-1 text-[12px] text-fg-muted">{children}</p>
      </CardBody>
    </Card>
  );
}
