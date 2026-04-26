"use client";

import { StatusPill } from "@/components/badges/StatusPill";
import { agentDisplayName } from "@/lib/agents";
import type { RunningWithoutYouItem } from "@/lib/mock-pm-state";
import type { StatusTone } from "@/components/badges/StatusPill";

const STATE_TONE: Record<RunningWithoutYouItem["state"], StatusTone> = {
  running: "running",
  waiting: "warn",
  blocked: "danger",
};

const STATE_LABEL: Record<RunningWithoutYouItem["state"], string> = {
  running: "実行中",
  waiting: "待機中",
  blocked: "ブロック中",
};

export function RunningWithoutYou({
  items,
}: {
  items: RunningWithoutYouItem[];
}) {
  const visible = items.slice(0, 4);

  return (
    <section className="space-y-2">
      <h3 className="text-[13px] font-medium text-fg-subtle">あなたなしで進行中</h3>
      <ul className="space-y-1">
        {visible.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-3 text-[13px]"
          >
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="font-medium text-fg shrink-0">
                {agentDisplayName(item.agent_id)}
              </span>
              <span className="text-fg-subtle shrink-0">—</span>
              <span className="text-fg-muted truncate">
                {item.summary}
              </span>
            </div>
            <StatusPill tone={STATE_TONE[item.state]} className="shrink-0">
              {STATE_LABEL[item.state]}
            </StatusPill>
          </li>
        ))}
      </ul>
    </section>
  );
}
