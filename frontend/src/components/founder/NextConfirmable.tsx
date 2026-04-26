"use client";

import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { DRAFT_ACTION_LABEL, type DraftAction } from "@/lib/draft-action";

interface NextConfirmableProps {
  actions: DraftAction[] | undefined;
  selectedId: string | null;
  onSelect: (action: DraftAction) => void;
}

export function NextConfirmable({ actions, selectedId, onSelect }: NextConfirmableProps) {
  if (!actions?.length) {
    return (
      <p className="text-[12px] leading-relaxed text-fg-muted">
        PMに依頼すると候補がここに表示されます。
      </p>
    );
  }

  return (
    <ul className="space-y-1.5">
      {actions.map((action) => {
        const selected = selectedId === action.id;
        return (
          <li key={action.id}>
            <button
              onClick={() => onSelect(action)}
              title="クリックで送信前確認を開きます"
              className={cn(
                "flex w-full items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors",
                "bg-white/[0.02] text-[12.5px]",
                selected
                  ? "border-white/[0.20] bg-white/[0.04] text-fg"
                  : "border-white/[0.07] text-fg-muted hover:border-white/[0.15] hover:text-fg",
              )}
            >
              <ArrowRight
                size={13}
                className={cn(
                  "mt-0.5 shrink-0",
                  selected ? "text-fg-muted" : "text-fg-subtle",
                )}
              />
              <div className="min-w-0 flex-1">
                <span className="block font-medium leading-snug text-current">
                  {DRAFT_ACTION_LABEL[action.kind]}
                </span>
                <span className="mt-0.5 block truncate text-[11.5px] text-fg-subtle">
                  {action.label}
                </span>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
