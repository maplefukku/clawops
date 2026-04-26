"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileEdit, SendHorizonal } from "lucide-react";
import { Button, Card, CardBody, CardHeader, CardTitle } from "@/components/ui";
import { FocusedInboxCard } from "@/components/founder/FocusedInboxCard";
import { NextConfirmable } from "@/components/founder/NextConfirmable";
import { PMContextUsed } from "@/components/founder/PMContextUsed";
import { PMConversation } from "@/components/founder/PMConversation";
import { useChatReply, useFounderHQ } from "@/hooks/useFounderHQ";
import { cn } from "@/lib/utils";
import {
  DRAFT_ACTION_DESCRIPTION,
  DRAFT_ACTION_LABEL,
  type DraftAction,
} from "@/lib/draft-action";
import type { ChatMessage } from "@/lib/mock-pm-state";

const SUGGESTED_PM_COMMANDS = [
  "何が止まっている？",
  "今週の計画を組み直して",
  "リスクを下げて",
  "優先度を変えたい",
  "目標を一時停止して",
] as const;

export default function PMPage() {
  return (
    <Suspense fallback={<PMLoading />}>
      <PMPageInner />
    </Suspense>
  );
}

function PMPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reply = useChatReply();
  const { data } = useFounderHQ();
  const transcript = useMemo(() => data?.chatTranscript ?? [], [data?.chatTranscript]);
  const [localMessages, setLocalMessages] = useState<ChatMessage[] | null>(null);
  const messages = localMessages ?? transcript;
  const [prompt, setPrompt] = useState("");
  const [pendingAction, setPendingAction] = useState<DraftAction | null>(null);
  const consumedPromptRef = useRef<string | null>(null);

  const focusId = searchParams.get("focus");
  const focusedItem = useMemo(() => {
    if (!focusId || !data) return null;
    return data.inbox.find((item) => item.id === focusId) ?? null;
  }, [focusId, data]);
  const focusedMission = useMemo(() => {
    if (!focusedItem?.mission_id || !data) return undefined;
    return data.missions.find((mission) => mission.id === focusedItem.mission_id);
  }, [focusedItem, data]);

  const latestPMMessage = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i]!.role === "pm") return messages[i];
    }
    return undefined;
  }, [messages]);

  const sendPrompt = useCallback(
    async (rawPrompt: string) => {
      const trimmed = rawPrompt.trim();
      if (!trimmed || reply.isPending) return;

      const founderMessage: ChatMessage = {
        id: `founder-${Date.now()}`,
        role: "founder",
        text: trimmed,
        created_at: new Date().toISOString(),
      };

      setLocalMessages((current) => [...(current ?? transcript), founderMessage]);
      setPrompt("");

      try {
        const pmReply = await reply.mutateAsync(trimmed);
        setLocalMessages((current) => [...(current ?? transcript), pmReply]);
      } catch {
        setLocalMessages((current) =>
          (current ?? transcript).filter((message) => message.id !== founderMessage.id),
        );
      }
    },
    [reply, transcript],
  );

  useEffect(() => {
    const initialPrompt = searchParams.get("prompt");
    if (!initialPrompt || consumedPromptRef.current === initialPrompt) return;
    consumedPromptRef.current = initialPrompt;
    void sendPrompt(initialPrompt);
    const next = focusId ? `/pm?focus=${focusId}` : "/pm";
    router.replace(next, { scroll: false });
  }, [router, searchParams, sendPrompt, focusId]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendPrompt(prompt);
  }

  function handleClearFocus() {
    router.replace("/pm", { scroll: false });
  }

  function handleConfirmDraft() {
    if (!pendingAction) return;
    void sendPrompt(pendingAction.label);
    setPendingAction(null);
  }

  return (
    <div className="grid min-h-[calc(100dvh-9rem)] grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(300px,340px)]">
      <main className="flex min-w-0 flex-col gap-4">
        <Card className="overflow-hidden">
          <CardBody className="space-y-4 p-4 sm:p-5">
            <h1 className="text-[24px] font-semibold leading-tight text-fg sm:text-[28px]">
              相談
            </h1>

            <form
              onSubmit={handleSubmit}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 transition-colors focus-within:border-[var(--color-border-strong)] sm:p-4"
            >
              <textarea
                rows={4}
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                    event.preventDefault();
                    void sendPrompt(prompt);
                  }
                }}
                placeholder="止まっていること、リスク、優先度、今週の計画についてPMに聞く..."
                className={cn(
                  "min-h-[116px] w-full resize-none border-0 bg-transparent p-0",
                  "text-[15px] leading-relaxed text-fg placeholder:text-fg-subtle outline-none",
                )}
              />
              <div className="mt-3 flex flex-col gap-3 border-t border-black/[0.08] pt-3 sm:flex-row sm:items-end sm:justify-between">
                <div
                  className="flex min-w-0 flex-wrap gap-2"
                  aria-label="PMへの候補コマンド"
                >
                  {SUGGESTED_PM_COMMANDS.map((command) => (
                    <Button
                      key={command}
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={reply.isPending}
                      onClick={() => void sendPrompt(command)}
                      className="border border-black/[0.08] bg-white/60 px-3 text-[12px] text-fg-muted hover:border-black/[0.14]"
                    >
                      {command}
                    </Button>
                  ))}
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={reply.isPending}
                  disabled={!prompt.trim()}
                  className="w-full shrink-0 sm:w-auto"
                >
                  <SendHorizonal size={14} />
                  送信
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>

        {focusedItem && (
          <FocusedInboxCard
            item={focusedItem}
            blockedMission={focusedMission}
            onClear={handleClearFocus}
          />
        )}

        <Card className="flex min-h-[440px] flex-1 flex-col overflow-hidden sm:min-h-[520px]">
          <CardHeader className="items-start">
            <CardTitle>スレッド</CardTitle>
          </CardHeader>
          <CardBody className="flex min-h-0 flex-1 p-3 sm:p-4">
            <PMConversation
              messages={messages}
              pending={reply.isPending}
              onDraftAction={(action) => setPendingAction(action)}
            />
          </CardBody>
        </Card>
      </main>

      <aside className="min-w-0 space-y-3 xl:sticky xl:top-4 xl:self-start">
        <Card>
          <CardHeader className="items-start">
            <CardTitle>下書きアクション</CardTitle>
          </CardHeader>
          <CardBody className="py-3 sm:px-4 sm:py-4">
            <NextConfirmable
              actions={latestPMMessage?.draft_actions}
              selectedId={pendingAction?.id ?? null}
              onSelect={(action) => setPendingAction(action)}
            />
          </CardBody>
        </Card>

        <PMContextUsed latestPMMessage={latestPMMessage} />
      </aside>

      {pendingAction && (
        <DraftActionConfirm
          action={pendingAction}
          onConfirm={handleConfirmDraft}
          onCancel={() => setPendingAction(null)}
          description={DRAFT_ACTION_DESCRIPTION[pendingAction.kind]}
          kindLabel={DRAFT_ACTION_LABEL[pendingAction.kind]}
        />
      )}
    </div>
  );
}

function DraftActionConfirm({
  action,
  onConfirm,
  onCancel,
  description,
  kindLabel,
}: {
  action: DraftAction;
  onConfirm: () => void;
  onCancel: () => void;
  description: string;
  kindLabel: string;
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/20 px-4 pb-6 sm:items-center sm:pb-0"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
        className="surface w-full max-w-md rounded-lg shadow-sm"
      >
        <div className="border-b border-black/[0.08] px-5 py-4">
          <div className="mb-1 flex items-center gap-2">
            <FileEdit size={13} className="text-fg-muted" />
            <span className="text-[12px] font-medium text-fg-subtle">
              下書きアクション · {kindLabel}
            </span>
          </div>
          <p className="text-[14px] font-medium leading-snug text-fg">
            {action.label}
          </p>
        </div>

        <div className="space-y-2 px-5 py-4">
          <p className="text-[12.5px] leading-relaxed text-fg-muted">
            {description}
          </p>
          <p className="text-[11.5px] leading-relaxed text-fg-subtle">
            送信するとPMが下書きを作成します。高リスク承認、ポリシー変更、制限付き証跡の公開は運用者ゲートで拒否されます。
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-black/[0.08] px-5 py-3">
          <Button variant="ghost" size="sm" onClick={onCancel}>
            キャンセル
          </Button>
          <Button variant="primary" size="sm" onClick={onConfirm}>
            この内容で送信
          </Button>
        </div>
      </div>
    </div>
  );
}

function PMLoading() {
  return (
    <div className="grid min-h-[520px] grid-cols-1 gap-4 sm:min-h-[620px] xl:grid-cols-[minmax(0,1fr)_minmax(300px,340px)]">
      <div className="space-y-4">
        <div className="surface h-[220px] animate-pulse" />
        <div className="surface h-[420px] animate-pulse" />
      </div>
      <div className="surface h-[240px] animate-pulse" />
    </div>
  );
}
