"use client";

import {
  AlertTriangle,
  FileKey,
  ListChecks,
  LockKeyhole,
  Shield,
} from "lucide-react";
import { PageHeader, PageTitle, PageSubtitle, PageActions } from "@/components/ui/Heading";
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusPill } from "@/components/badges/StatusPill";
import { useAuditLog } from "@/hooks/useAuditLog";
import { useGovernancePolicy } from "@/hooks/useGovernancePolicy";
import { useUIStore, type AppMode } from "@/store/ui";
import { formatRelativeTime } from "@/lib/utils";
import type { AuditLogRecord } from "@/types/entities";

function boolTone(value: boolean) {
  return value ? "success" : "muted";
}

function boolLabel(value: boolean, trueLabel = "許可", falseLabel = "ブロック") {
  return value ? trueLabel : falseLabel;
}

const MODE_LABEL: Record<string, string> = {
  inspector: "インスペクター",
  operator: "運用者",
  pm_agent: "PMエージェント",
  system: "システム",
};

const RISK_TIER_LABEL: Record<string, string> = {
  green: "緑",
  yellow: "黄",
  orange: "橙",
  red: "赤",
  black: "黒",
};

const CONFIDENCE_LABEL: Record<string, string> = {
  exact: "正確",
  derived: "導出",
  inferred: "推定",
  conflict: "競合",
  unknown: "不明",
};

const POLICY_VALUE_LABEL: Record<string, string> = {
  deny: "拒否",
};

function modeLabel(modeValue: string): string {
  return MODE_LABEL[modeValue] ?? modeValue;
}

function riskTierLabel(tier: string): string {
  return RISK_TIER_LABEL[tier] ?? tier;
}

function confidenceLabel(confidence: string): string {
  return CONFIDENCE_LABEL[confidence] ?? confidence;
}

function policyValueLabel(value: string): string {
  return MODE_LABEL[value] ?? POLICY_VALUE_LABEL[value] ?? value;
}

function outcomeTone(outcome: AuditLogRecord["outcome"]) {
  if (outcome === "allowed") return "success" as const;
  if (outcome === "redacted") return "warn" as const;
  return "danger" as const;
}

function outcomeLabel(outcome: AuditLogRecord["outcome"]): string {
  if (outcome === "allowed") return "許可";
  if (outcome === "redacted") return "秘匿済み";
  if (outcome === "denied") return "拒否";
  return "ブロック";
}

export default function GovernancePage() {
  const mode = useUIStore((s) => s.mode);
  const setMode = useUIStore((s) => s.setMode);
  const policy = useGovernancePolicy();
  const auditLog = useAuditLog();

  const isLoading = policy.isLoading || auditLog.isLoading;
  const isError = policy.isError || auditLog.isError;
  const auditRows = auditLog.data ?? [];

  function switchMode(nextMode: AppMode) {
    setMode(nextMode);
  }

  return (
    <div>
      <PageHeader>
        <div>
          <PageTitle>ガバナンス</PageTitle>
          <PageSubtitle>信頼度ゲート、承認ゲート、秘匿化、監査ログ、モード分離
          </PageSubtitle>
        </div>
        <PageActions>
          <div className="flex items-center rounded-md surface p-0.5 gap-px">
            {(["inspector", "operator"] as AppMode[]).map((item) => (
              <button
                key={item}
                onClick={() => switchMode(item)}
                className={`rounded-[5px] px-3 py-1 text-[12px] font-medium transition-colors ${
                  mode === item
                    ? "bg-black/[0.05] text-fg ring-1 ring-black/[0.10]"
                    : "text-fg-muted hover:text-fg"
                }`}
              >
                {modeLabel(item)}
              </button>
            ))}
          </div>
        </PageActions>
      </PageHeader>

      {isError ? (
        <EmptyState
          icon={AlertTriangle}
          title="ガバナンスポリシーを取得できません"
          description="ポリシーと監査エンドポイントが有効な応答を返しませんでした。"
        />
      ) : isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-[260px] rounded-lg" />
          <Skeleton className="h-[260px] rounded-lg" />
          <Skeleton className="h-[360px] rounded-lg lg:col-span-2" />
        </div>
      ) : policy.data ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>信頼度ゲート</CardTitle>
                  <CardDescription>高リスク承認には強い根拠が必要です。</CardDescription>
                </div>
                <Shield className="size-4 text-fg-subtle" />
              </CardHeader>
              <CardBody className="space-y-3 text-[12.5px] text-fg-muted">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>高リスク段階</span>
                  <span className="break-all font-mono text-fg sm:text-right">
                    {policy.data.high_risk_tiers.map(riskTierLabel).join(", ")}
                  </span>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>必要な信頼度</span>
                  <span className="break-all font-mono text-fg sm:text-right">
                    {policy.data.confidence_gate.high_risk_requires.map(confidenceLabel).join(", ")}
                  </span>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>ブロック</span>
                  <span className="break-all font-mono text-fg sm:text-right">
                    {policy.data.confidence_gate.blocks.map(confidenceLabel).join(", ")}
                  </span>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>承認ゲート</CardTitle>
                  <CardDescription>承認状態を変更できるのは運用者モードだけです。</CardDescription>
                </div>
                <LockKeyhole className="size-4 text-fg-subtle" />
              </CardHeader>
              <CardBody className="space-y-3 text-[12.5px] text-fg-muted">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>運用者が必要</span>
                  <StatusPill tone={boolTone(policy.data.approval_gate.operator_required)} dot={false}>
                    {boolLabel(policy.data.approval_gate.operator_required, "必須", "未設定")}
                  </StatusPill>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>PMの高リスク承認</span>
                  <StatusPill tone={boolTone(policy.data.approval_gate.pm_agent_may_approve_high_risk)} dot={false}>
                    {boolLabel(policy.data.approval_gate.pm_agent_may_approve_high_risk)}
                  </StatusPill>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>アプリ内ポリシー変更</span>
                  <StatusPill tone={boolTone(policy.data.approval_gate.policy_changes_allowed_in_app)} dot={false}>
                    {boolLabel(policy.data.approval_gate.policy_changes_allowed_in_app)}
                  </StatusPill>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>生の根拠</CardTitle>
                  <CardDescription>生ペイロードへのアクセスは既定で拒否されます。</CardDescription>
                </div>
                <FileKey className="size-4 text-fg-subtle" />
              </CardHeader>
              <CardBody className="space-y-3 text-[12.5px] text-fg-muted">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>秘匿化</span>
                  <StatusPill tone={boolTone(policy.data.redaction.enforced)} dot={false}>
                    {boolLabel(policy.data.redaction.enforced, "適用中", "未適用")}
                  </StatusPill>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>生データの既定</span>
                  <span className="break-all font-mono text-fg sm:text-right">{policyValueLabel(policy.data.redaction.raw_default)}</span>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>生データモード</span>
                  <span className="break-all font-mono text-fg sm:text-right">
                    {policy.data.redaction.raw_allowed_modes.map(modeLabel).join(", ")}
                  </span>
                </div>
              </CardBody>
            </Card>
          </div>

          <Card className="mb-6">
            <CardHeader>
              <div>
                <CardTitle>モード別権限</CardTitle>
                <CardDescription>PMは低リスク作業の推奨、ドラフト、委任ができます。高リスク操作の承認、ポリシー変更、生の根拠公開はできません。
                </CardDescription>
              </div>
              <ListChecks className="size-4 text-fg-subtle" />
            </CardHeader>
            <CardBody className="scrollbar-none overflow-x-auto">
              <table className="w-full min-w-[760px] text-[12px]">
                <thead>
                  <tr className="border-b border-black/[0.08] text-left text-[10.5px] uppercase tracking-wider text-fg-subtle">
                    <th className="py-2 pr-3 font-medium">モード</th>
                    <th className="py-2 pr-3 font-medium">推奨</th>
                    <th className="py-2 pr-3 font-medium">ドラフト</th>
                    <th className="py-2 pr-3 font-medium">低リスクを委任</th>
                    <th className="py-2 pr-3 font-medium">承認を判断</th>
                    <th className="py-2 pr-3 font-medium">高リスクを承認</th>
                    <th className="py-2 pr-3 font-medium">ポリシー変更</th>
                    <th className="py-2 pr-3 font-medium">生の根拠</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06]">
                  {policy.data.mode_capabilities.map((row) => (
                    <tr key={row.mode}>
                      <td className="py-2.5 pr-3 font-mono text-fg">{modeLabel(row.mode)}</td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_recommend)} dot={false}>{boolLabel(row.can_recommend)}</StatusPill></td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_draft)} dot={false}>{boolLabel(row.can_draft)}</StatusPill></td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_delegate_low_risk)} dot={false}>{boolLabel(row.can_delegate_low_risk)}</StatusPill></td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_decide_approvals)} dot={false}>{boolLabel(row.can_decide_approvals)}</StatusPill></td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_approve_high_risk)} dot={false}>{boolLabel(row.can_approve_high_risk)}</StatusPill></td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_change_policy)} dot={false}>{boolLabel(row.can_change_policy)}</StatusPill></td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_access_raw_evidence)} dot={false}>{boolLabel(row.can_access_raw_evidence)}</StatusPill></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>監査ログ</CardTitle>
                <CardDescription>追記専用の監査証跡。 {policy.data.audit.records_count}件、 {policy.data.audit.denied_count}拒否またはブロック。
                </CardDescription>
              </div>
            </CardHeader>
            <CardBody className="space-y-2">
              {auditRows.slice(0, 10).map((entry) => (
                <div
                  key={entry.audit_id}
                  className="surface-2 hairline flex flex-col gap-2.5 rounded-md px-3 py-2.5 sm:flex-row sm:items-start sm:gap-3"
                >
                  <StatusPill tone={outcomeTone(entry.outcome)} dot={false}>
                    {outcomeLabel(entry.outcome)}
                  </StatusPill>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[12px] text-fg">{entry.action}</span>
                      <span className="font-mono text-[11px] text-fg-subtle">
                        {entry.target_type}:{entry.target_id}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-fg-muted leading-5">
                      {entry.reason}
                    </p>
                  </div>
                  <div className="shrink-0 sm:text-right">
                    <p className="font-mono text-[11px] text-fg-subtle">
                      {modeLabel(entry.actor_mode)}
                    </p>
                    <p className="text-[11px] text-fg-subtle">
                      {formatRelativeTime(entry.occurred_at)}
                    </p>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        </>
      ) : null}
    </div>
  );
}
