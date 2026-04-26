"use client";

import type { FormEvent } from "react";
import { Boxes, FileSearch, Play, ShieldAlert } from "lucide-react";
import { Button, Card, CardBody, CardHeader, CardTitle } from "@/components/ui";
import { cn } from "@/lib/utils";

export type PMAgentRunFormValues = {
  goal_id: string;
  intent: string;
  action_type: string;
};

type Preset = {
  action_type: string;
  intent: string;
  label: string;
  note: string;
  icon: typeof ShieldAlert;
};

const PRESETS: Preset[] = [
  {
    action_type: "production_deploy",
    intent:
      "有料ベータ公開のデプロイ判断パケットを準備し、ガバナンスレビューで停止する。",
    label: "本番デプロイ",
    note: "人間レビュー",
    icon: ShieldAlert,
  },
  {
    action_type: "build_context",
    intent:
      "有料ベータ公開のPMコンテキストを作成し、次の安全なステップを提案する。",
    label: "コンテキスト構築",
    note: "許可済みステップ",
    icon: FileSearch,
  },
  {
    action_type: "approval_draft",
    intent: "現在の目標コンテキストから承認パケットをドラフトする。",
    label: "承認ドラフト",
    note: "ドラフトのみ",
    icon: Boxes,
  },
];

export function PMAgentRunForm({
  values,
  onChange,
  onSubmit,
  pending,
  className,
}: {
  values: PMAgentRunFormValues;
  onChange: (values: PMAgentRunFormValues) => void;
  onSubmit: () => void;
  pending?: boolean;
  className?: string;
}) {
  function update<K extends keyof PMAgentRunFormValues>(
    key: K,
    value: PMAgentRunFormValues[K],
  ) {
    onChange({ ...values, [key]: value });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <Card className={className}>
      <CardHeader className="items-start">
        <div className="min-w-0">
          <CardTitle>PMエージェントを実行</CardTitle>
          <p className="mt-1.5 text-[12px] leading-relaxed text-fg-muted">
            特権操作は承認ドラフトに変換され、レジストリツールはメタデータのみとして扱われます。
          </p>
        </div>
      </CardHeader>
      <CardBody>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-2">
            <label
              htmlFor="pm-agent-goal"
              className="text-[11px] font-medium uppercase tracking-wider text-fg-subtle"
            >
              目標ID
            </label>
            <input
              id="pm-agent-goal"
              value={values.goal_id}
              onChange={(event) => update("goal_id", event.target.value)}
              className="min-h-9 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 text-[13px] text-fg outline-none transition-colors focus:border-[var(--color-border-strong)]"
              placeholder="goal-paid-beta-launch"
              autoComplete="off"
            />
          </div>

          <div className="grid gap-2">
            <label
              htmlFor="pm-agent-intent"
              className="text-[11px] font-medium uppercase tracking-wider text-fg-subtle"
            >
              意図
            </label>
            <textarea
              id="pm-agent-intent"
              rows={4}
              value={values.intent}
              onChange={(event) => update("intent", event.target.value)}
              className="min-h-28 resize-none rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-2 text-[13px] leading-relaxed text-fg outline-none transition-colors placeholder:text-fg-subtle focus:border-[var(--color-border-strong)]"
              placeholder="安全な公開判断パケットを準備します。"
            />
          </div>

          <div className="grid gap-2">
            <label
              htmlFor="pm-agent-action"
              className="text-[11px] font-medium uppercase tracking-wider text-fg-subtle"
            >
              アクション種別
            </label>
            <input
              id="pm-agent-action"
              list="pm-agent-action-types"
              value={values.action_type}
              onChange={(event) => update("action_type", event.target.value)}
              className="min-h-9 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 font-mono text-[13px] text-fg outline-none transition-colors focus:border-[var(--color-border-strong)]"
              placeholder="production_deploy"
              autoComplete="off"
            />
            <datalist id="pm-agent-action-types">
              {PRESETS.map((preset) => (
                <option
                  key={preset.action_type}
                  value={preset.action_type}
                  label={preset.label}
                />
              ))}
              <option value="external_send" label="外部送信" />
              <option value="credential_request" label="認証情報リクエスト" />
            </datalist>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            {PRESETS.map((preset) => {
              const Icon = preset.icon;
              const active = values.action_type === preset.action_type;
              return (
                <button
                  key={preset.action_type}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...values,
                      action_type: preset.action_type,
                      intent: preset.intent,
                    })
                  }
                  className={cn(
                    "flex min-h-[68px] items-start gap-2 rounded-md border px-3 py-2 text-left transition-colors",
                    active
                      ? "border-[var(--color-border-strong)] bg-black/[0.04]"
                      : "border-[var(--color-border)] bg-[var(--color-surface-2)] hover:bg-black/[0.03]",
                  )}
                >
                  <Icon className="mt-0.5 size-3.5 shrink-0 text-fg-muted" aria-hidden />
                  <span className="min-w-0">
                    <span className="block break-all font-mono text-[11.5px] font-medium text-fg">
                      {preset.label}
                    </span>
                    <span className="mt-1 block text-[11px] text-fg-subtle">
                      {preset.note}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <Button
            type="submit"
            variant="primary"
            loading={pending}
            disabled={!values.goal_id.trim() || !values.intent.trim()}
            className="w-full"
          >
            <Play size={14} aria-hidden />実行
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
