"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { useAgent } from "@/hooks/useAgent";
import { useAgentSessions } from "@/hooks/useAgentSessions";
import { useAgentRuns } from "@/hooks/useAgentRuns";
import { PageHeader, PageTitle, PageSubtitle, PageActions } from "@/components/ui/Heading";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { IdentityPanel } from "@/components/agents/detail/IdentityPanel";
import { CapabilityPanel } from "@/components/agents/detail/CapabilityPanel";
import { SessionsPanel } from "@/components/agents/detail/SessionsPanel";
import { RunsPanel } from "@/components/agents/detail/RunsPanel";
import { PlaceholderPanel } from "@/components/agents/detail/PlaceholderPanel";
import { shortId } from "@/lib/utils";

export default function AgentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();

  const { data: agent, isLoading, isError } = useAgent(id);
  const { data: sessions, isLoading: sessionsLoading } = useAgentSessions(id);
  const { data: runs, isLoading: runsLoading } = useAgentRuns(id);

  const latestRunId = runs && runs.length > 0 ? (runs[0]?.run_id ?? null) : null;

  return (
    <div>
      <PageHeader>
        <div className="min-w-0">
          {isLoading ? (
            <>
              <Skeleton className="h-6 w-48 rounded" />
              <Skeleton className="h-4 w-64 rounded mt-2" />
            </>
          ) : agent ? (
            <>
              <PageTitle>{agent.display_name}</PageTitle>
              <PageSubtitle>
                <span className="font-mono">{shortId(agent.agent_id, 16)}</span>
                {" · "}
                {agent.role}
                {agent.owner ? ` · ${agent.owner}` : ""}
              </PageSubtitle>
            </>
          ) : null}
        </div>
        <PageActions>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/advanced/agents")}
          >
            <ArrowLeft className="size-3.5" />
            Back
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!latestRunId}
            onClick={() => latestRunId && router.push(`/advanced/runs/${latestRunId}`)}
          >
            <ExternalLink className="size-3.5" />
            Open latest run
          </Button>
        </PageActions>
      </PageHeader>

      {isError && (
        <EmptyState
          title="Agent not found"
          description="This agent ID does not exist or could not be loaded."
          action={
            <Button variant="secondary" onClick={() => router.push("/advanced/agents")}>
              Back to agents
            </Button>
          }
        />
      )}

      {!isError && (
        <>
          <div className="mb-4 grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2 flex flex-col gap-4">
              {isLoading ? (
                <>
                  <Skeleton className="h-80 rounded-lg" />
                  <Skeleton className="h-48 rounded-lg" />
                </>
              ) : agent ? (
                <>
                  <IdentityPanel agent={agent} />
                  <CapabilityPanel agent={agent} />
                </>
              ) : null}
            </div>
            <div className="min-w-0">
              <SessionsPanel sessions={sessions} isLoading={sessionsLoading} />
            </div>
          </div>

          <div className="mb-4">
            {isLoading ? (
              <Skeleton className="h-64 rounded-lg" />
            ) : agent ? (
              <RunsPanel
                runs={runs}
                runsCount={agent.runs_count}
                isLoading={runsLoading}
              />
            ) : null}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <PlaceholderPanel
              title="Knowledge"
              description="Claims, facts, and derived knowledge attributed to this agent."
            />
            <PlaceholderPanel
              title="Skills"
              description="Declared and inferred skills from run evidence."
            />
            <PlaceholderPanel
              title="Workspace"
              description="File system artifacts, paths accessed, and workspace isolation details."
            />
            <PlaceholderPanel
              title="Governance"
              description="Policy decisions, approval history, and compliance posture."
            />
            <PlaceholderPanel
              title="Evidence"
              description="Raw evidence records supporting risk and capability assessments."
            />
          </div>
        </>
      )}
    </div>
  );
}
