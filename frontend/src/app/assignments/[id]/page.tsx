"use client";

import Link from "next/link";
import { type ReactNode, useMemo } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  ClipboardCheck,
  FileText,
  GitBranch,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { StatusPill, type StatusTone } from "@/components/badges/StatusPill";
import {
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  EmptyState,
  PageActions,
  PageHeader,
  PageSubtitle,
  PageTitle,
} from "@/components/ui";
import {
  ASSIGNMENT_STATUS_LABEL,
  REVIEW_STATE_LABEL,
  isAssignmentOverdue,
} from "@/lib/assignment-views";
import { pmState, type OperationalAssignment } from "@/lib/mock-pm-state";
import { formatRelativeTime } from "@/lib/utils";
import { useFounderHQ } from "@/hooks/useFounderHQ";
import { RISK_LABEL } from "@/lib/risk";

const STATUS_TONE: Record<OperationalAssignment["status"], StatusTone> = {
  assigned: "info",
  accepted: "info",
  in_progress: "running",
  submitted: "info",
  under_review: "warn",
  needs_revision: "danger",
  done: "success",
  blocked: "danger",
  waiting_on_human: "warn",
  failed: "danger",
  reassigned: "muted",
};

const REVIEW_TONE: Record<OperationalAssignment["review_state"], StatusTone> = {
  not_submitted: "muted",
  submitted: "info",
  automated_review: "running",
  pm_review: "running",
  peer_review: "running",
  human_review: "warn",
  needs_revision: "danger",
  accepted: "success",
  rejected: "danger",
  blocked_by_policy: "danger",
};

const RISK_TONE = {
  green: "success",
  yellow: "warn",
  orange: "warn",
  red: "danger",
} satisfies Record<string, StatusTone>;

const REVIEW_TYPE_LABEL: Record<string, string> = {
  pm_review: "PMレビュー",
  peer_agent_review: "ピアエージェントレビュー",
  human_review: "人間レビュー",
  automated_quality_gate: "自動品質ゲート",
  security_review: "セキュリティレビュー",
  legal_review: "法務レビュー",
  final_acceptance: "最終受け入れ",
};

const REVIEW_RESULT_LABEL: Record<string, string> = {
  accepted: "受け入れ済み",
  needs_revision: "要修正",
  rejected: "却下",
  escalated: "エスカレーション",
  blocked_by_policy: "ポリシーでブロック",
  requires_human_decision: "人間判断が必要",
};

const VERIFICATION_METHOD_LABEL: Record<string, string> = {
  human_acceptance: "人間の受け入れ確認",
  pm_review: "PMレビュー",
  automated_test: "自動テスト",
  quality_gate: "品質ゲート",
  scenario_eval: "シナリオ評価",
  evidence_review: "根拠レビュー",
  production_observation: "本番観察",
};

function reviewTypeLabel(type: string): string {
  return REVIEW_TYPE_LABEL[type] ?? type;
}

function reviewResultLabel(result: string): string {
  return REVIEW_RESULT_LABEL[result] ?? result;
}

function verificationMethodLabel(method: string): string {
  return VERIFICATION_METHOD_LABEL[method] ?? method;
}

function assigneeTypeLabel(type: string) {
  if (type === "human") return "人間";
  if (type === "ai_agent") return "AIエージェント";
  if (type === "system") return "システム";
  return type;
}

function ownerLabel(id: string) {
  if (id === "founder" || id === "human_founder_001") return "人間";
  if (id === "pm") return "PM";
  return id.replace(/^clawops-/, "");
}

export default function AssignmentDetailPage() {
  const params = useParams<{ id: string }>();
  const assignmentId = decodeURIComponent(String(params.id));
  const { data } = useFounderHQ();
  const goals = data?.goals ?? pmState.goals;
  const requirements = data?.requirements ?? pmState.requirements;
  const missions = data?.missions ?? pmState.missions;
  const taskContracts = data?.taskContracts ?? pmState.taskContracts;
  const assignments = data?.assignments ?? pmState.assignments;
  const reviewContracts = data?.reviewContracts ?? pmState.reviewContracts;
  const reviewResults = data?.reviewResults ?? pmState.reviewResults;

  const graph = useMemo(() => {
    const assignment = assignments.find((item) => item.id === assignmentId);
    const task = assignment
      ? taskContracts.find((item) => item.id === assignment.task_contract_id)
      : undefined;
    const mission = task
      ? missions.find((item) => item.id === task.mission_id)
      : undefined;
    const goal = task ? goals.find((item) => item.id === task.goal_id) : undefined;
    const requirement = task
      ? requirements.find((item) => item.id === task.requirement_id)
      : undefined;
    const reviewContract = task
      ? reviewContracts.find((item) => item.task_contract_id === task.id)
      : undefined;
    const reviewResult = assignment
      ? reviewResults.find((item) => item.assignment_id === assignment.id)
      : undefined;

    return { assignment, task, mission, goal, requirement, reviewContract, reviewResult };
  }, [
    assignmentId,
    assignments,
    goals,
    missions,
    requirements,
    reviewContracts,
    reviewResults,
    taskContracts,
  ]);

  const {
    assignment,
    task,
    mission,
    goal,
    requirement,
    reviewContract,
    reviewResult,
  } = graph;

  if (!assignment || !task) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <Link
          href="/assignments"
          className="inline-flex items-center gap-1.5 text-[13px] text-fg-muted hover:text-fg"
        >
          <ArrowLeft className="size-3.5" aria-hidden />割り当て一覧へ戻る
        </Link>
        <EmptyState
          icon={ClipboardCheck}
          title="割り当てが見つかりません"
          description="この割り当ては再割り当て済み、または現在のPMスナップショットから削除された可能性があります。"
          className="surface py-14"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-5">
      <PageHeader>
        <div className="min-w-0">
          <Link
            href="/assignments"
            className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-fg-muted hover:text-fg"
          >
            <ArrowLeft className="size-3.5" aria-hidden />割り当て一覧へ戻る
          </Link>
          <PageTitle>{task.title}</PageTitle>
          <PageSubtitle>
            割り当て {assignment.id} · 提出済み作業はレビューで受け入れられてから完了になります。
          </PageSubtitle>
        </div>
        <PageActions>
          <StatusPill tone={STATUS_TONE[assignment.status]}>
            {ASSIGNMENT_STATUS_LABEL[assignment.status]}
          </StatusPill>
          <StatusPill tone={REVIEW_TONE[assignment.review_state]}>
            {REVIEW_STATE_LABEL[assignment.review_state]}
          </StatusPill>
          <StatusPill tone={RISK_TONE[task.risk_tier]} dot={false}>
            リスク: {RISK_LABEL[task.risk_tier]}
          </StatusPill>
        </PageActions>
      </PageHeader>

      <Card>
        <CardBody className="grid gap-3 md:grid-cols-3">
          <ContextLink
            label="目標"
            title={goal?.title ?? task.goal_id}
            href={`/work?goal=${task.goal_id}#${task.goal_id}`}
          />
          <ContextLink
            label="ミッション"
            title={mission?.title ?? task.mission_id}
            href={`/work?mission=${task.mission_id}#${task.mission_id}`}
          />
          <ContextLink
            label="要件"
            title={requirement?.title ?? task.requirement_id}
            href="#requirement-context"
          />
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileText className="size-4 text-brand-fg" aria-hidden />
                <CardTitle>タスク契約</CardTitle>
              </div>
            </CardHeader>
            <CardBody className="space-y-5">
              <div>
                <SectionLabel>目的</SectionLabel>
                <p className="mt-1.5 text-[13px] leading-relaxed text-fg-muted">
                  {task.objective}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <DetailList title="含める範囲" items={task.scope.included} />
                <DetailList title="除外する範囲" items={task.scope.excluded} muted />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <DetailList title="受け入れ基準" items={task.acceptance_criteria} />
                <DetailList title="停止条件" items={task.stop_conditions} muted />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <DetailList title="許可ツール" items={task.allowed_tools} />
                <DetailList title="禁止ツール" items={task.forbidden_tools} muted />
              </div>
            </CardBody>
          </Card>

          <Card id="requirement-context">
            <CardHeader>
              <div className="flex items-center gap-2">
                <GitBranch className="size-4 text-brand-fg" aria-hidden />
                <CardTitle>要件コンテキスト</CardTitle>
              </div>
            </CardHeader>
            <CardBody className="grid gap-4 md:grid-cols-3">
              <ContextBlock label="目標の成果" value={goal?.desired_outcome ?? "不明"} />
              <ContextBlock label="要件" value={requirement?.title ?? task.requirement_id} />
              <ContextBlock
                label="検証"
                value={requirement ? verificationMethodLabel(requirement.verification_method) : "レビュー契約の根拠"}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ClipboardCheck className="size-4 text-brand-fg" aria-hidden />
                <CardTitle>進捗</CardTitle>
              </div>
              <StatusPill tone={isAssignmentOverdue(assignment) ? "warn" : "info"} dot={false}>期限 {formatRelativeTime(assignment.due_at)}
              </StatusPill>
            </CardHeader>
            <CardBody className="space-y-4">
              <div>
                <div className="mb-2 flex items-center justify-between gap-3 text-[12px] text-fg-muted">
                  <span>{assignment.progress_percent}% 推定進捗</span>
                  <span>チェックポイント {formatRelativeTime(assignment.next_checkpoint_at)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-black/[0.05]">
                  <div
                    className="h-full rounded-full bg-[var(--color-brand)]"
                    style={{ width: `${assignment.progress_percent}%` }}
                  />
                </div>
              </div>

              <ol className="divide-y divide-black/[0.07]">
                {assignment.progress_updates.map((update) => (
                  <li
                    key={update.id}
                    className="grid gap-2 py-3 sm:grid-cols-[8rem_minmax(0,1fr)]"
                  >
                    <span className="text-[11px] tabular-nums text-fg-subtle">
                      {formatRelativeTime(update.created_at)}
                    </span>
                    <div>
                      <p className="text-[13px] leading-relaxed text-fg-muted">
                        {update.summary}
                      </p>
                      {update.blocked && update.blocker_reason && (
                        <p className="mt-1 text-[12px] text-amber-700">ブロッカー: {update.blocker_reason}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <UserRound className="size-4 text-brand-fg" aria-hidden />
                <CardTitle>担当</CardTitle>
              </div>
            </CardHeader>
            <CardBody className="space-y-3 text-[13px]">
              <KeyValue label="名前" value={assignment.assignee.name} />
              <KeyValue label="種別" value={assigneeTypeLabel(assignment.assignee.type)} />
              <KeyValue label="役割" value={assignment.assignee.role} />
              <KeyValue label="割り当て元" value={ownerLabel(assignment.assigned_by)} />
              <div>
                <SectionLabel>割り当て理由</SectionLabel>
                <p className="mt-1.5 leading-relaxed text-fg-muted">
                  {assignment.assignment_reason}
                </p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-brand-fg" aria-hidden />
                <CardTitle>レビュー契約</CardTitle>
              </div>
            </CardHeader>
            <CardBody className="space-y-4">
              {reviewContract ? (
                <>
                  <KeyValue label="レビュワー" value={reviewContract.reviewer.name} />
                  <KeyValue label="種別" value={reviewTypeLabel(reviewContract.review_type)} />
                  <DetailList
                    title="必要な根拠"
                    items={reviewContract.evidence_required}
                    muted
                  />
                  <DetailList
                    title="基準"
                    items={reviewContract.criteria.map((criterion) => criterion.description)}
                  />
                </>
              ) : (
                <p className="text-[13px] text-fg-muted">このタスク契約にはレビュー契約が紐づいていません。
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>レビュー結果</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              {reviewResult ? (
                <>
	                  <StatusPill tone={reviewResult.result === "accepted" ? "success" : "danger"}>
	                    {reviewResultLabel(reviewResult.result)}
	                  </StatusPill>
                  <p className="text-[13px] leading-relaxed text-fg-muted">
                    {reviewResult.summary}
                  </p>
                  {reviewResult.failed_criteria.length > 0 && (
                    <DetailList
                      title="未達基準"
                      items={reviewResult.failed_criteria}
                      muted
                    />
                  )}
                  {reviewResult.revision_request && (
                    <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[13px] leading-relaxed text-amber-700">
                      {reviewResult.revision_request}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-[13px] leading-relaxed text-fg-muted">レビューはまだ未完了です。レビュー結果が受け入れられるまで、この割り当ては完了扱いにできません。
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>根拠サマリー</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3">
              {assignment.evidence_summary.map((summary) => (
                <div key={summary.title} className="rounded-lg bg-black/[0.03] px-3 py-3">
                  <p className="text-[13px] font-medium text-fg">{summary.title}</p>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-fg-muted">
                    {summary.summary}
                  </p>
                  <p className="mt-2 text-[11px] text-fg-subtle">根拠: {summary.evidence_refs.join(", ")}
                  </p>
                </div>
              ))}
              <Link
                href="/advanced/runs"
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-fg-muted hover:text-fg"
              >詳細な根拠履歴を開く
                <ArrowUpRight className="size-3" aria-hidden />
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>PMの次アクション</CardTitle>
            </CardHeader>
            <CardBody>
              <p className="text-[13px] leading-relaxed text-fg-muted">
                {assignment.pm_next_action}
              </p>
	              {assignment.blocker && (
	                <div className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[12px] leading-relaxed text-amber-700">ブロック元 {ownerLabel(assignment.blocker.owner)}: {assignment.blocker.summary}
	                </div>
	              )}
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function ContextLink({
  label,
  title,
  href,
}: {
  label: string;
  title: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-lg bg-black/[0.03] px-3 py-3 ring-1 ring-black/[0.07] transition-colors hover:bg-black/[0.05]"
    >
      <div className="text-[10.5px] uppercase tracking-wider text-fg-subtle">
        {label}
      </div>
      <div className="mt-1 flex items-start justify-between gap-2 text-[13px] font-medium leading-snug text-fg">
        <span>{title}</span>
        <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-fg-subtle group-hover:text-fg" />
      </div>
    </Link>
  );
}

function ContextBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <SectionLabel>{label}</SectionLabel>
      <p className="mt-1.5 text-[13px] leading-relaxed text-fg-muted">{value}</p>
    </div>
  );
}

function DetailList({
  title,
  items,
  muted = false,
}: {
  title: string;
  items: string[];
  muted?: boolean;
}) {
  return (
    <div>
      <SectionLabel>{title}</SectionLabel>
      <ul className="mt-2 space-y-1.5">
        {items.map((item) => (
          <li
            key={item}
            className={
              muted
                ? "text-[12.5px] leading-relaxed text-fg-muted"
                : "text-[12.5px] leading-relaxed text-fg"
            }
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function KeyValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-black/[0.05] pb-2 last:border-b-0 last:pb-0">
      <span className="text-[12px] text-fg-subtle">{label}</span>
      <span className="max-w-[70%] text-right text-[13px] leading-snug text-fg">
        {value}
      </span>
    </div>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="text-[10.5px] font-medium uppercase tracking-wider text-fg-subtle">
      {children}
    </p>
  );
}
