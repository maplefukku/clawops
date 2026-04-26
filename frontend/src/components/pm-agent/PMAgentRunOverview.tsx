"use client";

import { AlertTriangle, CheckCircle2, ClipboardCheck, Link2, ShieldAlert } from "lucide-react";
import { StatusPill, type StatusTone } from "@/components/badges/StatusPill";
import { RiskBadge } from "@/components/badges/RiskBadge";
import {
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  EmptyState,
} from "@/components/ui";
import type {
  PMAgentApprovalDraft,
  PMAgentRunArtifacts,
  PMAgentLinkedRecords,
  PMAgentRunResult,
} from "@/lib/pm-agent/types";

function statusTone(status: PMAgentRunResult["status"]): StatusTone {
  if (status === "execute_allowed_step") return "success";
  if (status === "human_review_required") return "warn";
  return "danger";
}

function guardrailTone(status: string): StatusTone {
  if (status === "allowed") return "success";
  if (status === "human_review_required") return "warn";
  return "danger";
}

function yesNo(value: boolean): string {
  return value ? "はい" : "いいえ";
}

function formatRunStatus(status: string): string {
  const labels: Record<string, string> = {
    execute_allowed_step: "許可済みステップ実行",
    human_review_required: "人間レビューが必要",
    blocked: "ブロック済み",
    pending: "保留中",
    ask_human: "人間に確認",
  };
  return labels[status] ?? status;
}

function formatGuardrailStatus(status: string): string {
  const labels: Record<string, string> = {
    allowed: "許可済み",
    human_review_required: "人間レビューが必要",
    blocked: "ブロック済み",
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
    pm_next_action: "PMの次アクション",
  };
  return actionType ? (labels[actionType] ?? actionType) : actionType;
}

function formatActorLabel(value: string | null | undefined): string | null | undefined {
  const labels: Record<string, string> = {
    "pm-agent": "PMエージェント",
    "PM Agent": "PMエージェント",
    Operator: "運用者",
  };
  return value ? (labels[value] ?? value) : value;
}

function formatHandoffType(value: string | null | undefined): string | null | undefined {
  const labels: Record<string, string> = {
    human_review: "人間レビュー",
    agent_assignment: "エージェント割り当て",
    pm_followup: "PMフォローアップ",
  };
  return value ? (labels[value] ?? value) : value;
}

function formatPathLabel(label: string): string {
  const labels: Record<string, string> = {
    traces: "トレース",
    snapshots: "スナップショット",
    vector_memory: "ベクトルメモリ",
    approvals: "承認",
  };
  return labels[label] ?? label;
}

function Metric({
  label,
  value,
  mono,
}: {
  label: string;
  value: string | number | null | undefined;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="break-all text-[11px] uppercase leading-tight tracking-wider text-fg-subtle">
        {label}
      </p>
      <p
        className={
          mono
            ? "mt-1 break-all font-mono text-[12px] font-medium text-fg"
            : "mt-1 text-[13px] font-medium text-fg"
        }
      >
        {value ?? "なし"}
      </p>
    </div>
  );
}

function RecordCount({
  label,
  ids,
}: {
  label: string;
  ids: string[];
}) {
  return (
    <details className="border-t border-black/[0.08] py-2 first:border-t-0">
      <summary className="cursor-pointer list-none text-[12px] font-medium text-fg">
        <span className="inline-flex w-full items-center justify-between gap-3">
          <span>{label}</span>
          <span className="font-mono text-[11px] text-fg-subtle">{ids.length}</span>
        </span>
      </summary>
      {ids.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {ids.slice(0, 18).map((id) => (
            <span
              key={id}
              className="max-w-full break-all rounded bg-black/[0.04] px-1.5 py-1 font-mono text-[10.5px] text-fg-muted"
            >
              {id}
            </span>
          ))}
          {ids.length > 18 ? (
            <span className="rounded bg-black/[0.04] px-1.5 py-1 font-mono text-[10.5px] text-fg-muted">
              +{ids.length - 18}
            </span>
          ) : null}
        </div>
      ) : null}
    </details>
  );
}

function LinkedRecords({ records }: { records: PMAgentLinkedRecords }) {
  return (
    <Card>
      <CardHeader className="items-start">
        <div className="min-w-0">
          <CardTitle>関連レコード</CardTitle>
          <p className="mt-1.5 break-all font-mono text-[11px] text-fg-subtle">
            {records.goal_id}
          </p>
        </div>
        <Link2 className="size-4 shrink-0 text-fg-subtle" aria-hidden />
      </CardHeader>
      <CardBody className="py-2">
        <RecordCount label="ミッション" ids={records.mission_ids} />
        <RecordCount label="要件" ids={records.requirement_ids} />
        <RecordCount label="タスク契約" ids={records.task_contract_ids} />
        <RecordCount label="割り当て" ids={records.assignment_ids} />
        <RecordCount label="判断" ids={records.decision_ids} />
        <RecordCount label="成果物" ids={records.deliverable_ids} />
        <RecordCount label="根拠参照" ids={records.evidence_refs} />
      </CardBody>
    </Card>
  );
}

function ArtifactReadback({ artifacts }: { artifacts: PMAgentRunArtifacts }) {
  const paths = [
    ["traces", artifacts.readback_paths.traces],
    ["snapshots", artifacts.readback_paths.snapshots],
    ["vector_memory", artifacts.readback_paths.vector_memory_search],
    ["approvals", artifacts.readback_paths.approvals],
  ] as const;

  return (
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3">
      <div className="flex items-center gap-2">
        <Link2 className="size-3.5 text-fg-subtle" aria-hidden />
        <h2 className="text-[12px] font-medium text-fg">成果物参照</h2>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Metric label="承認ドラフトID" value={artifacts.approval_draft_id} mono />
        <Metric label="承認ID" value={artifacts.approval_id} mono />
      </div>
      <div className="mt-3 space-y-1.5">
        {paths.map(([label, path]) => (
          <a
            key={label}
            href={path}
            target="_blank"
            rel="noreferrer"
            className="block break-all font-mono text-[11px] text-fg-muted underline decoration-black/20 underline-offset-2 hover:text-fg"
          >
            {formatPathLabel(label)}: {path}
          </a>
        ))}
      </div>
    </div>
  );
}

function ApprovalDraft({ draft }: { draft: PMAgentApprovalDraft | null }) {
  return (
    <Card>
      <CardHeader className="items-start">
        <div className="min-w-0">
          <CardTitle>承認ドラフト</CardTitle>
          <p className="mt-1.5 text-[12px] text-fg-muted">
            {draft
              ? formatRunStatus(draft.recommended_decision)
              : "この実行には承認ドラフトがありません。"}
          </p>
        </div>
        <ClipboardCheck className="size-4 shrink-0 text-fg-subtle" aria-hidden />
      </CardHeader>
      <CardBody>
        {draft ? (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Metric label="ドラフトID" value={draft.draft_id} mono />
              <Metric label="アクション種別" value={formatActionType(draft.action_type)} mono />
              <Metric label="ステータス" value={formatRunStatus(draft.status)} mono />
              <Metric label="要求元" value={formatActorLabel(draft.requested_by_actor_id)} mono />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {draft.risk_tier !== "unknown" ? <RiskBadge tier={draft.risk_tier} /> : null}
              <StatusPill tone="warn" dot={false}>
                人間に確認
              </StatusPill>
            </div>
            <p className="text-[12.5px] leading-relaxed text-fg-muted">{draft.why}</p>
          </div>
        ) : (
          <EmptyState
            icon={CheckCircle2}
            title="人間判断は不要"
            description="この実行では承認パケットのドラフトは作成されませんでした。"
            className="py-8"
          />
        )}
      </CardBody>
    </Card>
  );
}

export function PMAgentRunOverview({
  result,
  errorMessage,
}: {
  result: PMAgentRunResult | null;
  errorMessage?: string | null;
}) {
  if (!result) {
    return (
      <Card className="min-h-[360px]">
        <CardBody>
          <EmptyState
            icon={ShieldAlert}
            title={errorMessage ? "実行に失敗しました" : "実行結果はまだありません"}
            description={
              errorMessage ??
              "目標ID、意図、アクション種別を入力してPMエージェントの境界を確認してください。"
            }
            className="py-14"
          />
        </CardBody>
      </Card>
    );
  }

  const approvalDraft = result.planned_action?.approval_draft ?? null;
  const toolExecuted = result.planned_action?.tool_execution_performed ?? false;
  const privilegedStopped =
    result.guardrails.privileged && !result.guardrails.execution_authorized;

  return (
    <div className="grid gap-4 2xl:grid-cols-2">
      <Card>
        <CardHeader className="items-start">
          <div className="min-w-0">
            <CardTitle>実行結果</CardTitle>
            <p className="mt-1.5 break-all font-mono text-[11px] text-fg-subtle">
              {result.run_id}
            </p>
          </div>
          <StatusPill
            tone={statusTone(result.status)}
            className="max-w-full break-all whitespace-normal"
          >
            {formatRunStatus(result.status)}
          </StatusPill>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Metric label="トレースID" value={result.trace_id} mono />
            <Metric label="スナップショットID" value={result.snapshot_id} mono />
            <Metric label="アクション種別" value={formatActionType(result.action_type)} mono />
            <Metric label="メモリレコード" value={result.memory_record_ids.length} />
          </div>
          <ArtifactReadback artifacts={result.artifacts} />
          <div>
            <h2 className="text-[13px] font-medium text-fg">{result.report.title}</h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-fg-muted">
              {result.report.summary}
            </p>
          </div>
          {result.report.next_steps.length > 0 ? (
            <div className="space-y-1.5">
              {result.report.next_steps.slice(0, 4).map((step) => (
                <p key={step} className="text-[12px] leading-relaxed text-fg-muted">
                  {step}
                </p>
              ))}
            </div>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="items-start">
          <div className="min-w-0">
            <CardTitle>ガードレール</CardTitle>
            <p className="mt-1.5 break-all font-mono text-[11px] text-fg-subtle">
              {result.guardrails.policy_version}
            </p>
          </div>
          <StatusPill
            tone={guardrailTone(result.guardrails.status)}
            className="max-w-full break-all whitespace-normal"
          >
            {formatGuardrailStatus(result.guardrails.status)}
          </StatusPill>
        </CardHeader>
        <CardBody className="space-y-4">
          {privilegedStopped ? (
            <div
              role="status"
              className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] leading-relaxed text-amber-800"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <p>
                  特権操作は実行されませんでした。実行承認、実行予定、ツール実行はいずれも無効です。
                </p>
              </div>
            </div>
          ) : (
            <div
              role="status"
              className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] leading-relaxed text-emerald-800"
            >
              モック実行境界: 外部ツール実行は {yesNo(toolExecuted)} のままです。
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Metric label="特権対象" value={yesNo(result.guardrails.privileged)} mono />
            <Metric
              label="人間レビュー必須"
              value={yesNo(result.guardrails.human_review_required)}
              mono
            />
            <Metric
              label="実行承認済み"
              value={yesNo(result.guardrails.execution_authorized)}
              mono
            />
            <Metric
              label="ツール実行済み"
              value={yesNo(toolExecuted)}
              mono
            />
            <Metric
              label="正規化済み特権操作"
              value={formatActionType(result.guardrails.canonical_privileged_action)}
              mono
            />
            <Metric
              label="正規化済みアクション種別"
              value={formatActionType(result.guardrails.normalized_action_type)}
              mono
            />
          </div>
          <div className="space-y-1.5">
            {result.guardrails.reasons.map((reason) => (
              <p key={reason} className="text-[12px] leading-relaxed text-fg-muted">
                {reason}
              </p>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="items-start">
          <div className="min-w-0">
            <CardTitle>引き継ぎ</CardTitle>
            <p className="mt-1.5 text-[12px] text-fg-muted">
              {formatActorLabel(result.handoff?.target_label) ?? "引き継ぎ先なし"}
            </p>
          </div>
          {result.handoff?.risk_tier && result.handoff.risk_tier !== "unknown" ? (
            <RiskBadge tier={result.handoff.risk_tier} />
          ) : null}
        </CardHeader>
        <CardBody>
          {result.handoff ? (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Metric label="引き継ぎID" value={result.handoff.handoff_id} mono />
                <Metric
                  label="引き継ぎ種別"
                  value={formatHandoffType(result.handoff.handoff_type)}
                  mono
                />
                <Metric label="ミッションID" value={result.handoff.mission_id} mono />
                <Metric
                  label="割り当てID"
                  value={result.handoff.assignment_id}
                  mono
                />
              </div>
              <p className="text-[12.5px] leading-relaxed text-fg-muted">
                {result.handoff.rationale}
              </p>
            </div>
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title="引き継ぎなし"
              description="PMエージェントは引き継ぎ先を選択しませんでした。"
              className="py-8"
            />
          )}
        </CardBody>
      </Card>

      <ApprovalDraft draft={approvalDraft} />

      {result.context ? (
        <div className="2xl:col-span-2">
          <LinkedRecords records={result.context.linked_records} />
        </div>
      ) : null}
    </div>
  );
}
