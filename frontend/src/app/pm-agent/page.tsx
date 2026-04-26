"use client";

import { useMemo, useState } from "react";
import { Bot } from "lucide-react";
import { PMAgentArtifacts } from "@/components/pm-agent/PMAgentArtifacts";
import {
  PMAgentRunForm,
  type PMAgentRunFormValues,
} from "@/components/pm-agent/PMAgentRunForm";
import { PMAgentRunOverview } from "@/components/pm-agent/PMAgentRunOverview";
import { PMAgentTraceTimeline } from "@/components/pm-agent/PMAgentTraceTimeline";
import {
  PageActions,
  PageHeader,
  PageSubtitle,
  PageTitle,
} from "@/components/ui";
import { StatusPill } from "@/components/badges/StatusPill";
import { usePMAgentArtifacts } from "@/hooks/usePMAgentArtifacts";
import { usePMAgentRun } from "@/hooks/usePMAgentRun";

const DEFAULT_VALUES: PMAgentRunFormValues = {
  goal_id: "goal-paid-beta-launch",
  intent: "有料ベータ公開のデプロイ判断パケットを準備し、ガバナンスレビューで停止する。",
  action_type: "production_deploy",
};

function errorMessage(error: unknown): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : "PMエージェントの実行に失敗しました。";
}

function formatRunStatus(status: string): string {
  const labels: Record<string, string> = {
    execute_allowed_step: "許可済みステップ実行",
    human_review_required: "人間レビューが必要",
    blocked: "ブロック済み",
    idle: "待機中",
  };
  return labels[status] ?? status;
}

function formatActionType(actionType: string | null | undefined): string | null | undefined {
  const labels: Record<string, string> = {
    production_deploy: "本番デプロイ",
    external_send: "外部送信",
    credential_request: "認証情報リクエスト",
    permission_change: "権限変更",
    privileged_agent_creation: "特権エージェント作成",
    build_context: "コンテキスト構築",
    approval_draft: "承認ドラフト",
    payment: "支払い",
    data_delete: "データ削除",
  };
  return actionType ? (labels[actionType] ?? actionType) : actionType;
}

export default function PMAgentPage() {
  const [values, setValues] = useState<PMAgentRunFormValues>(DEFAULT_VALUES);
  const [memoryQuery, setMemoryQuery] = useState("本番デプロイ 人間レビュー");
  const run = usePMAgentRun();
  const result = run.data ?? null;
  const goalId = result?.goal_id ?? values.goal_id;
  const artifacts = usePMAgentArtifacts({
    runId: result?.run_id,
    goalId,
    memoryQuery,
    limit: 20,
  });

  const activeTrace = useMemo(() => {
    if (!result) return artifacts.traces.data?.[0] ?? null;
    return (
      artifacts.traces.data?.find((trace) => trace.run_id === result.run_id) ??
      null
    );
  }, [artifacts.traces.data, result]);

  async function submitRun() {
    try {
      const next = await run.mutateAsync({
        goal_id: values.goal_id,
        intent: values.intent,
        action_type: values.action_type,
      });
      setMemoryQuery(
        [formatActionType(next.action_type), formatRunStatus(next.status), next.intent]
          .filter(Boolean)
          .join(" "),
      );
    } catch {
      /* mutation state renders the error */
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <PageHeader>
        <div className="min-w-0">
          <PageTitle>PMエージェント</PageTitle>
          <PageSubtitle>
            決定論的なPMエージェント実行を行い、ガードレール、成果物、トレース、メモリを確認します。
          </PageSubtitle>
        </div>
        <PageActions className="sm:justify-end">
          <StatusPill tone="muted" dot={false}>
            特権実行なし
          </StatusPill>
          {result ? (
            <StatusPill
              tone={
                result.status === "execute_allowed_step"
                  ? "success"
                  : result.status === "human_review_required"
                    ? "warn"
                    : "danger"
              }
              className="max-w-full break-all whitespace-normal"
            >
              {formatRunStatus(result.status)}
            </StatusPill>
          ) : null}
        </PageActions>
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[minmax(300px,420px)_minmax(0,1fr)]">
        <PMAgentRunForm
          values={values}
          onChange={setValues}
          onSubmit={submitRun}
          pending={run.isPending}
        />
        <PMAgentRunOverview
          result={result}
          errorMessage={errorMessage(run.error)}
        />
      </div>

      <PMAgentTraceTimeline
        trace={activeTrace}
        fallbackSteps={result?.steps}
        loading={artifacts.traces.isLoading}
      />

      <PMAgentArtifacts
        snapshots={artifacts.snapshots.data ?? []}
        memoryHits={artifacts.vectorMemory.data ?? []}
        snapshotsLoading={artifacts.snapshots.isLoading}
        memoryLoading={artifacts.vectorMemory.isLoading}
        memoryQuery={memoryQuery}
        onMemoryQueryChange={setMemoryQuery}
      />

      <div className="sr-only" aria-live="polite">
        <Bot aria-hidden />
        {run.isPending
          ? "PMエージェントを実行中"
          : formatRunStatus(result?.status ?? "idle")}
      </div>
    </div>
  );
}
