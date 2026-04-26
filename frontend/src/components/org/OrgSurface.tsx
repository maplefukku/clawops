"use client";

import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  GitBranch,
  LockKeyhole,
  Network,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { StatusPill, type StatusTone } from "@/components/badges/StatusPill";
import { RiskBadge } from "@/components/badges/RiskBadge";
import { RelativeTime } from "@/components/ui/RelativeTime";
import { useOrgIntelligence } from "@/hooks/useFounderHQ";
import { cn } from "@/lib/utils";
import type {
  AgentLoadSignal,
  OMDecision,
  OrgHealthSignal,
  OrgHealthState,
  OrgSignalStatus,
  PromotionCandidate,
  SubPMProposal,
} from "@/lib/mock-pm-state";
import type { RiskTier } from "@/types/enums";

type OrgView = "overview" | "health" | "delegation";

const HEALTH_LABEL: Record<OrgHealthState, string> = {
  healthy: "Healthy",
  strained: "Strained",
  overloaded: "Overloaded",
  fragmented: "Fragmented",
  unsafe: "Unsafe",
  stalled: "Stalled",
};

const HEALTH_TONE: Record<OrgHealthState, StatusTone> = {
  healthy: "success",
  strained: "warn",
  overloaded: "danger",
  fragmented: "warn",
  unsafe: "danger",
  stalled: "danger",
};

const SIGNAL_TONE: Record<OrgSignalStatus, StatusTone> = {
  healthy: "success",
  watch: "info",
  strained: "warn",
  blocked: "danger",
};

const SIGNAL_LABEL: Record<OrgSignalStatus, string> = {
  healthy: "正常",
  watch: "監視",
  strained: "詰まり",
  blocked: "停止",
};

const LOAD_TONE: Record<AgentLoadSignal["status"], StatusTone> = {
  available: "success",
  busy: "running",
  overloaded: "danger",
  waiting: "warn",
  blocked: "danger",
};

const LOAD_LABEL: Record<AgentLoadSignal["status"], string> = {
  available: "余力あり",
  busy: "稼働中",
  overloaded: "過負荷",
  waiting: "待機",
  blocked: "停止",
};

const READINESS_TONE: Record<PromotionCandidate["readiness"], StatusTone> = {
  observe: "muted",
  trial: "info",
  ready: "success",
};

const READINESS_LABEL: Record<PromotionCandidate["readiness"], string> = {
  observe: "観察",
  trial: "試行",
  ready: "委譲候補",
};

const APPROVAL_TONE: Record<SubPMProposal["approval_state"], StatusTone> = {
  requires_human_approval: "warn",
  approved: "success",
  within_envelope: "info",
};

const APPROVAL_LABEL: Record<SubPMProposal["approval_state"], string> = {
  requires_human_approval: "人間承認が必要",
  approved: "承認済み",
  within_envelope: "Envelope内",
};

const AUTHORITY_LABEL: Record<OMDecision["authority_change"], string> = {
  none: "権限変更なし",
  proposed: "承認待ち",
  approved: "承認済み",
  reduced: "権限縮小",
};

const AUTHORITY_TONE: Record<OMDecision["authority_change"], StatusTone> = {
  none: "muted",
  proposed: "warn",
  approved: "success",
  reduced: "info",
};

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function riskToTier(risk: SubPMProposal["risk"]): RiskTier {
  if (risk === "high") return "red";
  if (risk === "medium") return "yellow";
  return "green";
}

function EvidenceRefs({ refs }: { refs: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {refs.slice(0, 4).map((ref) => (
        <span
          key={ref}
          className="rounded bg-black/[0.04] px-1.5 py-0.5 text-[10.5px] text-fg-subtle ring-1 ring-inset ring-black/[0.08]"
        >
          {ref}
        </span>
      ))}
      <Link
        href="/advanced/runs"
        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--color-brand-fg)] hover:bg-black/[0.04]"
      >
        Advanced <ArrowRight size={11} aria-hidden />
      </Link>
    </div>
  );
}

function SectionHeader({
  title,
  subtitle,
  href,
}: {
  title: string;
  subtitle?: string;
  href?: string;
}) {
  return (
    <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-[15px] font-semibold text-fg">{title}</h2>
        {subtitle ? (
          <p className="mt-1 text-[12px] leading-relaxed text-fg-muted">
            {subtitle}
          </p>
        ) : null}
      </div>
      {href ? (
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--color-brand-fg)] hover:text-fg"
        >
          詳細 <ArrowRight size={13} aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}

function OrgTabs({ view }: { view: OrgView }) {
  const items = [
    { href: "/org", label: "判断", value: "overview", icon: Network },
    { href: "/org/health", label: "Health", value: "health", icon: BarChart3 },
    {
      href: "/org/delegation",
      label: "Delegation",
      value: "delegation",
      icon: GitBranch,
    },
  ] as const;

  return (
    <nav className="scrollbar-none flex max-w-full gap-1 overflow-x-auto rounded-lg border border-black/[0.08] bg-black/[0.03] p-1">
      {items.map(({ href, label, value, icon: Icon }) => {
        const active = view === value;
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "inline-flex h-8 items-center gap-2 rounded-md px-3 text-[12px] font-medium transition-colors",
              active
                ? "bg-black/[0.06] text-fg"
                : "text-fg-muted hover:bg-black/[0.04] hover:text-fg",
            )}
          >
            <Icon size={13} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function Hero({ view }: { view: OrgView }) {
  const org = useOrgIntelligence();

  return (
    <header className="space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusPill tone={HEALTH_TONE[org.health_state]}>
              {HEALTH_LABEL[org.health_state]}
            </StatusPill>
            <span className="text-[11px] text-fg-subtle">
              OM snapshot · <RelativeTime iso={org.generated_at} fallback="今" />
            </span>
          </div>
          <h1 className="text-[21px] font-semibold leading-tight text-fg sm:text-[23px]">
            Organization Intelligence
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-fg-muted">
            {org.summary}
          </p>
        </div>
        <OrgTabs view={view} />
      </div>
    </header>
  );
}

function WhyChangeNow() {
  const org = useOrgIntelligence();

  return (
    <section>
      <SectionHeader
        title="なぜ組織を変えるべきか"
        subtitle="OMが見ているのは生産性ランキングではなく、流量、詰まり、権限境界、証跡品質です。"
      />
      <div className="grid gap-2 md:grid-cols-3">
        {org.why_change_now.map((reason) => (
          <div
            key={reason}
            className="surface-2 rounded-lg p-3 text-[13px] leading-relaxed text-fg-muted ring-1 ring-black/[0.07]"
          >
            {reason}
          </div>
        ))}
      </div>
    </section>
  );
}

function SignalCard({ signal }: { signal: OrgHealthSignal }) {
  return (
    <article className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.07]">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-medium text-fg">{signal.label}</p>
          <p className="mt-1 text-[18px] font-semibold tabular-nums text-fg">
            {signal.value}
          </p>
        </div>
        <StatusPill tone={SIGNAL_TONE[signal.status]}>
          {SIGNAL_LABEL[signal.status]}
        </StatusPill>
      </div>
      <p className="text-[12.5px] leading-relaxed text-fg-muted">
        {signal.summary}
      </p>
      <div className="mt-3 rounded-md border border-black/[0.08] bg-black/[0.025] px-3 py-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
          OM recommendation
        </p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">
          {signal.om_recommendation}
        </p>
      </div>
      <div className="mt-3">
        <EvidenceRefs refs={signal.evidence_refs} />
      </div>
    </article>
  );
}

function HealthSignals({ compact = false }: { compact?: boolean }) {
  const org = useOrgIntelligence();
  const signals = compact ? org.health_signals.slice(0, 3) : org.health_signals;

  return (
    <section>
      <SectionHeader
        title="Organization health"
        subtitle="Assignment flow、review bottleneck、human interruption、agent load、ownership clarityをまとめて見ます。"
        href={compact ? "/org/health" : undefined}
      />
      <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
        {signals.map((signal) => (
          <SignalCard key={signal.id} signal={signal} />
        ))}
      </div>
    </section>
  );
}

function LoadDistribution() {
  const org = useOrgIntelligence();

  return (
    <section>
      <SectionHeader
        title="Agent load distribution"
        subtitle="空いている/詰まっている人を競わせず、PMが再配分すべき流れと責任の曖昧さだけを見ます。"
      />
      <div className="overflow-hidden rounded-lg border border-black/[0.08]">
        {org.agent_load_distribution.map((agent) => {
          const load =
            ((agent.active_assignments + agent.review_queue) /
              Math.max(agent.max_parallel_assignments, 1)) *
            100;
          return (
            <div
              key={agent.participant_id}
              className="grid gap-3 border-b border-black/[0.06] p-4 last:border-b-0 lg:grid-cols-[180px_minmax(0,1fr)_120px]"
            >
              <div className="min-w-0">
                <p className="font-medium text-fg">{agent.display_name}</p>
                <p className="mt-1 text-[12px] text-fg-subtle">{agent.role}</p>
              </div>
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-[12px] text-fg-muted">
                  <span>{agent.active_assignments} active</span>
                  <span>{agent.review_queue} review</span>
                  <span>limit {agent.max_parallel_assignments}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-black/[0.05]">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      agent.status === "overloaded"
                        ? "bg-red-400"
                        : agent.status === "available"
                          ? "bg-emerald-400"
                          : "bg-indigo-400",
                    )}
                    style={{ width: `${Math.min(load, 100)}%` }}
                  />
                </div>
                <p className="mt-2 text-[12.5px] leading-relaxed text-fg-muted">
                  {agent.ownership_note}
                </p>
              </div>
              <div className="flex items-start justify-start lg:justify-end">
                <StatusPill tone={LOAD_TONE[agent.status]}>
                  {LOAD_LABEL[agent.status]}
                </StatusPill>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function MetricBar({ label, value, inverse = false }: { label: string; value: number; inverse?: boolean }) {
  const good = inverse ? value <= 0.1 : value >= 0.8;

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2 text-[11.5px]">
        <span className="text-fg-subtle">{label}</span>
        <span className={cn("tabular-nums", good ? "text-emerald-700" : "text-amber-700")}>
          {percent(value)}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.05]">
        <div
          className={cn("h-full rounded-full", good ? "bg-emerald-400" : "bg-amber-300")}
          style={{ width: `${Math.round(value * 100)}%` }}
        />
      </div>
    </div>
  );
}

function CandidateCard({ candidate }: { candidate: PromotionCandidate }) {
  return (
    <article className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.07]">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-fg">{candidate.display_name}</p>
          <p className="mt-1 text-[12px] text-fg-subtle">
            {candidate.current_role} {"->"} {candidate.suggested_next_role}
          </p>
        </div>
        <StatusPill tone={READINESS_TONE[candidate.readiness]}>
          {READINESS_LABEL[candidate.readiness]}
        </StatusPill>
      </div>
      <p className="mb-3 text-[12.5px] leading-relaxed text-fg-muted">
        {candidate.scope}
      </p>
      <div className="space-y-2.5">
        <MetricBar label="First-pass review" value={candidate.first_pass_review_rate} />
        <MetricBar label="Deadline hit" value={candidate.deadline_hit_rate} />
        <MetricBar label="Evidence quality" value={candidate.evidence_quality} />
        <MetricBar label="Human override" value={candidate.human_override_rate} inverse />
      </div>
      <p className="mt-3 text-[12.5px] leading-relaxed text-fg-muted">
        {candidate.pm_recommendation}
      </p>
      <div className="mt-3">
        <EvidenceRefs refs={candidate.evidence_refs} />
      </div>
    </article>
  );
}

function PromotionCandidates({ compact = false }: { compact?: boolean }) {
  const org = useOrgIntelligence();
  const candidates = compact
    ? org.promotion_candidates.slice(0, 2)
    : org.promotion_candidates;

  return (
    <section>
      <SectionHeader
        title="Delegation readiness"
        subtitle="候補は順位ではありません。限定委譲に耐える証跡がある領域だけを表示します。"
        href={compact ? "/org/delegation" : undefined}
      />
      <div className="grid gap-3 lg:grid-cols-3">
        {candidates.map((candidate) => (
          <CandidateCard
            key={candidate.participant_id}
            candidate={candidate}
          />
        ))}
      </div>
    </section>
  );
}

function ProposalCard({ proposal, compact = false }: { proposal: SubPMProposal; compact?: boolean }) {
  const gated = proposal.approval_state === "requires_human_approval";

  return (
    <article className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.07]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusPill tone={APPROVAL_TONE[proposal.approval_state]}>
              {APPROVAL_LABEL[proposal.approval_state]}
            </StatusPill>
            <RiskBadge tier={riskToTier(proposal.risk)} showAll />
          </div>
          <h3 className="text-[15px] font-semibold leading-snug text-fg">
            {proposal.title}
          </h3>
          <p className="mt-1 text-[12px] text-fg-subtle">
            Candidate: {proposal.candidate_name}
          </p>
        </div>
        {gated ? (
          <button
            type="button"
            disabled
            className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md border border-amber-400/20 bg-amber-400/10 px-3 text-[12px] font-medium text-amber-700 disabled:cursor-not-allowed"
          >
            <LockKeyhole size={13} aria-hidden />
            Inbox承認が必要
          </button>
        ) : (
          <span className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md border border-blue-400/20 bg-blue-400/10 px-3 text-[12px] font-medium text-blue-200">
            <ShieldCheck size={13} aria-hidden />
            低リスク試行
          </span>
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(260px,320px)]">
        <div className="space-y-4">
          <div>
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
              Why now
            </p>
            <ul className="space-y-1.5">
              {proposal.why_now.map((reason) => (
                <li
                  key={reason}
                  className="flex gap-2 text-[12.5px] leading-relaxed text-fg-muted"
                >
                  <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-amber-700" aria-hidden />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
              Scope
            </p>
            <p className="text-[12.5px] leading-relaxed text-fg-muted">
              {proposal.scope}
            </p>
          </div>
          {!compact ? (
            <div>
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
                Responsibility boundary
              </p>
              <ul className="space-y-1.5">
                {proposal.responsibility_boundary.map((boundary) => (
                  <li
                    key={boundary}
                    className="flex gap-2 text-[12.5px] leading-relaxed text-fg-muted"
                  >
                    <ClipboardCheck className="mt-0.5 size-3.5 shrink-0 text-[var(--color-brand-fg)]" aria-hidden />
                    <span>{boundary}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="space-y-3 rounded-lg border border-black/[0.08] bg-black/[0.025] p-3">
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
              Allowed actions
            </p>
            <div className="flex flex-wrap gap-1.5">
              {proposal.allowed_actions.map((action) => (
                <span
                  key={action}
                  className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[11px] text-emerald-200 ring-1 ring-inset ring-emerald-400/20"
                >
                  {action}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-fg-subtle">
              Approval-required
            </p>
            <div className="flex flex-wrap gap-1.5">
              {proposal.approval_required_actions.map((action) => (
                <span
                  key={action}
                  className="rounded-full bg-amber-400/10 px-2 py-0.5 text-[11px] text-amber-700 ring-1 ring-inset ring-amber-400/20"
                >
                  {action}
                </span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[12px]">
            <div className="rounded-md bg-black/[0.04] p-2">
              <p className="text-fg-subtle">Budget</p>
              <p className="mt-1 font-semibold text-fg">
                ${proposal.budget_limit.max_cost_usd}
              </p>
            </div>
            <div className="rounded-md bg-black/[0.04] p-2">
              <p className="text-fg-subtle">Parallel</p>
              <p className="mt-1 font-semibold text-fg">
                {proposal.budget_limit.max_parallel_assignments}
              </p>
            </div>
          </div>
          <p className="text-[11.5px] leading-relaxed text-fg-subtle">
            Limit expires: {proposal.budget_limit.expires_after}
          </p>
          <EvidenceRefs refs={proposal.evidence_refs} />
        </div>
      </div>
    </article>
  );
}

function SubPMProposals({ compact = false }: { compact?: boolean }) {
  const org = useOrgIntelligence();
  const proposals = compact
    ? org.sub_pm_proposals.slice(0, 1)
    : org.sub_pm_proposals;

  return (
    <section>
      <SectionHeader
        title="Sub-PM proposals"
        subtitle="PM/OMは組織を育てます。ただし権限拡大は境界と承認ゲートを明示してからです。"
        href={compact ? "/org/delegation" : undefined}
      />
      <div className="space-y-3">
        {proposals.map((proposal) => (
          <ProposalCard
            key={proposal.id}
            proposal={proposal}
            compact={compact}
          />
        ))}
      </div>
    </section>
  );
}

function RecentDecisions({ compact = false }: { compact?: boolean }) {
  const org = useOrgIntelligence();
  const decisions = compact
    ? org.recent_decisions.slice(0, 3)
    : org.recent_decisions;

  return (
    <section>
      <SectionHeader
        title="Recent OM decisions"
        subtitle="権限を広げたか、縮めたか、変更なしで再配分したかを分けて表示します。"
        href={compact ? "/org/delegation" : undefined}
      />
      <div className="overflow-hidden rounded-lg border border-black/[0.08]">
        {decisions.map((decision) => (
          <div
            key={decision.id}
            className="grid gap-3 border-b border-black/[0.06] p-4 last:border-b-0 md:grid-cols-[minmax(0,1fr)_150px]"
          >
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <StatusPill tone={AUTHORITY_TONE[decision.authority_change]}>
                  {AUTHORITY_LABEL[decision.authority_change]}
                </StatusPill>
                <span className="text-[11px] text-fg-subtle">
                  <RelativeTime iso={decision.decided_at} fallback="最近" />
                </span>
              </div>
              <p className="font-medium text-fg">{decision.title}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">
                {decision.outcome}
              </p>
            </div>
            <div className="min-w-0 md:text-right">
              <EvidenceRefs refs={decision.evidence_refs} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function OverviewActions() {
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <Link
        href="/org/health"
        className="surface-2 flex items-center justify-between gap-3 rounded-lg p-4 ring-1 ring-black/[0.07] transition-colors hover:bg-black/[0.03]"
      >
        <span className="flex min-w-0 items-center gap-3">
          <BarChart3 className="size-5 shrink-0 text-[var(--color-brand-fg)]" aria-hidden />
          <span>
            <span className="block text-[13px] font-medium text-fg">
              Health signals
            </span>
            <span className="mt-1 block text-[12px] text-fg-muted">
              Flow, review, interruption, load
            </span>
          </span>
        </span>
        <ArrowRight size={14} aria-hidden />
      </Link>
      <Link
        href="/org/delegation"
        className="surface-2 flex items-center justify-between gap-3 rounded-lg p-4 ring-1 ring-black/[0.07] transition-colors hover:bg-black/[0.03]"
      >
        <span className="flex min-w-0 items-center gap-3">
          <UsersRound className="size-5 shrink-0 text-emerald-700" aria-hidden />
          <span>
            <span className="block text-[13px] font-medium text-fg">
              Delegation plan
            </span>
            <span className="mt-1 block text-[12px] text-fg-muted">
              Candidates, Sub-PMs, boundaries
            </span>
          </span>
        </span>
        <ArrowRight size={14} aria-hidden />
      </Link>
      <Link
        href="/inbox"
        className="surface-2 flex items-center justify-between gap-3 rounded-lg p-4 ring-1 ring-black/[0.07] transition-colors hover:bg-black/[0.03]"
      >
        <span className="flex min-w-0 items-center gap-3">
          <BadgeCheck className="size-5 shrink-0 text-amber-700" aria-hidden />
          <span>
            <span className="block text-[13px] font-medium text-fg">
              Approval gates
            </span>
            <span className="mt-1 block text-[12px] text-fg-muted">
              Authority expansion stays human-gated
            </span>
          </span>
        </span>
        <ArrowRight size={14} aria-hidden />
      </Link>
    </div>
  );
}

export function OrgSurface({ view }: { view: OrgView }) {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <Hero view={view} />

      {view === "overview" ? (
        <>
          <WhyChangeNow />
          <OverviewActions />
          <SubPMProposals compact />
          <HealthSignals compact />
          <PromotionCandidates compact />
          <RecentDecisions compact />
        </>
      ) : null}

      {view === "health" ? (
        <>
          <HealthSignals />
          <LoadDistribution />
        </>
      ) : null}

      {view === "delegation" ? (
        <>
          <PromotionCandidates />
          <SubPMProposals />
          <RecentDecisions />
        </>
      ) : null}

      <div className="rounded-lg border border-black/[0.08] bg-black/[0.02] p-4">
        <div className="flex gap-2 text-[12.5px] leading-relaxed text-fg-muted">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" aria-hidden />
          <p>
            PM/OM may propose organization growth and low-risk trials, but deploy,
            external send, budget increase, permission changes, and goal scope
            changes remain human approval gates.
          </p>
        </div>
      </div>
    </div>
  );
}
