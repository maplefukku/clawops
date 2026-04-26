"use client";

import { RiskBadge } from "@/components/badges/RiskBadge";
import { StatusPill } from "@/components/badges/StatusPill";
import { ConfidenceBadge } from "@/components/badges/ConfidenceBadge";
import { EvidenceCount } from "@/components/badges/EvidenceCount";
import { Button } from "@/components/ui/Button";
import { RelativeTime } from "@/components/ui/RelativeTime";
import { shortId } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { Approval, ApprovalStatus } from "@/types/entities";

function statusTone(status: ApprovalStatus) {
  if (status === "pending") return "warn" as const;
  if (status === "approved" || status === "approved_with_constraints") return "success" as const;
  if (status === "denied") return "danger" as const;
  return "muted" as const;
}

function statusLabel(status: ApprovalStatus) {
  if (status === "pending") return "保留中";
  if (status === "approved") return "承認済み";
  if (status === "approved_with_constraints") return "条件付き承認";
  if (status === "denied") return "拒否済み";
  return "期限切れ";
}

const APPROVAL_SCOPE_LABEL: Record<Approval["approval_scope"], string> = {
  once: "1回のみ",
  task: "タスク",
  session: "セッション",
  agent: "エージェント",
  action_type: "アクション種別",
  resource: "リソース",
  time_limited: "期限付き",
};

interface ApprovalCardProps {
  approval: Approval;
  onDecide: (approval: Approval) => void;
  canDecide?: boolean;
}

export function ApprovalCard({ approval, onDecide, canDecide = true }: ApprovalCardProps) {
  const isPending = approval.status === "pending";

  return (
    <div
      className={cn(
        "surface rounded-lg p-4 sm:p-5",
        "hover:border-[var(--color-border-strong)] transition-colors duration-200",
        "flex flex-col gap-3",
      )}
    >
      <div className="flex items-center gap-2 flex-wrap">
        <RiskBadge tier={approval.risk_tier} />
        <StatusPill tone={statusTone(approval.status)} dot={false}>
          {statusLabel(approval.status)}
        </StatusPill>
        <StatusPill tone="neutral" dot={false} className="text-[10.5px]">
          {APPROVAL_SCOPE_LABEL[approval.approval_scope]}
        </StatusPill>
      </div>

      <div>
        <p className="text-[14.5px] font-medium text-fg leading-snug">
          {approval.action_summary}
        </p>
        <p className="text-[12px] text-fg-muted mt-0.5">
          {approval.agent_display_name}
          {" · "}
          <span className="font-mono text-[11px]">{shortId(approval.agent_id)}</span>
        </p>
      </div>

      <p className="truncate break-all font-mono text-[11px] text-fg-subtle">
        {approval.action_detail}
      </p>

      <div className="space-y-1 text-[12px] text-fg-muted">
        {approval.why && (
          <p>
            <span className="text-fg-subtle">理由:</span>{" "}
            {approval.why}
          </p>
        )}
        {approval.policy_reason && (
          <p>
            <span className="text-fg-subtle">ポリシー:</span>{" "}
            {approval.policy_reason}
          </p>
        )}
        {approval.blast_radius && (
          <p>
            <span className="text-fg-subtle">影響範囲:</span>{" "}
            {approval.blast_radius}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <StatusPill
          tone={approval.reversible ? "success" : "danger"}
          dot={false}
          className="text-[10.5px]"
        >
          {approval.reversible ? "可逆" : "不可逆"}
        </StatusPill>
        {approval.external_side_effect && (
          <StatusPill tone="warn" dot={false} className="text-[10.5px]">
            外部副作用
          </StatusPill>
        )}
        <EvidenceCount count={approval.evidence_count} />
        <ConfidenceBadge level={approval.critical_relationship_confidence} showLabel />
      </div>

      <div className="border-t border-black/[0.06] pt-3 mt-0.5">
        {isPending ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={!canDecide}
              onClick={() => onDecide(approval)}
              className="w-full sm:w-auto"
            >
              判断
            </Button>
            {!canDecide && (
              <span className="text-[11.5px] text-fg-subtle">
                運用者モードが必要です
              </span>
            )}
          </div>
        ) : (
          <p className="text-[11.5px] text-fg-subtle">
            判断者{" "}
            <span className="font-mono text-[11px]">
              {approval.approver_ref ? shortId(approval.approver_ref) : "システム"}
            </span>
            {approval.decided_at && (
              <>
                {" · "}
                <RelativeTime iso={approval.decided_at} fallback="—" />
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
