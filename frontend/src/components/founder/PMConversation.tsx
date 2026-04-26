"use client";

import { useEffect, useMemo, useRef } from "react";
import { StatusPill } from "@/components/badges/StatusPill";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import type { DraftAction } from "@/lib/draft-action";
import type { ChatMessage } from "@/lib/mock-pm-state";

interface PMConversationProps {
  messages: ChatMessage[];
  pending: boolean;
  onDraftAction?: (action: DraftAction) => void;
}

export function PMConversation({ messages, pending, onDraftAction }: PMConversationProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending]);

  const latestPMIndex = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i]!.role === "pm") return i;
    }
    return -1;
  }, [messages]);

  return (
    <div className="flex flex-1 flex-col gap-0 overflow-y-auto rounded-lg bg-[var(--color-surface)] px-3 py-3 sm:px-4 sm:py-4">
      {messages.map((msg, i) => {
        const isFounder = msg.role === "founder";
        const previous = messages[i - 1];
        const isPrev = i > 0 && previous?.role === msg.role;
        const isLatestPM = !pending && i === latestPMIndex;

        return (
          <div
            key={msg.id}
            className={cn(
              "mx-auto w-full max-w-2xl py-3 transition-all duration-[200ms] sm:py-4",
              !isPrev && i > 0 && "border-t border-black/[0.06]",
            )}
          >
            {isFounder ? (
              <FounderMessage text={msg.text} />
            ) : (
              <PMMessage
                text={msg.text}
                draftActions={msg.draft_actions}
                onDraftAction={onDraftAction}
                isLatest={isLatestPM}
              />
            )}
          </div>
        );
      })}

      {pending && (
        <div className="mx-auto w-full max-w-2xl py-4 border-t border-black/[0.06]">
          <div className="flex items-center gap-2 mb-2">
            <StatusPill tone="info" dot={false} className="text-[11px]">
              PM
            </StatusPill>
          </div>
          <div className="space-y-2 pl-0.5">
            <Skeleton className="h-3.5 w-4/5 rounded" />
            <Skeleton className="h-3.5 w-3/5 rounded" />
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}

function FounderMessage({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-end gap-1">
      <span className="text-[11px] text-fg-subtle font-medium">
        あなた
      </span>
      <p className="max-w-[92%] text-right text-[13.5px] leading-relaxed text-fg-muted sm:max-w-[78%]">
        {text}
      </p>
    </div>
  );
}

function PMMessage({
  text,
  draftActions,
  onDraftAction,
  isLatest,
}: {
  text: string;
  draftActions?: ChatMessage["draft_actions"];
  onDraftAction?: (action: DraftAction) => void;
  isLatest?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg p-3 transition-colors",
        isLatest
          ? "bg-black/[0.03] ring-1 ring-black/[0.12]"
          : "bg-transparent",
      )}
    >
      <StatusPill
        tone="info"
        dot={false}
        className="text-[11px] self-start"
      >
        PM
      </StatusPill>
      <p
        className={cn(
          "leading-relaxed",
          isLatest ? "text-[14px] text-fg" : "text-[13.5px] text-fg-muted",
        )}
      >
        {text}
      </p>
      {draftActions && draftActions.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {draftActions.map((action) => (
            <Button
              key={action.id}
              variant="ghost"
              size="sm"
              className="text-[11.5px] text-fg-muted border border-black/[0.10] hover:border-black/[0.14] rounded-md"
              onClick={() => onDraftAction?.(action)}
              title="クリックで送信前確認を開きます"
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
