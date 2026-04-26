"use client";

import { Activity, AlertTriangle, GitFork, ShieldCheck, ShieldX } from "lucide-react";
import { useHealth } from "@/hooks/useHealth";
import { PageHeader, PageTitle, PageSubtitle, PageActions } from "@/components/ui/Heading";
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from "@/components/ui/Card";
import { Stat } from "@/components/ui/Stat";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/badges/StatusPill";
import { TrustChecklist } from "@/components/health/TrustChecklist";
import { HealthStatCard } from "@/components/health/HealthStatCard";
import { LocalAccessCard } from "@/components/health/LocalAccessCard";
import { formatRelativeTime } from "@/lib/utils";
import type { StatusTone } from "@/components/badges/StatusPill";

function otelTone(status: string): StatusTone {
  if (status === "ok") return "success";
  if (status === "degraded") return "warn";
  return "danger";
}

function pipelineTone(val: string, okVal: string, warnVal?: string): StatusTone {
  if (val === okVal) return "success";
  if (warnVal && val === warnVal) return "warn";
  return "danger";
}

function redactionTone(val: string): StatusTone {
  if (val === "enforced") return "success";
  if (val === "best_effort") return "warn";
  return "danger";
}

function authTone(val: string): StatusTone {
  if (val === "mtls") return "success";
  if (val === "token") return "info";
  return "warn";
}

function correlationTone(val: string): StatusTone {
  if (val === "complete") return "success";
  if (val === "partial") return "warn";
  return "danger";
}

const HEALTH_STATUS_LABEL: Record<string, string> = {
  localhost: "ローカルホスト",
  public: "公開",
  mtls: "mTLS",
  token: "トークン",
  ok: "正常",
  degraded: "低下",
  stale: "古い",
  complete: "完全",
  partial: "部分的",
  enforced: "適用中",
  best_effort: "ベストエフォート",
  disabled: "無効",
};

function healthStatusLabel(value: string): string {
  return HEALTH_STATUS_LABEL[value] ?? value;
}

export default function HealthPage() {
  const { data: health, isLoading, isError, error, refetch } = useHealth();

  return (
    <div>
      <PageHeader>
        <div>
          <PageTitle>ヘルス</PageTitle>
          {health && (
            <PageSubtitle>
              {health.service.name} v{health.service.version}· 開始{" "}
              {formatRelativeTime(health.service.started_at)}
            </PageSubtitle>
          )}
        </div>
        <PageActions>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>更新
          </Button>
        </PageActions>
      </PageHeader>

      {isError && (
        <EmptyState
          icon={AlertTriangle}
          title="ヘルス情報を取得できません"
          description={error instanceof Error ? error.message : String(error)}
          action={
            <Button variant="primary" onClick={() => refetch()}>再試行
            </Button>
          }
        />
      )}

      {!isError && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
            {isLoading ? (
              <>
                <Skeleton className="h-[104px] rounded-lg" />
                <Skeleton className="h-[104px] rounded-lg" />
                <Skeleton className="h-[104px] rounded-lg" />
                <Skeleton className="h-[104px] rounded-lg" />
              </>
            ) : health ? (
              <>
                <Stat
                  label="保留中の承認"
                  value={health.totals.pending_approvals}
                  tone={health.totals.pending_approvals > 0 ? "warn" : "muted"}
                  icon={ShieldCheck}
                />
                <Stat
                  label="未解決の競合"
                  value={health.totals.unresolved_conflicts}
                  tone={health.totals.unresolved_conflicts > 0 ? "danger" : "muted"}
                  icon={GitFork}
                />
                <Stat
                  label="高リスクイベント · 24時間"
                  value={health.totals.high_risk_events_24h}
                  tone="muted"
                  icon={Activity}
                />
                <Stat
                  label="ブロックされた操作 · 24時間"
                  value={health.totals.blocked_actions_24h}
                  tone="muted"
                  icon={ShieldX}
                />
              </>
            ) : null}
          </div>

          <Card className="mb-6">
            <CardHeader>
              <div>
                <CardTitle>信頼チェックリスト</CardTitle>
                <CardDescription>
                  {health ? health.trust_checklist.length : 0}インスペクターが検証する不変条件。総合スコアは設計上なく、各主張を独立して確認します。
                </CardDescription>
              </div>
            </CardHeader>
            <CardBody className="!py-0 !px-0">
              {isLoading ? (
                <ul className="divide-y divide-black/[0.08]">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <li key={i} className="flex items-start gap-3 px-4 py-3.5 sm:px-6">
                      <Skeleton className="size-4 rounded-full shrink-0 mt-0.5" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3.5 w-48 rounded" />
                        <Skeleton className="h-3 w-64 rounded" />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : health ? (
                <TrustChecklist items={health.trust_checklist} />
              ) : null}
            </CardBody>
          </Card>

          <LocalAccessCard />

          {health && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <HealthStatCard
                title="ゲートウェイ · OTel · パイプライン"
                rows={[
                  {
                    label: "ゲートウェイのバインド",
                    value: health.gateway.bind,
                    mono: true,
                  },
                  {
                    label: "露出範囲",
                    value: (
                      <StatusPill
                        tone={health.gateway.exposure === "localhost" ? "success" : "warn"}
                      >
                        {healthStatusLabel(health.gateway.exposure)}
                      </StatusPill>
                    ),
                  },
                  {
                    label: "認証モード",
                    value: (
                      <StatusPill tone={authTone(health.gateway.auth_mode)}>
                        {healthStatusLabel(health.gateway.auth_mode)}
                      </StatusPill>
                    ),
                  },
                  {
                    label: "OTelステータス",
                    value: (
                      <StatusPill tone={otelTone(health.otel.status)}>
                        {healthStatusLabel(health.otel.status)}
                      </StatusPill>
                    ),
                  },
                  {
                    label: "OTelエンドポイント",
                    value: health.otel.endpoint ?? "—",
                    mono: !!health.otel.endpoint,
                  },
                  {
                    label: "タスクDB",
                    value: (
                      <StatusPill tone={pipelineTone(health.pipeline.task_db, "ok", "stale")}>
                        {healthStatusLabel(health.pipeline.task_db)}
                      </StatusPill>
                    ),
                  },
                  {
                    label: "相関",
                    value: (
                      <StatusPill tone={correlationTone(health.pipeline.correlation)}>
                        {healthStatusLabel(health.pipeline.correlation)}
                      </StatusPill>
                    ),
                  },
                  {
                    label: "秘匿化",
                    value: (
                      <StatusPill tone={redactionTone(health.pipeline.redaction)}>
                        {healthStatusLabel(health.pipeline.redaction)}
                      </StatusPill>
                    ),
                  },
                ]}
              />
              <HealthStatCard
                title="インベントリ"
                rows={[
                  {
                    label: "設定済みエージェント",
                    value: (
                      <span className="tabular-nums">{health.inventory.agents_configured}</span>
                    ),
                  },
                  {
                    label: "ディスク上のエージェント",
                    value: (
                      <span className="tabular-nums">{health.inventory.agents_on_disk}</span>
                    ),
                  },
                  {
                    label: "古い",
                    value: (
                      <span className="tabular-nums">{health.inventory.agents_stale}</span>
                    ),
                  },
                  {
                    label: "不明",
                    value: (
                      <span className="tabular-nums">{health.inventory.agents_unknown}</span>
                    ),
                  },
                  {
                    label: "索引済みセッション",
                    value: (
                      <span className="tabular-nums">{health.inventory.sessions_indexed}</span>
                    ),
                  },
                ]}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
