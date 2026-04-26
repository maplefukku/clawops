"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { cn, formatRelativeTime } from "@/lib/utils";
import { StatusPill } from "@/components/badges/StatusPill";
import { RiskBadge } from "@/components/badges/RiskBadge";
import { ConfidenceBadge, ConfidenceText } from "@/components/badges/ConfidenceBadge";
import { Button } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { EmptyState } from "@/components/ui/EmptyState";
import { blocksApproval, blockReason, CONFIDENCE_LABEL } from "@/lib/confidence";
import { formatAgentList } from "@/lib/agents";
import { INBOX_RISK_TIER } from "@/lib/risk";
import type { FounderInboxItem, FounderInboxItemType } from "@/lib/mock-pm-state";
import { Inbox } from "lucide-react";

const TYPE_TONE: Record<FounderInboxItemType, "warn" | "info" | "neutral" | "muted" | "success"> = {
  approval: "warn",
  decision: "warn",
  review: "info",
  blocked: "warn",
  escalation: "warn",
  human_task: "neutral",
  fyi: "muted",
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

export function InboxDetail({
  item,
  onDecide,
}: {
  item: FounderInboxItem | null;
  onDecide: (id: string, selectedOptionId: string | null) => void;
}) {
  const router = useRouter();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [override, setOverride] = useState<{
    itemId: string;
    optionId: string;
  } | null>(null);

  if (!item) {
    return (
      <div className="h-full flex items-center justify-center">
        <EmptyState icon={Inbox} title="項目を選ぶと詳細が表示されます" />
      </div>
    );
  }

  const riskTier = INBOX_RISK_TIER[item.risk];
  const blocked = blocksApproval(item.confidence, riskTier);
  const blockMsg = blockReason(item.confidence);
  const isDecidable = item.status === "open" && (item.type === "approval" || item.type === "decision");
  const hasOptions = !!item.options && item.options.length > 0;
  const defaultOptionId =
    item.pm_recommendation?.option_id ??
    (hasOptions ? item.options![0]!.id : null);
  const selectedOptionId =
    override && override.itemId === item.id ? override.optionId : defaultOptionId;
  const selectedOption = hasOptions
    ? item.options!.find((o) => o.id === selectedOptionId) ?? null
    : null;
  const recommendedId = item.pm_recommendation?.option_id ?? null;
  const isRecommended =
    selectedOption !== null && selectedOption.id === recommendedId;

  const primaryLabel = selectedOption
    ? `${selectedOption.label}で進める`
    : "承認して進める";

  function handleProceed() {
    if (blocked) return;
    onDecide(item!.id, selectedOptionId);
    router.replace("/inbox");
  }

  function handleAskPM() {
    router.push(`/pm?focus=${item!.id}`);
  }

  function handleScrollToEvidence() {
    scrollAreaRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    // Outer container: flex column, fills parent, no overflow
    <div className="flex flex-col h-full min-h-0">

      {/* ── 右上: タイトル・期限・リスク・ブロック (固定) ── */}
      <div className="shrink-0 px-5 pt-5 pb-4">
        <div className="flex items-center gap-2 mb-2">
          <StatusPill tone={TYPE_TONE[item.type]} dot={false}>
            {TYPE_LABEL[item.type]}
          </StatusPill>
          {item.due_at && (
            <span className="text-[11px] text-fg-muted">
              期限 {formatRelativeTime(item.due_at)}
            </span>
          )}
        </div>
        <h2 className="text-[18px] font-semibold text-fg leading-snug mb-3">
          {item.title}
        </h2>
        <div className="flex items-center gap-2 flex-wrap">
          <RiskBadge tier={riskTier} />
          <ConfidenceBadge level={item.confidence} />
          {item.blocks.length > 0 && (
            <span className="text-[11px] text-fg-muted">
              停止中: {formatAgentList(item.blocks)}
            </span>
          )}
        </div>
      </div>

      {/* ── 右中: PM推奨理由 + 選択肢 (固定) ── */}
      <div className="shrink-0 px-5 pb-4">
        {/* PM推奨 */}
        {item.pm_recommendation && (
          <div className="mb-4">
            <p className="text-[14px] font-medium text-fg-subtle mb-1.5">
              PMの推奨
            </p>
            <p className="text-[13px] text-fg mb-1">
              → {item.pm_recommendation.summary}
            </p>
            <p className="text-[12.5px] text-fg-muted leading-relaxed">
              {item.pm_recommendation.rationale}
            </p>
          </div>
        )}

        {/* 選択肢 */}
        {hasOptions && (
          <div>
            <p className="text-[14px] font-medium text-fg-subtle mb-1.5">
              選択肢
            </p>
            <div role="radiogroup" className="flex flex-col gap-2">
              {item.options!.map((opt) => {
                const isSelected = opt.id === selectedOptionId;
                const isRec = opt.id === recommendedId;
                return (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    key={opt.id}
                    disabled={!isDecidable}
                    onClick={() => setOverride({ itemId: item.id, optionId: opt.id })}
                    className={cn(
                      "w-full text-left rounded-md surface-2 px-3 py-2.5 ring-1 transition-all duration-150",
                      "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]",
                      isSelected
                        ? "ring-[var(--color-brand)]/60 bg-[var(--color-brand)]/5"
                        : "ring-white/[0.06] hover:ring-white/[0.12]",
                      !isDecidable && "cursor-default opacity-80",
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={cn(
                          "mt-0.5 size-4 shrink-0 rounded-full border flex items-center justify-center",
                          isSelected
                            ? "border-[var(--color-brand)] bg-[var(--color-brand)]"
                            : "border-white/30",
                        )}
                        aria-hidden
                      >
                        {isSelected && <Check size={10} className="text-white" />}
                      </span>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-[13px] font-medium text-fg">
                            {opt.label}
                          </p>
                          {isRec && (
                            <span className="text-[11px] font-medium rounded px-1.5 py-0.5 bg-amber-500/10 text-amber-300 ring-1 ring-amber-500/25 ring-inset">
                              PM推奨
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] text-fg-muted mt-0.5 leading-relaxed">
                          {opt.expected_effect}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            {isDecidable && hasOptions && !isRecommended && recommendedId && (
              <p className="mt-2 text-[11.5px] text-amber-300/90">
                PM推奨と異なる選択です。確定すると下書きアクションでPMに通知されます。
              </p>
            )}
          </div>
        )}

        {/* なぜ今必要か（選択肢がない場合のみ固定エリアに表示） */}
        {!hasOptions && item.why_human_needed && (
          <div>
            <p className="text-[14px] font-medium text-fg-subtle mb-1.5">
              なぜ今必要か
            </p>
            <p className="text-[13px] text-fg-muted leading-relaxed">
              {item.why_human_needed}
            </p>
          </div>
        )}
      </div>

      {/* ── 右下: 根拠・リスク (縦スクロール, flex-1) ── */}
      <div
        ref={scrollAreaRef}
        className="flex-1 min-h-0 overflow-y-auto px-5 pb-2"
      >
        {/* なぜ今必要か（選択肢がある場合はこちらに表示） */}
        {hasOptions && item.why_human_needed && (
          <div className="mb-4">
            <p className="text-[14px] font-medium text-fg-subtle mb-1.5">
              なぜ今必要か
            </p>
            <p className="text-[13px] text-fg-muted leading-relaxed">
              {item.why_human_needed}
            </p>
          </div>
        )}

        {/* 根拠 */}
        {item.evidence_refs.length > 0 && (
          <div className="mb-4">
            <p className="text-[14px] font-medium text-fg-subtle mb-1.5">
              根拠
            </p>
            <div className="flex flex-col gap-1.5">
              {item.evidence_refs.map((ref, i) => {
                const isFirst = i === 0;
                const level = isFirst ? item.confidence : "inferred";
                const label = isFirst
                  ? `${CONFIDENCE_LABEL[item.confidence]}: ${ref.replace(/-/g, " ")}`
                  : `推定: ${ref.replace(/-/g, " ")}`;
                return (
                  <ConfidenceText key={ref} level={level} className="text-[12.5px]">
                    {label}
                  </ConfidenceText>
                );
              })}
            </div>
          </div>
        )}

        {/* 放置した場合 */}
        {item.if_ignored && (
          <div className="mb-4">
            <p className="text-[14px] font-medium text-fg-subtle mb-1.5">
              放置した場合
            </p>
            <p className="text-[12.5px] italic text-amber-300/80 leading-relaxed">
              {item.if_ignored}
            </p>
          </div>
        )}
      </div>

      {/* ── 固定フッター: 決定ボタン群 ── */}
      <div className="shrink-0 px-5 py-3 border-t border-white/[0.06]">
        {isDecidable ? (
          <div className="flex items-center gap-2 flex-wrap">
            {blocked ? (
              <Tooltip content={blockMsg} multiline side="top">
                <Button variant="primary" disabled>
                  {primaryLabel}
                </Button>
              </Tooltip>
            ) : (
              <Button variant="primary" onClick={handleProceed}>
                {primaryLabel}
              </Button>
            )}
            <Button variant="secondary" onClick={handleAskPM}>
              別案にする
            </Button>
            {item.evidence_refs.length > 0 && (
              <Button variant="ghost" onClick={handleScrollToEvidence}>
                根拠を確認
              </Button>
            )}
          </div>
        ) : item.status === "done" || item.decided_at ? (
          <p className="text-[12px] text-fg-muted">
            {item.decided_at ? formatRelativeTime(item.decided_at) : ""}に創業者が判断済み
          </p>
        ) : null}
      </div>
    </div>
  );
}
