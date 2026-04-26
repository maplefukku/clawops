"use client";

import type { PMBriefing } from "@/lib/mock-pm-state";

export function PMBrief({ briefing }: { briefing: PMBriefing }) {
  const bullets = briefing.changed_since_last_time.slice(0, 4);

  return (
    <section className="space-y-2">
      <h3 className="text-[13px] font-medium text-fg-subtle">前回からの変化</h3>
      <ul className="space-y-1">
        {bullets.map((item, i) => (
          <li
            key={i}
            className="flex items-start gap-2 text-[13px] text-fg-muted"
          >
            <span className="mt-0.5 text-fg-subtle shrink-0">—</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
