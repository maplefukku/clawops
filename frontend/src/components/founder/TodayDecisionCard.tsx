"use client";

import Link from "next/link";
import { isSameDay } from "@/lib/utils";
import { pickAgentBlocks } from "@/lib/agents";
import type { FounderInboxItem, Mission } from "@/lib/mock-pm-state";

function formatDueClock(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(now.getDate() + 1);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  if (isSameDay(d, now)) return `今日 ${hh}:${mm}`;
  if (isSameDay(d, tomorrowDate)) return `明日 ${hh}:${mm}`;
  return `${d.getMonth() + 1}/${d.getDate()} ${hh}:${mm}`;
}

interface TodayDecisionCardProps {
  item: FounderInboxItem;
  blockedMission?: Mission;
}

export function TodayDecisionCard({ item, blockedMission }: TodayDecisionCardProps) {
  const headline = blockedMission
    ? `${blockedMission.title}が${item.title.replace(/(を承認する|する)$/, "")}で停止中`
    : item.title;

  const recommended = item.pm_recommendation;
  const primaryLabel = recommended
    ? `${recommended.summary}で進める`
    : "判断する";

  const agents = pickAgentBlocks(item.blocks);

  return (
    <section className="space-y-5">
      {/* 見出し */}
      <div className="space-y-1.5">
        <h2 className="text-[20px] font-semibold text-fg leading-snug">
          {headline}
        </h2>
        {recommended && (
          <p className="text-[14px] text-fg-muted leading-relaxed">
            <span className="text-fg-subtle">PM推奨: </span>
            <span className="text-fg">{recommended.summary}</span>
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-fg-muted">
          {item.due_at && (
            <span>
              <span className="text-fg-subtle">期限: </span>
              <span className="text-amber-700">{formatDueClock(item.due_at)}</span>
            </span>
          )}
          {agents.length > 0 && (
            <span>
              <span className="text-fg-subtle">止まっている作業: </span>
              {agents.join(" / ")}
            </span>
          )}
        </div>
      </div>

      {/* CTA */}
      <div className="flex items-center gap-2 flex-wrap">
        <Link
          href={`/inbox?focus=${item.id}`}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-[var(--color-brand)] px-4 text-[13.5px] font-medium text-white transition-all duration-[180ms] ease-out hover:bg-neutral-700 sm:w-auto"
        >
          {primaryLabel}
        </Link>
        <Link
          href={`/inbox?focus=${item.id}`}
          className="surface-2 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[var(--color-border-strong)] px-4 text-[13.5px] font-medium text-fg transition-all duration-[180ms] ease-out hover:bg-black/[0.05] sm:w-auto"
        >
          比較する
        </Link>
        <Link
          href={`/pm?focus=${item.id}`}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md px-4 text-[13.5px] font-medium text-fg-muted transition-all duration-[180ms] ease-out hover:bg-black/[0.04] hover:text-fg sm:w-auto"
        >
          PMに聞く
        </Link>
      </div>
    </section>
  );
}
