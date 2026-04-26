"use client";

import { cn } from "@/lib/utils";

export type StatusFilter = "all" | "pending" | "approved" | "denied";
export type RiskFilter = "all" | "red_plus" | "green_plus";
export type ReversibilityFilter = "all" | "reversible";

interface ApprovalFiltersProps {
  status: StatusFilter;
  risk: RiskFilter;
  reversibility: ReversibilityFilter;
  onStatusChange: (v: StatusFilter) => void;
  onRiskChange: (v: RiskFilter) => void;
  onReversibilityChange: (v: ReversibilityFilter) => void;
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center h-6 rounded-md px-2.5 text-[11px] font-medium transition-colors duration-150",
        active
          ? "bg-white text-fg ring-1 ring-[var(--color-border)] ring-inset"
          : "text-fg-muted hover:bg-black/[0.04] hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      <span className="mr-1 text-[10.5px] font-medium uppercase tracking-wider text-fg-subtle">
        {label}
      </span>
      {children}
    </div>
  );
}

export function ApprovalFilters({
  status,
  risk,
  reversibility,
  onStatusChange,
  onRiskChange,
  onReversibilityChange,
}: ApprovalFiltersProps) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] px-3 py-3 sm:gap-4 sm:px-4">
      <FilterGroup label="ステータス">
        <Chip active={status === "all"} onClick={() => onStatusChange("all")}>すべて</Chip>
        <Chip active={status === "pending"} onClick={() => onStatusChange("pending")}>保留中</Chip>
        <Chip active={status === "approved"} onClick={() => onStatusChange("approved")}>承認済み</Chip>
        <Chip active={status === "denied"} onClick={() => onStatusChange("denied")}>拒否済み</Chip>
      </FilterGroup>

      <div className="hidden h-4 w-px bg-[var(--color-border)] sm:block" />

      <FilterGroup label="リスク">
        <Chip active={risk === "all"} onClick={() => onRiskChange("all")}>すべて</Chip>
        <Chip active={risk === "red_plus"} onClick={() => onRiskChange("red_plus")}>赤以上</Chip>
        <Chip active={risk === "green_plus"} onClick={() => onRiskChange("green_plus")}>緑以上</Chip>
      </FilterGroup>

      <div className="hidden h-4 w-px bg-[var(--color-border)] sm:block" />

      <FilterGroup label="可逆性">
        <Chip active={reversibility === "all"} onClick={() => onReversibilityChange("all")}>すべて</Chip>
        <Chip active={reversibility === "reversible"} onClick={() => onReversibilityChange("reversible")}>可逆のみ
        </Chip>
      </FilterGroup>
    </div>
  );
}
