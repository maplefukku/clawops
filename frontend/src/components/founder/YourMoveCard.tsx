"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { Card, CardBody } from "@/components/ui";
import { RiskBadge } from "@/components/badges/RiskBadge";
import { ConfidenceBadge } from "@/components/badges/ConfidenceBadge";
import { EvidenceCount } from "@/components/badges/EvidenceCount";
import type { FounderInboxItem, FounderInboxItemType } from "@/lib/mock-pm-state";
import type { RiskTier } from "@/types/enums";
import type { Confidence } from "@/types/enums";

const RISK_MAP: Record<"low" | "medium" | "high", RiskTier> = {
  low: "green",
  medium: "yellow",
  high: "red",
};

const TYPE_LABEL: Record<FounderInboxItemType, string> = {
  approval: "承認が必要",
  decision: "判断が必要",
  review: "レビュー",
  blocked: "ブロック",
  escalation: "エスカレーション",
  human_task: "人間タスク",
  fyi: "参考情報",
};

function ringClass(item: FounderInboxItem): string {
  if (item.risk === "high") return "ring-1 ring-red-500/30 hover:ring-red-500/50";
  if (item.type === "decision" || item.type === "approval") return "ring-1 ring-amber-500/30 hover:ring-amber-500/50";
  return "ring-1 ring-black/[0.08]";
}

export function YourMoveCard({ item }: { item: FounderInboxItem }) {
  const riskTier = RISK_MAP[item.risk];
  const confidence = item.confidence as Confidence;

  return (
    <Card className={cn("transition-all duration-200", ringClass(item))}>
      <CardBody className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-medium text-amber-700">
            {TYPE_LABEL[item.type]}
          </span>
        </div>

        <div>
          <p className="text-base font-semibold text-fg">{item.title}</p>
          {item.if_ignored && (
            <p className="text-[12px] text-fg-muted italic mt-1.5 leading-relaxed">
              {item.if_ignored}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <ConfidenceBadge level={confidence} />
          <RiskBadge tier={riskTier} />
          <EvidenceCount count={item.evidence_refs.length} />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Link
            href={`/inbox?focus=${item.id}`}
            className="inline-flex items-center gap-1.5 rounded-md font-medium transition-all duration-[180ms] ease-out h-7 px-2.5 text-[12px] bg-[var(--color-brand)] text-white hover:bg-neutral-700"
          >
            判断する
          </Link>
          <Link
            href={`/pm?focus=${item.id}`}
            className="inline-flex items-center gap-1.5 rounded-md font-medium transition-all duration-[180ms] ease-out h-7 px-2.5 text-[12px] surface-2 text-fg border border-[var(--color-border-strong)] hover:bg-black/[0.05]"
          >
            PMに理由を聞く
          </Link>
        </div>
      </CardBody>
    </Card>
  );
}
