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
  statusTone,
} from "@/lib/product-state";

const DETAIL_LINKS = [
  {
    href: "requirements",
    label: "Requirements",
    description: "PM-generated requirement tree and verification signals.",
    icon: ListChecks,
  },
  {
    href: "plan",
    label: "Plan",
    description: "Goal to mission to task-contract execution depth.",
    icon: Route,
  },
  {
    href: "deliverables",
    label: "Deliverables",
    description: "Output packets tied to quality gates and evidence.",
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
        title="Goal not found"
        description="This goal does not exist in the current PM state."
        action={
          <Link
            href="/goals"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-white px-3 text-[12px] font-medium text-fg hover:bg-black/[0.04]"
          >
            <ArrowLeft size={14} aria-hidden />
            Goals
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
    missions.length === 0 ? "Ask PM to plan" : "Refresh PM plan";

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
            {planGoal.isPending ? "Planning..." : planActionLabel}
          </Button>
          <Link
            href="/goals"
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-fg-muted hover:bg-black/[0.04] hover:text-fg"
          >
            <ArrowLeft size={14} aria-hidden />
            Goals
          </Link>
        </PageActions>
      </PageHeader>

      {generatedPlan ? (
        <div
          role="status"
          className="rounded-md border border-[var(--color-border)] bg-white px-3 py-2 text-[12px] text-fg-muted"
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-fg">
              PM plan {generatedPlan.status.replace(/_/g, " ")}.
            </span>
            <span>{generatedPlan.missions.length} missions prepared.</span>
            <Link
              href={`/goals/${goal.id}/plan`}
              className="font-medium text-fg underline-offset-2 hover:underline"
            >
              Open plan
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
            : "PM plan generation failed."}
        </div>
      ) : null}

      <Card>
        <CardBody className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <GoalMetric label="Status">
            <StatusPill tone={statusTone(goal.status)} dot>
              {goal.status.replace(/_/g, " ")}
            </StatusPill>
          </GoalMetric>
          <GoalMetric label="Deadline">{formatDate(goal.target_end_at)}</GoalMetric>
          <GoalMetric label="Progress">{progress}% assignments done</GoalMetric>
          <GoalMetric label="Owner">{goal.owner}</GoalMetric>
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
        <SummaryCard title="Missions" value={missions.length}>
          {missions.filter((mission) => mission.state === "blocked").length} blocked
        </SummaryCard>
        <SummaryCard title="Requirements" value={requirements.length}>
          {requirements.filter((item) => item.status === "satisfied").length} satisfied
        </SummaryCard>
        <SummaryCard title="Deliverables" value={deliverables.length}>
          {deliverables.filter((item) => item.status === "accepted").length} accepted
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
