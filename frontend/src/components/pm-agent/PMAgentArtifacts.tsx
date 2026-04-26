"use client";

import { Database, Search } from "lucide-react";
import { StatusPill } from "@/components/badges/StatusPill";
import {
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  EmptyState,
} from "@/components/ui";
import type {
  PMAgentSnapshot,
  PMAgentVectorMemorySearchHit,
} from "@/lib/pm-agent/types";

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("ja-JP", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatSnapshotType(type: string): string {
  const labels: Record<string, string> = {
    pm_agent_goal_context: "PMエージェント目標コンテキスト",
  };
  return labels[type] ?? type;
}

function CountCell({ label, value }: { label: string; value: number }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-fg-subtle">{label}</p>
      <p className="mt-0.5 font-mono text-[13px] font-medium text-fg">{value}</p>
    </div>
  );
}

export function PMAgentArtifacts({
  snapshots,
  memoryHits,
  snapshotsLoading,
  memoryLoading,
  memoryQuery,
  onMemoryQueryChange,
}: {
  snapshots: PMAgentSnapshot[];
  memoryHits: PMAgentVectorMemorySearchHit[];
  snapshotsLoading?: boolean;
  memoryLoading?: boolean;
  memoryQuery: string;
  onMemoryQueryChange: (query: string) => void;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="items-start">
          <div className="min-w-0">
            <CardTitle>スナップショット一覧</CardTitle>
            <p className="mt-1.5 text-[12px] text-fg-muted">PMエージェントの目標コンテキストを取得しました。
            </p>
          </div>
          <StatusPill tone="neutral" dot={false}>
            {snapshots.length}
          </StatusPill>
        </CardHeader>
        <CardBody>
          {snapshots.length === 0 ? (
            <EmptyState
              icon={Database}
              title={snapshotsLoading ? "スナップショットを読み込み中" : "スナップショットはありません"}
              description="PMエージェント実行が成功するとスナップショットが表示されます。"
              className="py-10"
            />
          ) : (
            <div className="space-y-3">
              {snapshots.map((snapshot) => (
                <article
                  key={snapshot.snapshot_id}
                  className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="break-all font-mono text-[12px] font-medium text-fg">
                        {snapshot.snapshot_id}
                      </h2>
                      <p className="mt-1 font-mono text-[11px] text-fg-subtle">
                        {formatDateTime(snapshot.captured_at)}
                      </p>
                    </div>
                    <StatusPill tone="info" dot={false}>
                      {formatSnapshotType(snapshot.snapshot_type)}
                    </StatusPill>
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-fg-muted">
                    {snapshot.summary}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                    <CountCell label="ミッション" value={snapshot.counts.missions} />
                    <CountCell
                      label="タスク"
                      value={snapshot.counts.task_contracts}
                    />
                    <CountCell
                      label="割り当て"
                      value={snapshot.counts.assignments}
                    />
                    <CountCell label="判断" value={snapshot.counts.decisions} />
                    <CountCell
                      label="根拠"
                      value={snapshot.counts.evidence_refs}
                    />
                  </div>
                </article>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="items-start">
          <div className="min-w-0">
            <CardTitle>ベクトルメモリ検索</CardTitle>
            <p className="mt-1.5 text-[12px] text-fg-muted">PMエージェント実行メモリの決定論的トークン検索。
            </p>
          </div>
          <Search className="size-4 shrink-0 text-fg-subtle" aria-hidden />
        </CardHeader>
        <CardBody className="space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-fg-subtle"
              aria-hidden
            />
            <input
              value={memoryQuery}
              onChange={(event) => onMemoryQueryChange(event.target.value)}
              className="min-h-9 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] py-2 pl-8 pr-3 text-[13px] text-fg outline-none transition-colors placeholder:text-fg-subtle focus:border-[var(--color-border-strong)]"
              placeholder="本番デプロイ 人間レビュー"
              autoComplete="off"
            />
          </div>

          {memoryHits.length === 0 ? (
            <EmptyState
              icon={Search}
              title={memoryLoading ? "メモリを検索中" : "該当メモリはありません"}
              description="PMエージェントを実行してから、アクション、ステータス、意図で検索します。"
              className="py-10"
            />
          ) : (
            <div className="space-y-3">
              {memoryHits.map((hit) => (
                <article
                  key={hit.memory_id}
                  className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="break-all font-mono text-[12px] font-medium text-fg">
                        {hit.memory_id}
                      </h2>
                      <p className="mt-1 break-all font-mono text-[11px] text-fg-subtle">
                        {hit.run_id ?? "実行なし"} · {formatDateTime(hit.created_at)}
                      </p>
                    </div>
                    <StatusPill tone="success" dot={false}>
                      スコア {hit.score.toFixed(4)}
                    </StatusPill>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-fg-muted">
                    {hit.text}
                  </p>
                  {hit.matched_tokens.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {hit.matched_tokens.map((token) => (
                        <span
                          key={token}
                          className="rounded bg-black/[0.04] px-1.5 py-1 font-mono text-[10.5px] text-fg-muted"
                        >
                          {token}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
