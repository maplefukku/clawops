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
} from "@/lib/product-state";

const AVAILABILITY_TONE = {
  available: "success",
  running: "running",
  blocked: "warn",
  waiting: "warn",
  offline: "danger",
} as const;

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
          <PageTitle>Agents</PageTitle>
          <PageSubtitle>
            Product-facing roster: capability, assignment load, availability, and where PM should delegate next.
          </PageSubtitle>
        </div>
        <Link
          href="/advanced/agents"
          className="inline-flex h-9 items-center rounded-md px-3 text-[13px] font-medium text-fg-subtle hover:bg-black/[0.04] hover:text-fg-muted"
        >
          Advanced Agents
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
                {agent.availability}
              </StatusPill>
              <span className="text-[12px] text-fg-muted">
                {load[agent.id] ?? 0} active assignment{(load[agent.id] ?? 0) === 1 ? "" : "s"}
              </span>
              <span className="text-[12px] text-fg-muted">Load: {agent.load}</span>
            </div>
            {agent.current_task && (
              <p className="mt-3 text-[12.5px] leading-relaxed text-fg-subtle">
                Current: {agent.current_task}
              </p>
            )}
          </Link>
        ))}

        <div className="rounded-lg border border-dashed border-black/[0.14] p-4">
          <h2 className="text-[15px] font-semibold text-fg">Sub-PM growth</h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-fg-muted">
            PM may propose narrow Sub-PMs when review backlog, mission count, or domain repetition justifies delegation.
          </p>
          <p className="mt-3 text-[12px] text-fg-subtle">
            Candidate signal: {ownerLabel("clawops-qa")} has review work with low load.
          </p>
        </div>
      </div>
    </div>
  );
}
