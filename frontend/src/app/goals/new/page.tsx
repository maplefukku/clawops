"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  ClipboardList,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Button, PageHeader, PageSubtitle, PageTitle } from "@/components/ui";
import { useCreateGoal, type CreateGoalInput } from "@/hooks/useFounderHQ";
import { cn } from "@/lib/utils";

const AI_SCOPE = ["調査", "仕様", "実装", "QA", "ドキュメント"];
const APPROVAL_ACTIONS = [
  "本番デプロイ",
  "外部送信",
  "決済",
  "データ削除",
  "認証情報リクエスト",
  "予算超過",
  "大幅なスコープ変更",
  "新しい特権エージェント",
];
const QUALITY_CRITERIA = [
  "モバイル対応",
  "基本SEO設定済み",
  "フォーム送信検証済み",
  "Lighthouse 90+",
  "レビュー根拠を添付",
];

type Preview = {
  title: string;
  deadline: string;
  desiredOutcome: string;
  participants: string;
  aiScope: string[];
  approvals: string[];
  quality: string[];
  constraints: string;
};

export default function NewGoalPage() {
  const router = useRouter();
  const createGoal = useCreateGoal();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const missionPreview = useMemo(
    () => [
      "成功基準と承認ゲートを明確化",
      "要件階層を生成",
      "ミッション計画とタスク契約を作成",
      "自律範囲内で低リスクAI作業を割り当て",
      "停止中または特権操作の判断を受信箱へ準備",
    ],
    [],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextPreview = {
      title: String(formData.get("goal") ?? "").trim(),
      deadline: String(formData.get("deadline") ?? "").trim(),
      desiredOutcome: String(formData.get("desired_outcome") ?? "").trim(),
      participants: String(formData.get("participants") ?? "").trim(),
      aiScope: formData.getAll("ai_scope").map(String),
      approvals: formData.getAll("approval_actions").map(String),
      quality: formData.getAll("quality").map(String),
      constraints: String(formData.get("constraints") ?? "").trim(),
    };
    setPreview(nextPreview);

    if (!nextPreview.title) {
      setSubmitError("目標を入力してください。");
      return;
    }

    const payload: CreateGoalInput = {
      title: nextPreview.title,
      description: buildGoalDescription(nextPreview),
      desired_outcome: nextPreview.desiredOutcome || null,
      target_end_at: toIsoDateTime(nextPreview.deadline),
      success_criteria: nextPreview.quality,
    };

    try {
      setSubmitError(null);
      const created = await createGoal.mutateAsync(payload);
      router.push(`/goals/${created.goal.goal_id}`);
    } catch (error) {
      setSubmitError(errorMessage(error));
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader>
        <div>
          <PageTitle>新しい目標</PageTitle>
          <PageSubtitle>PMが計画する前に、意図、参加者、権限、期限、品質基準を定義します。
          </PageSubtitle>
        </div>
        <Link
          href="/goals"
          className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-fg-muted hover:bg-black/[0.04] hover:text-fg"
        >
          <ArrowLeft size={14} aria-hidden />目標
        </Link>
      </PageHeader>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]"
      >
        <div className="space-y-4">
          <FormSection
            icon={ClipboardList}
            title="目標"
            description="PMが作業を組み立てる中心となる成果です。"
          >
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-fg-subtle">目標
              </span>
              <textarea
                name="goal"
                rows={5}
                required
                defaultValue="品質基準を下げずに有料ベータを公開する"
                className={fieldClass("min-h-[120px] resize-y py-2")}
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-fg-subtle">期限
                </span>
                <input
                  name="deadline"
                  type="datetime-local"
                  className={fieldClass()}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-fg-subtle">望む成果
                </span>
                <input
                  name="desired_outcome"
                  defaultValue="最初の有料ベータユーザー10名が安全に購入できる"
                  className={fieldClass()}
                />
              </label>
            </div>
          </FormSection>

          <FormSection
            icon={Users}
            title="参加者"
            description="PMが割り当て、レビュー、エスカレーションできる人間とAIエージェント。"
          >
            <textarea
              name="participants"
              rows={5}
              defaultValue={`創業者: 週5時間、プロダクト方針、最終承認
ライターエージェント: コピーとリリースノート
開発エージェント: 実装、デプロイ権限なし
QAエージェント: レビュー契約とスモークテスト`}
              className={fieldClass("min-h-[116px] resize-y py-2 font-mono text-[12px]")}
            />
          </FormSection>

          <FormSection
            icon={Bot}
            title="AI委任範囲"
            description="PMが人間の逐次指示なしに開始または割り当てできる作業範囲。"
          >
            <CheckboxGrid name="ai_scope" options={AI_SCOPE} defaultChecked />
          </FormSection>

          <FormSection
            icon={ShieldCheck}
            title="人間の承認が必要"
            description="PMが停止して受信箱へ上げる必要がある特権操作。"
          >
            <CheckboxGrid
              name="approval_actions"
              options={APPROVAL_ACTIONS}
              defaultChecked
            />
          </FormSection>

          <FormSection
            icon={CheckCircle2}
            title="品質基準"
            description="PMが成果物を受け入れる前に使うレビュー基準。"
          >
            <CheckboxGrid name="quality" options={QUALITY_CRITERIA} defaultChecked />
          </FormSection>

          <FormSection
            icon={Sparkles}
            title="詳細制約"
            description="予算、ブランド、法務、セキュリティ、禁止操作、依存関係、必須形式。"
          >
            <textarea
              name="constraints"
              rows={5}
              defaultValue={`主要画面では生ログを表示しない。
本番デプロイと外部送信には承認が必要。
創業者へ割り込む前に可逆な作業を優先する。
AIエージェントに認証情報アクセスを与えない。`}
              className={fieldClass("min-h-[116px] resize-y py-2 font-mono text-[12px]")}
            />
          </FormSection>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <section className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
            <p className="text-[13px] font-semibold text-fg">PM計画プレビュー</p>
            <ol className="mt-3 space-y-2">
              {missionPreview.map((item, index) => (
                <li key={item} className="flex gap-2 text-[12.5px] text-fg-muted">
                  <span className="mt-0.5 text-fg-subtle">{index + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
            <Button
              type="submit"
              variant="primary"
              className="mt-4 w-full"
              loading={createGoal.isPending}
            >
              {createGoal.isPending ? "目標を保存中" : "目標を保存して計画開始"}
            </Button>
            {submitError && (
              <p
                role="alert"
                className="mt-3 rounded-md bg-red-50 px-3 py-2 text-[12px] leading-relaxed text-red-700 ring-1 ring-red-200"
              >
                {submitError}
              </p>
            )}
          </section>

          {preview && (
            <section className="surface-2 rounded-lg p-4 ring-1 ring-emerald-400/20">
              <p className="text-[13px] font-semibold text-fg">目標プレビュー
              </p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-fg-muted">PMが要件、ミッション、タスク契約、レビュー、受信箱の判断を生成できるだけの構造があります。
              </p>
              <div className="mt-3 space-y-2 text-[12px]">
                <PreviewRow label="目標" value={preview.title || "無題"} />
                <PreviewRow label="成果" value={preview.desiredOutcome || "未設定"} />
                <PreviewRow label="AI範囲" value={preview.aiScope.join(", ")} />
                <PreviewRow label="承認" value={`${preview.approvals.length}件の承認ゲート`} />
                <PreviewRow label="品質" value={`${preview.quality.length}件の品質チェック`} />
              </div>
            </section>
          )}

          <section className="rounded-lg border border-black/[0.08] px-4 py-3">
            <p className="text-[12px] font-medium text-fg-subtle">人間による制御
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-fg-muted">PMは計画、低リスク作業の割り当て、成果物レビュー、ローカル再計画ができます。ただし承認ゲート対象の操作では停止します。
            </p>
          </section>
        </aside>
      </form>
    </div>
  );
}

function FormSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
      <div className="mb-4 flex items-start gap-3">
        <div className="grid size-8 shrink-0 place-items-center rounded-md bg-black/[0.04] text-fg-muted">
          <Icon size={15} aria-hidden />
        </div>
        <div>
          <h2 className="text-[15px] font-semibold text-fg">{title}</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">
            {description}
          </p>
        </div>
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function CheckboxGrid({
  name,
  options,
  defaultChecked,
}: {
  name: string;
  options: string[];
  defaultChecked?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {options.map((option) => (
        <label
          key={option}
          className="flex min-h-9 items-center gap-2 rounded-md border border-black/[0.08] bg-white px-3 text-[12.5px] text-fg-muted"
        >
          <input
            name={name}
            type="checkbox"
            value={option}
            defaultChecked={defaultChecked}
            className="size-3.5 accent-[var(--color-brand)]"
          />
          <span>{option.replace(/_/g, " ")}</span>
        </label>
      ))}
    </div>
  );
}

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[82px_minmax(0,1fr)] gap-2">
      <span className="text-fg-subtle">{label}</span>
      <span className="truncate text-fg-muted">{value}</span>
    </div>
  );
}

function buildGoalDescription(preview: Preview) {
  return [
    preview.title,
    preview.participants ? `参加者:\n${preview.participants}` : null,
    preview.aiScope.length > 0
      ? `AI委任範囲: ${preview.aiScope.join(", ")}`
      : null,
    preview.approvals.length > 0
      ? `人間承認が必要: ${preview.approvals.join(", ")}`
      : null,
    preview.constraints ? `制約:\n${preview.constraints}` : null,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function toIsoDateTime(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function errorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return `目標を保存できませんでした: ${error.message}`;
  }
  return "目標を保存できませんでした。";
}

function fieldClass(extra?: string) {
  return cn(
    "w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-[13px] text-fg outline-none placeholder:text-fg-subtle focus:border-[var(--color-border-strong)]",
    "min-h-9",
    extra,
  );
}
