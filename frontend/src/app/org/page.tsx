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
          <PageTitle>Org</PageTitle>
          <PageSubtitle>
            PM/OM watches load, review bottlenecks, delegation readiness, and Sub-PM growth.
          </PageSubtitle>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <section className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
          <div className="flex items-center gap-2">
            <Building2 size={15} className="text-fg-subtle" aria-hidden />
            <h2 className="text-[15px] font-semibold text-fg">Organization health</h2>
          </div>
          <div className="mt-4 space-y-3 text-[13px]">
            <HealthRow label="State" value={<StatusPill tone={blocked > 0 ? "warn" : "success"}>{blocked > 0 ? "strained" : "healthy"}</StatusPill>} />
            <HealthRow label="Blocked work" value={String(blocked)} />
            <HealthRow label="Review queue" value={String(reviewQueue)} />
            <HealthRow label="Human interruption load" value={blocked > 0 ? "focused" : "low"} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/org/health" className="inline-flex h-8 items-center rounded-md bg-black/[0.04] px-3 text-[12px] font-medium text-fg-muted ring-1 ring-inset ring-black/[0.10] hover:bg-black/[0.06] hover:text-fg">
              Health detail
            </Link>
            <Link href="/org/delegation" className="inline-flex h-8 items-center rounded-md px-3 text-[12px] font-medium text-fg-muted hover:bg-black/[0.04] hover:text-fg">
              Delegation
            </Link>
          </div>
        </section>

        <section className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold text-fg">Participant load</h2>
            <Link href="/agents" className="inline-flex items-center gap-1 text-[12px] font-medium text-fg-muted hover:text-fg">
              Agents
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
                <span className="text-[12.5px] text-fg-muted">{load[agent.id] ?? 0} active</span>
                <StatusPill tone={agent.load === "high" ? "warn" : agent.load === "idle" ? "muted" : "running"} dot={false}>
                  {agent.load}
                </StatusPill>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-4 surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
        <h2 className="text-[15px] font-semibold text-fg">OM recommendation</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-fg-muted">
          Keep root PM ownership for the paid beta goal. Prepare a narrow QA Sub-PM boundary only after pricing unblocks release QA and review volume rises.
        </p>
        <p className="mt-2 text-[12px] text-fg-subtle">
          Candidate: {ownerLabel("clawops-qa")} · allowed actions would be QA task creation, QA assignment, revision request, and escalation to root PM.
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
