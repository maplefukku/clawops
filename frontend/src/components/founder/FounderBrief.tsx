"use client";

import { Skeleton, RelativeTime } from "@/components/ui";
import type { PMBriefing } from "@/lib/mock-pm-state";

export function FounderBrief({ briefing }: { briefing: PMBriefing }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight leading-relaxed text-fg">
        {briefing.greeting}
      </h1>
      <p className="text-[13px] text-fg-muted mt-1">
        同期 <RelativeTime iso={briefing.generated_at} />
      </p>
    </div>
  );
}

export function FounderBriefSkeleton() {
  return (
    <div>
      <Skeleton className="h-8 w-[480px] rounded" />
      <Skeleton className="h-4 w-24 rounded mt-2" />
    </div>
  );
}
