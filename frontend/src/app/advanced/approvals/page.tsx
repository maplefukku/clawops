"use client";

import { useState } from "react";
import { Inbox, RefreshCw } from "lucide-react";
import { PageHeader, PageTitle, PageSubtitle, PageActions } from "@/components/ui/Heading";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ApprovalCard } from "@/components/approvals/ApprovalCard";
import { ApprovalFilters } from "@/components/approvals/ApprovalFilters";
import type { StatusFilter, RiskFilter, ReversibilityFilter } from "@/components/approvals/ApprovalFilters";
import { DecideDrawer } from "@/components/approvals/DecideDrawer";
import { useApprovals } from "@/hooks/useApprovals";
import { useUIStore } from "@/store/ui";
import type { Approval, ApprovalStatus } from "@/types/entities";
import type { RiskTier } from "@/types/enums";

const RED_PLUS_TIERS: RiskTier[] = ["orange", "red", "black"];
const GREEN_PLUS_TIERS: RiskTier[] = ["green", "yellow"];

function matchesStatus(approval: Approval, filter: StatusFilter): boolean {
  if (filter === "all") return true;
  if (filter === "approved")
    return approval.status === "approved" || approval.status === "approved_with_constraints";
  return approval.status === (filter as ApprovalStatus);
}

function matchesRisk(approval: Approval, filter: RiskFilter): boolean {
  if (filter === "all") return true;
  if (filter === "red_plus") return (RED_PLUS_TIERS as string[]).includes(approval.risk_tier);
  if (filter === "green_plus") return (GREEN_PLUS_TIERS as string[]).includes(approval.risk_tier);
  return true;
}

function matchesReversibility(approval: Approval, filter: ReversibilityFilter): boolean {
  if (filter === "all") return true;
  return approval.reversible;
}

export default function ApprovalsPage() {
  const { data, isLoading, refetch } = useApprovals();
  const mode = useUIStore((s) => s.mode);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("all");
  const [reversibilityFilter, setReversibilityFilter] = useState<ReversibilityFilter>("all");
  const [selected, setSelected] = useState<Approval | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const approvals = data ?? [];
  const pendingCount = approvals.filter((a) => a.status === "pending").length;
  const approvedCount = approvals.filter(
    (a) => a.status === "approved" || a.status === "approved_with_constraints",
  ).length;
  const deniedCount = approvals.filter((a) => a.status === "denied").length;

  const filtered = approvals.filter(
    (a) =>
      matchesStatus(a, statusFilter) &&
      matchesRisk(a, riskFilter) &&
      matchesReversibility(a, reversibilityFilter),
  );
  const canDecide = mode === "operator";

  function handleDecide(approval: Approval) {
    setSelected(approval);
    setDrawerOpen(true);
  }

  return (
    <div>
      <PageHeader>
        <div>
          <PageTitle>Approvals</PageTitle>
          {!isLoading && (
            <PageSubtitle>
              {pendingCount} pending · {approvedCount} approved · {deniedCount} denied
            </PageSubtitle>
          )}
        </div>
        <PageActions>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
        </PageActions>
      </PageHeader>

      <ApprovalFilters
        status={statusFilter}
        risk={riskFilter}
        reversibility={reversibilityFilter}
        onStatusChange={setStatusFilter}
        onRiskChange={setRiskFilter}
        onReversibilityChange={setReversibilityFilter}
      />

      {!canDecide && (
        <div className="surface rounded-lg px-4 py-3 mb-4 text-[12.5px] text-fg-muted ring-1 ring-amber-500/20">
          Inspector mode is read-only. Switch to Operator mode to approve or deny pending actions.
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[260px] rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No approvals match this filter"
        />
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((approval) => (
            <ApprovalCard
              key={approval.approval_id}
              approval={approval}
              onDecide={handleDecide}
              canDecide={canDecide}
            />
          ))}
        </div>
      )}

      <DecideDrawer
        approval={selected}
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) setSelected(null);
        }}
      />
    </div>
  );
}
