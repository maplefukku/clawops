"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SendHorizonal, FileEdit } from "lucide-react";
import { Button, Card, CardBody, CardHeader, CardTitle } from "@/components/ui";
import { PMConversation } from "@/components/founder/PMConversation";
import { PMContextUsed } from "@/components/founder/PMContextUsed";
import { FocusedInboxCard } from "@/components/founder/FocusedInboxCard";
import { NextConfirmable } from "@/components/founder/NextConfirmable";
import {
  useChatReply,
  useFounderHQ,
} from "@/hooks/useFounderHQ";
import { cn } from "@/lib/utils";
import {
  DRAFT_ACTION_DESCRIPTION,
  DRAFT_ACTION_LABEL,
  type DraftAction,
} from "@/lib/draft-action";
import type { ChatMessage } from "@/lib/mock-pm-state";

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
    return data.inbox.find((i) => i.id === focusId) ?? null;
  }, [focusId, data]);
  const focusedMission = useMemo(() => {
    if (!focusedItem?.mission_id || !data) return undefined;
    return data.missions.find((m) => m.id === focusedItem.mission_id);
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
    // Preserve focus param when stripping prompt
    const next = focusId ? `/pm?focus=${focusId}` : "/pm";
    router.replace(next, { scroll: false });
  }, [router, searchParams, sendPrompt, focusId]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
    <div className="grid min-h-[calc(100dvh-9rem)] grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,360px)]">
      {/* ── 中央：チャットエリア ── */}
      <Card className="flex min-h-[520px] flex-col overflow-hidden sm:min-h-[620px]">
        <CardHeader className="items-start">
          <div>
            <CardTitle>PMとの会話</CardTitle>
            <p className="mt-1.5 text-[12px] leading-relaxed text-fg-muted">
              確定した約束はInboxカードまたはミッション計画に残ります。
            </p>
          </div>
        </CardHeader>

        <CardBody className="flex min-h-0 flex-1 flex-col gap-4 p-4">
          {focusedItem && (
            <div className="mx-auto w-full max-w-2xl">
              <FocusedInboxCard
                item={focusedItem}
                blockedMission={focusedMission}
                onClear={handleClearFocus}
              />
            </div>
          )}

          <PMConversation
            messages={messages}
            pending={reply.isPending}
            onDraftAction={(action) => setPendingAction(action)}
          />

          <form
            onSubmit={handleSubmit}
            className="mx-auto flex w-full max-w-2xl shrink-0 flex-col gap-2 sm:flex-row"
          >
            <textarea
              rows={2}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  void sendPrompt(prompt);
                }
              }}
              placeholder="今料金を承認したら、今日中に公開できる？"
              className={cn(
                "min-h-[52px] flex-1 resize-none rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-2",
                "text-[13px] leading-relaxed text-fg placeholder:text-fg-subtle outline-none transition-colors",
                "focus:border-[var(--color-border-strong)]",
              )}
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={reply.isPending}
              disabled={!prompt.trim()}
              className="w-full self-end sm:w-auto"
            >
              <SendHorizonal size={14} />
              送信
            </Button>
          </form>
        </CardBody>
      </Card>

      {/* ── 右サイド：次の一手 + 文脈 ── */}
      <aside className="min-w-0 space-y-4">
        <Card>
          <CardHeader className="items-start">
            <div>
              <CardTitle>次に確定できること</CardTitle>
              <p className="mt-1 text-[11.5px] text-fg-muted leading-relaxed">
                クリックで送信前確認を開きます。
              </p>
            </div>
          </CardHeader>
          <CardBody className="py-3">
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
        onClick={(e) => e.stopPropagation()}
        className="surface w-full max-w-md rounded-lg shadow-sm"
      >
        <div className="px-5 py-4 border-b border-black/[0.08]">
          <div className="flex items-center gap-2 mb-1">
            <FileEdit size={13} className="text-fg-muted" />
            <span className="text-[12px] font-medium text-fg-subtle">
              下書きアクション · {kindLabel}
            </span>
          </div>
          <p className="text-[14px] font-medium text-fg leading-snug">
            {action.label}
          </p>
        </div>

        <div className="px-5 py-4 space-y-2">
          <p className="text-[12.5px] text-fg-muted leading-relaxed">
            {description}
          </p>
          <p className="text-[11.5px] text-fg-subtle leading-relaxed">
            送信するとPMが下書きを作成します。高リスク承認、ポリシー変更、制限付き証跡の公開はOperatorゲートで拒否されます。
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
    <div className="grid min-h-[520px] grid-cols-1 gap-4 sm:min-h-[620px] xl:grid-cols-[minmax(0,1fr)_minmax(320px,360px)]">
      <div className="surface animate-pulse" />
      <div className="surface animate-pulse" />
    </div>
  );
}
