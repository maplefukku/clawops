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
            <ArrowLeft className="size-3.5" />戻る
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!latestRunId}
            onClick={() => latestRunId && router.push(`/advanced/runs/${latestRunId}`)}
          >
            <ExternalLink className="size-3.5" />最新の実行を開く
          </Button>
        </PageActions>
      </PageHeader>

      {isError && (
        <EmptyState
          title="エージェントが見つかりません"
          description="このエージェントIDは存在しないか、読み込めませんでした。"
          action={
            <Button variant="secondary" onClick={() => router.push("/advanced/agents")}>エージェント一覧へ戻る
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
              title="知識"
              description="このエージェントに紐づく主張、事実、導出知識。"
            />
            <PlaceholderPanel
              title="スキル"
              description="実行根拠から宣言または推定されたスキル。"
            />
            <PlaceholderPanel
              title="ワークスペース"
              description="ファイルシステム成果物、アクセスされたパス、ワークスペース分離の詳細。"
            />
            <PlaceholderPanel
              title="ガバナンス"
              description="ポリシー判定、承認履歴、コンプライアンス状態。"
            />
            <PlaceholderPanel
              title="根拠"
              description="リスクと能力評価を支える生の根拠レコード。"
            />
          </div>
        </>
      )}
    </div>
  );
}
