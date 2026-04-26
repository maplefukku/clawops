"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Ban,
  Bot,
  CheckCircle2,
  CirclePause,
  ClipboardCheck,
  FileCheck2,
  Gauge,
  Hand,
  PauseCircle,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Target,
  UserCheck,
  X,
} from "lucide-react";
import { RiskBadge } from "@/components/badges/RiskBadge";
import {
  Button,
  Card,
  CardBody,
  CardDescription,
  CardHeader,
  CardTitle,
  PageActions,
  PageHeader,
  PageSubtitle,
  PageTitle,
} from "@/components/ui";
import { useFounderAgents, useMissions } from "@/hooks/useFounderHQ";
import {
  createMockAutonomyState,
  type AutonomyControlState,
  type AutonomyLevel,
  type AutonomyScope,
  type HumanHold,
  type KillSwitch,
} from "@/lib/mock-autonomy-state";
import { cn, formatRelativeTime } from "@/lib/utils";

const AUTONOMY_LEVELS: {
  level: AutonomyLevel;
  label: string;
  title: string;
  summary: string;
}[] = [
  {
    level: 0,
    label: "Level 0",
    title: "Manual PM",
    summary: "PM drafts suggestions only.",
  },
  {
    level: 1,
    label: "Level 1",
    title: "Assisted PM",
    summary: "PM creates plans and task contracts; humans approve dispatch.",
  },
  {
    level: 2,
    label: "Level 2",
    title: "Managed Autonomy",
    summary: "PM may dispatch low and medium-risk reversible work.",
  },
  {
    level: 3,
    label: "Level 3",
    title: "Proactive PM",
    summary: "PM may start background research, QA, docs, and readiness work.",
  },
  {
    level: 4,
    label: "Level 4",
    title: "Executive PM",
    summary: "PM may coordinate Sub-PMs within budget and policy boundaries.",
  },
];

const SCOPE_LABEL: Record<AutonomyScope, string> = {
  organization: "Org",
  goal: "Goal",
  mission: "Mission",
  agent: "Agent",
  pm: "PM",
};

const SEVERITY_CLASS = {
  silent: "text-fg-muted ring-black/[0.10]",
  brief: "text-amber-700 ring-amber-400/20",
  interrupt: "text-red-700 ring-red-500/25",
} satisfies Record<string, string>;

function currentLevel(level: AutonomyLevel) {
  return AUTONOMY_LEVELS.find((item) => item.level === level) ?? AUTONOMY_LEVELS[0]!;
}

function clampLevel(value: number): AutonomyLevel {
  return Math.max(0, Math.min(4, value)) as AutonomyLevel;
}

function percent(value: number, max: number): number {
  if (max <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((value / max) * 100)));
}

function Pill({
  children,
  tone = "muted",
  className,
}: {
  children: React.ReactNode;
  tone?: "muted" | "brand" | "success" | "warn" | "danger";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
        tone === "muted" && "bg-black/[0.03] text-fg-muted ring-black/[0.10]",
        tone === "brand" &&
          "bg-[var(--color-brand)]/10 text-[var(--color-brand-fg)] ring-[var(--color-brand)]/25",
        tone === "success" &&
          "bg-emerald-500/10 text-emerald-700 ring-emerald-500/25",
        tone === "warn" && "bg-amber-400/10 text-amber-700 ring-amber-400/25",
        tone === "danger" && "bg-red-500/15 text-red-700 ring-red-500/30",
        className,
      )}
    >
      {children}
    </span>
  );
}

function SectionIntro({ children }: { children: React.ReactNode }) {
  return <p className="text-[12px] leading-relaxed text-fg-muted">{children}</p>;
}

function Meter({
  label,
  value,
  max,
  formatter,
  tone = "brand",
}: {
  label: string;
  value: number;
  max: number;
  formatter: (value: number, max: number) => string;
  tone?: "brand" | "warn";
}) {
  const width = percent(value, max);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-[12px]">
        <span className="font-medium text-fg-subtle">{label}</span>
        <span className="font-mono text-fg-muted">{formatter(value, max)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-black/[0.05]">
        <div
          className={cn(
            "h-full rounded-full",
            tone === "brand" && "bg-[var(--color-brand)]",
            tone === "warn" && "bg-amber-400",
          )}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

function addUniqueHold(holds: HumanHold[], hold: HumanHold): HumanHold[] {
  const alreadyActive = holds.some(
    (item) =>
      item.status === "active" &&
      item.scope === hold.scope &&
      item.targetId === hold.targetId,
  );
  if (alreadyActive) return holds;
  return [hold, ...holds];
}

function setKillSwitch(
  switches: KillSwitch[],
  id: string,
  active: boolean,
): KillSwitch[] {
  return switches.map((item) => (item.id === id ? { ...item, active } : item));
}

function buildHold(
  scope: AutonomyScope,
  targetId: string,
  targetLabel: string,
  reason: string,
): HumanHold {
  return {
    id: `hold-${scope}-${targetId}-${Date.now()}`,
    scope,
    targetId,
    targetLabel,
    reason,
    createdAt: new Date().toISOString(),
    status: "active",
  };
}

export function AutonomyControlSurface({
  scopeGoalId,
}: {
  scopeGoalId?: string;
}) {
  const [state, setState] = useState<AutonomyControlState>(
    createMockAutonomyState,
  );
  const missions = useMissions();
  const agents = useFounderAgents();
  const [selectedMissionId, setSelectedMissionId] = useState(
    "mission-paid-beta",
  );
  const [selectedAgentId, setSelectedAgentId] = useState("clawops-dev");

  const scopedGoalId = scopeGoalId ?? state.goal.id;
  const isGoalScoped = Boolean(scopeGoalId);
  const goalTitle =
    scopedGoalId === state.goal.id ? state.goal.title : `Goal ${scopedGoalId}`;
  const level = currentLevel(state.autonomyLevel);
  const activeHolds = state.holds.filter((hold) => hold.status === "active");
  const activeKillSwitches = state.killSwitches.filter((item) => item.active);
  const allowedInitiatives = state.initiatives.filter(
    (item) => item.minLevel <= state.autonomyLevel,
  );
  const lockedInitiatives = state.initiatives.filter(
    (item) => item.minLevel > state.autonomyLevel,
  );
  const scopedLedger = useMemo(
    () =>
      state.ledger.filter((entry) =>
        isGoalScoped ? entry.goalId === scopedGoalId : true,
      ),
    [isGoalScoped, scopedGoalId, state.ledger],
  );
  const missionOptions = missions.length > 0 ? missions : [];
  const agentOptions = agents.length > 0 ? agents : [];
  const selectedMission =
    missionOptions.find((mission) => mission.id === selectedMissionId) ??
    missionOptions[0];
  const selectedAgent =
    agentOptions.find((agent) => agent.id === selectedAgentId) ??
    agentOptions[0];

  function increaseAutonomy() {
    setState((current) => ({
      ...current,
      autonomyLevel: clampLevel(current.autonomyLevel + 1),
    }));
  }

  function reduceAutonomy() {
    setState((current) => ({
      ...current,
      autonomyLevel: clampLevel(current.autonomyLevel - 1),
    }));
  }

  function pausePM() {
    setState((current) => ({
      ...current,
      killSwitches: setKillSwitch(current.killSwitches, "pm_pause", true),
      holds: addUniqueHold(
        current.holds,
        buildHold(
          "pm",
          "root-pm",
          "Root PM",
          "Human paused new PM-initiated work from Autonomy Control.",
        ),
      ),
    }));
  }

  function pauseGoal() {
    setState((current) => ({
      ...current,
      goal:
        scopedGoalId === current.goal.id
          ? { ...current.goal, status: "paused" }
          : current.goal,
      holds: addUniqueHold(
        current.holds,
        buildHold(
          "goal",
          scopedGoalId,
          goalTitle,
          "Human paused goal execution while boundaries are reviewed.",
        ),
      ),
    }));
  }

  function pauseMission() {
    const missionId = selectedMission?.id ?? selectedMissionId;
    const missionLabel = selectedMission?.title ?? selectedMissionId;
    setState((current) => ({
      ...current,
      holds: addUniqueHold(
        current.holds,
        buildHold(
          "mission",
          missionId,
          missionLabel,
          "Human paused this mission; PM may continue unrelated work only.",
        ),
      ),
    }));
  }

  function pauseAgent() {
    const agentId = selectedAgent?.id ?? selectedAgentId;
    const agentLabel = selectedAgent?.name ?? selectedAgentId;
    setState((current) => ({
      ...current,
      holds: addUniqueHold(
        current.holds,
        buildHold(
          "agent",
          agentId,
          agentLabel,
          "Human paused new assignments to this agent.",
        ),
      ),
    }));
  }

  function requirePlanApproval() {
    setState((current) => {
      const exists = current.approvalRequiredActions.some(
        (item) => item.id === "plan_change_approval",
      );
      return {
        ...current,
        planApprovalRequired: true,
        approvalRequiredActions: exists
          ? current.approvalRequiredActions
          : [
              {
                id: "plan_change_approval",
                label: "Next plan or replan",
                reason: "Human requested explicit approval before PM dispatches the next plan.",
                risk: "yellow",
              },
              ...current.approvalRequiredActions,
            ],
      };
    });
  }

  function requireNextDeliverableReview() {
    setState((current) => ({
      ...current,
      nextDeliverableHumanReviewRequired: true,
    }));
  }

  function releaseHold(id: string) {
    setState((current) => ({
      ...current,
      holds: current.holds.map((hold) =>
        hold.id === id ? { ...hold, status: "released" } : hold,
      ),
      goal: current.holds.some(
        (hold) => hold.id === id && hold.scope === "goal" && hold.targetId === current.goal.id,
      )
        ? { ...current.goal, status: "active" }
        : current.goal,
    }));
  }

  function toggleKillSwitch(id: string) {
    setState((current) => ({
      ...current,
      killSwitches: current.killSwitches.map((item) =>
        item.id === id ? { ...item, active: !item.active } : item,
      ),
      holds:
        id === "pm_pause" &&
        current.killSwitches.find((item) => item.id === "pm_pause")?.active
          ? current.holds.map((hold) =>
              hold.scope === "pm" && hold.targetId === "root-pm"
                ? { ...hold, status: "released" }
                : hold,
            )
          : current.holds,
    }));
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <PageHeader className="mb-4">
        <div className="min-w-0">
          <PageTitle>{isGoalScoped ? "Goal Autonomy" : "Autonomy Control"}</PageTitle>
          <PageSubtitle className="max-w-3xl leading-relaxed">
            Humans manage intent and boundaries. PM manages execution.
            {isGoalScoped ? ` Scope: ${goalTitle}.` : " Scope: organization and active goals."}
          </PageSubtitle>
        </div>
        <PageActions>
          <Button variant="danger" size="sm" onClick={pausePM}>
            <PauseCircle className="size-3.5" />
            Pause PM
          </Button>
          <Button variant="secondary" size="sm" onClick={reduceAutonomy}>
            <ArrowDown className="size-3.5" />
            Reduce autonomy
          </Button>
          <Button variant="secondary" size="sm" onClick={increaseAutonomy}>
            <ArrowUp className="size-3.5" />
            Increase
          </Button>
        </PageActions>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          <Card className="hairline">
            <CardBody className="p-0">
              <div className="grid grid-cols-1 divide-y divide-black/[0.08] lg:grid-cols-[minmax(260px,0.95fr)_minmax(0,1.5fr)] lg:divide-x lg:divide-y-0">
                <div className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <Gauge className="size-4 text-[var(--color-brand-fg)]" />
                        <p className="text-[12px] font-medium uppercase tracking-wider text-fg-subtle">
                          Autonomy level
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span className="font-mono text-5xl font-semibold tabular-nums text-fg">
                          {state.autonomyLevel}
                        </span>
                        <div>
                          <p className="text-[15px] font-semibold text-fg">
                            {level.title}
                          </p>
                          <p className="mt-1 text-[12px] leading-relaxed text-fg-muted">
                            {level.summary}
                          </p>
                        </div>
                      </div>
                    </div>
                    <Pill tone={activeKillSwitches.length > 0 ? "warn" : "success"}>
                      {activeKillSwitches.length > 0
                        ? `${activeKillSwitches.length} switch active`
                        : "Running"}
                    </Pill>
                  </div>

                  <div className="mt-5 grid grid-cols-5 gap-1">
                    {AUTONOMY_LEVELS.map((item) => (
                      <button
                        key={item.level}
                        type="button"
                        onClick={() =>
                          setState((current) => ({
                            ...current,
                            autonomyLevel: item.level,
                          }))
                        }
                        className={cn(
                          "h-9 rounded-md text-[11px] font-medium ring-1 ring-inset transition-colors",
                          item.level === state.autonomyLevel
                            ? "bg-[var(--color-brand)] text-white ring-[var(--color-brand)]"
                            : "bg-black/[0.03] text-fg-muted ring-black/[0.10] hover:bg-black/[0.05] hover:text-fg",
                        )}
                      >
                        {item.level}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 p-5 sm:grid-cols-3">
                  <MetricBlock
                    label="Allowed initiatives"
                    value={allowedInitiatives.length}
                    sub={`${lockedInitiatives.length} gated by level`}
                    icon={SlidersHorizontal}
                  />
                  <MetricBlock
                    label="Approval gates"
                    value={state.approvalRequiredActions.length}
                    sub={state.planApprovalRequired ? "plan approval required" : "standard policy"}
                    icon={ClipboardCheck}
                  />
                  <MetricBlock
                    label="Active holds"
                    value={activeHolds.length}
                    sub={state.nextDeliverableHumanReviewRequired ? "next deliverable review" : "boundary holds"}
                    icon={Hand}
                    tone={activeHolds.length > 0 ? "warn" : "default"}
                  />
                </div>
              </div>
            </CardBody>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Allowed PM Initiatives</CardTitle>
                  <CardDescription>
                    PM may self-start only the work inside this envelope.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardBody className="space-y-3">
                {allowedInitiatives.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 border-b border-black/[0.08] pb-3 last:border-0 last:pb-0"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13px] font-medium text-fg">
                          {item.label}
                        </p>
                        <RiskBadge tier={item.risk} showAll />
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-fg-muted">
                        {item.summary}
                      </p>
                    </div>
                  </div>
                ))}
                {lockedInitiatives.length > 0 && (
                  <div className="rounded-md border border-dashed border-black/[0.12] px-3 py-2">
                    <p className="text-[12px] text-fg-muted">
                      Next gated initiative: {lockedInitiatives[0]?.label} at{" "}
                      {lockedInitiatives[0]
                        ? currentLevel(lockedInitiatives[0].minLevel).label
                        : "higher level"}
                    </p>
                  </div>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Approval-Required Actions</CardTitle>
                  <CardDescription>
                    PM must stop and ask before crossing these boundaries.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardBody className="space-y-3">
                {state.approvalRequiredActions.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 border-b border-black/[0.08] pb-3 last:border-0 last:pb-0"
                  >
                    <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-700" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13px] font-medium text-fg">
                          {item.label}
                        </p>
                        <RiskBadge tier={item.risk} showAll />
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-fg-muted">
                        {item.reason}
                      </p>
                    </div>
                  </div>
                ))}
              </CardBody>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Budget and Parallelism Limits</CardTitle>
                  <CardDescription>
                    Execution can continue while these limits remain inside policy.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardBody className="space-y-5">
                <Meter
                  label="AI budget"
                  value={state.budget.spentAiCostUsd}
                  max={state.budget.maxAiCostUsd}
                  formatter={(value, max) => `$${value.toFixed(2)} / $${max}`}
                />
                <Meter
                  label="Parallel assignments"
                  value={state.budget.activeAssignments}
                  max={state.budget.maxParallelAssignments}
                  formatter={(value, max) => `${value} / ${max}`}
                />
                <Meter
                  label="Local replans without human"
                  value={state.budget.replansUsed}
                  max={state.budget.maxReplansWithoutHuman}
                  formatter={(value, max) => `${value} / ${max}`}
                  tone="warn"
                />
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Interrupt Rules</CardTitle>
                  <CardDescription>
                    Humans are interrupted for decisions, not routine execution.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardBody className="space-y-3">
                {state.interruptRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="grid grid-cols-1 gap-2 border-b border-black/[0.08] pb-3 last:border-0 last:pb-0 sm:grid-cols-[150px_minmax(0,1fr)]"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle
                        className={cn(
                          "mt-0.5 size-3.5 shrink-0",
                          rule.severity === "interrupt" && "text-red-700",
                          rule.severity === "brief" && "text-amber-700",
                          rule.severity === "silent" && "text-fg-subtle",
                        )}
                      />
                      <p className="text-[12px] font-medium text-fg">
                        {rule.trigger}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <Pill className={SEVERITY_CLASS[rule.severity]}>
                        {rule.severity}
                      </Pill>
                      <p className="mt-1.5 text-[12px] leading-relaxed text-fg-muted">
                        {rule.handling}
                      </p>
                    </div>
                  </div>
                ))}
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Standing Orders</CardTitle>
                <CardDescription>
                  Persistent boundaries that shape PM behavior across work.
                </CardDescription>
              </div>
            </CardHeader>
            <CardBody>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {state.standingOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-md border border-black/[0.08] px-3 py-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13px] font-medium text-fg">
                            {order.title}
                          </p>
                          <Pill>{SCOPE_LABEL[order.scope]}</Pill>
                        </div>
                        <p className="mt-1.5 text-[12px] leading-relaxed text-fg-muted">
                          {order.instruction}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setState((current) => ({
                            ...current,
                            standingOrders: current.standingOrders.map((item) =>
                              item.id === order.id
                                ? { ...item, active: !item.active }
                                : item,
                            ),
                          }))
                        }
                        className={cn(
                          "shrink-0 rounded-full p-1 ring-1 ring-inset transition-colors",
                          order.active
                            ? "text-emerald-700 ring-emerald-500/25 hover:bg-emerald-500/10"
                            : "text-fg-subtle ring-black/[0.10] hover:bg-black/[0.04]",
                        )}
                        aria-label={
                          order.active
                            ? `Pause standing order ${order.title}`
                            : `Enable standing order ${order.title}`
                        }
                      >
                        {order.active ? (
                          <CheckCircle2 className="size-4" />
                        ) : (
                          <CirclePause className="size-4" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Recent Autonomy Ledger</CardTitle>
                <CardDescription>
                  PM self-started work summarized for audit review.
                </CardDescription>
              </div>
              <Link href="/advanced/runs">
                <Button variant="ghost" size="sm">
                  <ShieldCheck className="size-3.5" />
                  Advanced evidence
                </Button>
              </Link>
            </CardHeader>
            <CardBody className="space-y-4">
              {scopedLedger.map((entry) => (
                <div
                  key={entry.id}
                  className="grid grid-cols-1 gap-3 border-b border-black/[0.08] pb-4 last:border-0 last:pb-0 xl:grid-cols-[170px_minmax(0,1fr)]"
                >
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] text-fg-subtle">
                      {formatRelativeTime(entry.occurredAt)}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <RiskBadge tier={entry.risk} showAll />
                      <Pill>{entry.policyDecision}</Pill>
                    </div>
                  </div>
                  <div className="min-w-0 space-y-3">
                    <LedgerField label="What PM did" value={entry.whatPmDid} />
                    <LedgerField label="Why allowed" value={entry.whyAllowed} />
                    <LedgerField label="Reversibility" value={entry.reversibility} />
                    <div>
                      <p className="text-[10.5px] font-medium uppercase tracking-wider text-fg-subtle">
                        Evidence refs
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {entry.evidenceRefs.map((ref) => (
                          <span
                            key={ref}
                            className="rounded bg-black/[0.04] px-1.5 py-1 font-mono text-[11px] text-fg-muted ring-1 ring-inset ring-black/[0.08]"
                          >
                            {ref}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-5 xl:self-start">
          <Card className="hairline">
            <CardHeader>
              <div>
                <CardTitle>Fast Controls</CardTitle>
                <CardDescription>
                  Pause and approval controls are intentionally easy to reach.
                </CardDescription>
              </div>
            </CardHeader>
            <CardBody className="space-y-4">
              <div className="grid grid-cols-1 gap-2">
                <Button variant="danger" size="md" onClick={pausePM} className="justify-start">
                  <PauseCircle className="size-4" />
                  Pause PM
                </Button>
                <Button variant="secondary" size="md" onClick={reduceAutonomy} className="justify-start">
                  <ArrowDown className="size-4" />
                  Reduce autonomy
                </Button>
                <Button variant="secondary" size="md" onClick={increaseAutonomy} className="justify-start">
                  <ArrowUp className="size-4" />
                  Increase autonomy
                </Button>
              </div>

              <div className="space-y-2 border-t border-black/[0.08] pt-4">
                <Button variant="danger" size="sm" onClick={pauseGoal} className="w-full justify-start">
                  <Target className="size-3.5" />
                  Pause Goal
                </Button>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <select
                    value={selectedMission?.id ?? selectedMissionId}
                    onChange={(event) => setSelectedMissionId(event.target.value)}
                    className="h-8 min-w-0 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] px-2 text-[12px] text-fg outline-none"
                  >
                    {missionOptions.map((mission) => (
                      <option key={mission.id} value={mission.id}>
                        {mission.title}
                      </option>
                    ))}
                  </select>
                  <Button variant="danger" size="sm" onClick={pauseMission}>
                    <Square className="size-3.5" />
                    Mission
                  </Button>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <select
                    value={selectedAgent?.id ?? selectedAgentId}
                    onChange={(event) => setSelectedAgentId(event.target.value)}
                    className="h-8 min-w-0 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] px-2 text-[12px] text-fg outline-none"
                  >
                    {agentOptions.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name}
                      </option>
                    ))}
                  </select>
                  <Button variant="danger" size="sm" onClick={pauseAgent}>
                    <Bot className="size-3.5" />
                    Agent
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 border-t border-black/[0.08] pt-4">
                <Button
                  variant={state.planApprovalRequired ? "primary" : "secondary"}
                  size="sm"
                  onClick={requirePlanApproval}
                  className="justify-start"
                >
                  <ClipboardCheck className="size-3.5" />
                  Require plan approval
                </Button>
                <Button
                  variant={
                    state.nextDeliverableHumanReviewRequired
                      ? "primary"
                      : "secondary"
                  }
                  size="sm"
                  onClick={requireNextDeliverableReview}
                  className="justify-start"
                >
                  <FileCheck2 className="size-3.5" />
                  Human review next deliverable
                </Button>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Active Holds</CardTitle>
                <CardDescription>
                  PM must not advance held scopes until released.
                </CardDescription>
              </div>
            </CardHeader>
            <CardBody className="space-y-3">
              {activeHolds.length === 0 ? (
                <SectionIntro>No active holds. PM can operate inside the envelope.</SectionIntro>
              ) : (
                activeHolds.map((hold) => (
                  <div
                    key={hold.id}
                    className="rounded-md border border-amber-400/15 bg-amber-400/[0.04] px-3 py-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Pill tone="warn">{SCOPE_LABEL[hold.scope]}</Pill>
                          <p className="text-[13px] font-medium text-fg">
                            {hold.targetLabel}
                          </p>
                        </div>
                        <p className="mt-1.5 text-[12px] leading-relaxed text-fg-muted">
                          {hold.reason}
                        </p>
                        <p className="mt-2 font-mono text-[11px] text-fg-subtle">
                          {formatRelativeTime(hold.createdAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => releaseHold(hold.id)}
                        className="rounded-full p-1 text-fg-subtle ring-1 ring-inset ring-black/[0.10] hover:bg-black/[0.04] hover:text-fg"
                        aria-label={`Release hold ${hold.targetLabel}`}
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Kill Switches</CardTitle>
                <CardDescription>
                  Stop classes of work without reading operational logs.
                </CardDescription>
              </div>
            </CardHeader>
            <CardBody className="space-y-2">
              {state.killSwitches.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleKillSwitch(item.id)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-md border px-3 py-3 text-left transition-colors",
                    item.active
                      ? "border-red-500/25 bg-red-500/[0.06]"
                      : "border-black/[0.08] bg-black/[0.02] hover:bg-black/[0.04]",
                  )}
                >
                  {item.active ? (
                    <Ban className="mt-0.5 size-4 shrink-0 text-red-700" />
                  ) : (
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-fg-subtle" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-medium text-fg">
                        {item.label}
                      </span>
                      <Pill tone={item.active ? "danger" : "muted"}>
                        {item.active ? "active" : "ready"}
                      </Pill>
                    </span>
                    <span className="mt-1 block text-[12px] leading-relaxed text-fg-muted">
                      {item.summary}
                    </span>
                  </span>
                </button>
              ))}
            </CardBody>
          </Card>

          {!isGoalScoped && (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Scoped View</CardTitle>
                  <CardDescription>
                    Inspect boundaries for the active goal.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardBody>
                <Link href={`/goals/${state.goal.id}/autonomy`}>
                  <Button variant="secondary" size="sm" className="w-full">
                    <UserCheck className="size-3.5" />
                    Open goal autonomy
                  </Button>
                </Link>
              </CardBody>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}

function MetricBlock({
  label,
  value,
  sub,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: number;
  sub: string;
  icon: React.ElementType;
  tone?: "default" | "warn";
}) {
  return (
    <div className="rounded-md border border-black/[0.08] bg-black/[0.02] p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
          {label}
        </p>
        <Icon
          className={cn(
            "size-3.5",
            tone === "warn" ? "text-amber-700" : "text-fg-subtle",
          )}
        />
      </div>
      <p
        className={cn(
          "mt-2 font-mono text-3xl font-semibold tabular-nums",
          tone === "warn" ? "text-amber-700" : "text-fg",
        )}
      >
        {value}
      </p>
      <p className="mt-1 text-[12px] text-fg-muted">{sub}</p>
    </div>
  );
}

function LedgerField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10.5px] font-medium uppercase tracking-wider text-fg-subtle">
        {label}
      </p>
      <p className="mt-1 text-[13px] leading-relaxed text-fg">{value}</p>
    </div>
  );
}
