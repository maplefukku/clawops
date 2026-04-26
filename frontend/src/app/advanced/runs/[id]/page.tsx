"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, XCircle } from "lucide-react";
import { useRun } from "@/hooks/useRun";
import { useRunEvents } from "@/hooks/useRunEvents";
import { useRunEdges } from "@/hooks/useRunEdges";
import { useRunPolicyDecisions } from "@/hooks/useRunPolicyDecisions";
import { PageHeader, PageTitle, PageSubtitle, PageActions } from "@/components/ui/Heading";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { AlertTriangle } from "lucide-react";
import { RunSummaryCard } from "@/components/runs/RunSummaryCard";
import { WhyThisHappened } from "@/components/runs/WhyThisHappened";
import { SectionNav } from "@/components/runs/SectionNav";
import { TimelineList } from "@/components/runs/TimelineList";
import { PolicyDecisionsList } from "@/components/runs/PolicyDecisionsList";
import { ToolModelCallsList } from "@/components/runs/ToolModelCallsList";
import { SideEffectsList } from "@/components/runs/SideEffectsList";
import { ArtifactsList } from "@/components/runs/ArtifactsList";
import { CorrelationList } from "@/components/runs/CorrelationList";
import { EvidencePanel } from "@/components/runs/EvidencePanel";
import { formatRelativeTime, shortId } from "@/lib/utils";

interface ContentSectionProps {
  id: string;
  title: string;
  children: React.ReactNode;
}

function ContentSection({ id, title, children }: ContentSectionProps) {
  return (
    <div id={id} className="scroll-mt-6 mb-4">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardBody>{children}</CardBody>
      </Card>
    </div>
  );
}

export default function RunDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const { data: run, isLoading, isError } = useRun(id);
  const { data: events = [] } = useRunEvents(id);
  const { data: edges = [] } = useRunEdges(id);
  const { data: policyDecisions = [] } = useRunPolicyDecisions(id);

  if (isError) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Run not found"
        description={`Could not load run ${id}.`}
        action={
          <Link href="/advanced/runs">
            <Button variant="secondary" size="sm">
              Back to runs
            </Button>
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <PageHeader>
        <div className="min-w-0 flex-1">
          {isLoading ? (
            <>
              <Skeleton className="h-6 w-72 rounded mb-2" />
              <Skeleton className="h-3.5 w-96 rounded" />
            </>
          ) : run ? (
            <>
              <PageTitle>{run.summary}</PageTitle>
              <PageSubtitle>
                <span className="font-mono">{shortId(run.run_id)}</span>
                {" · "}
                {run.agent_display_name}
                {" · started "}
                {formatRelativeTime(run.started_at)}
              </PageSubtitle>
            </>
          ) : null}
        </div>

        <PageActions>
          <Link href="/advanced/runs">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="size-3.5" />
              Back to runs
            </Button>
          </Link>
          {run && (
            <Link href={`/advanced/agents/${run.agent_id}`}>
              <Button variant="secondary" size="sm">
                <ExternalLink className="size-3.5" />
                Open agent
              </Button>
            </Link>
          )}
          {run?.status === "running" && (
            <Button variant="danger" size="sm" onClick={() => {}}>
              <XCircle className="size-3.5" />
              Cancel
            </Button>
          )}
        </PageActions>
      </PageHeader>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      ) : run ? (
        <>
          <RunSummaryCard run={run} />
          <WhyThisHappened summary={run.why_summary} />

          <div className="gap-6 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)]">
            <aside className="hidden lg:block">
              <SectionNav />
            </aside>

            <div className="min-w-0">
              <ContentSection id="timeline" title="Timeline">
                <TimelineList events={events} />
              </ContentSection>

              <ContentSection id="policy" title="Policy decisions">
                <PolicyDecisionsList records={policyDecisions} />
              </ContentSection>

              <ContentSection id="calls" title="Tool / Model calls">
                <ToolModelCallsList events={events} />
              </ContentSection>

              <ContentSection id="side-effects" title="Side effects">
                <SideEffectsList
                  events={events}
                  totalCount={run.side_effect_count}
                />
              </ContentSection>

              <ContentSection id="artifacts" title="Artifacts">
                <ArtifactsList events={events} />
              </ContentSection>

              <ContentSection id="correlation" title="Correlation">
                <CorrelationList edges={edges} />
              </ContentSection>

              <ContentSection id="evidence" title="Evidence">
                <EvidencePanel count={run.evidence_count} />
              </ContentSection>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
