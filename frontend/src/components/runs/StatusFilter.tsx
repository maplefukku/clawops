"use client";

import { cn } from "@/lib/utils";
import type { RunStatus } from "@/types/entities";

type FilterOption = "all" | RunStatus;

const OPTIONS: { value: FilterOption; label: string }[] = [
  { value: "all", label: "All" },
  { value: "running", label: "Running" },
  { value: "blocked", label: "Blocked" },
  { value: "succeeded", label: "Succeeded" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "queued", label: "Queued" },
];

const ACTIVE: Record<FilterOption, string> = {
  all: "bg-neutral-100 text-fg ring-1 ring-neutral-200",
  running: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
  blocked: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  succeeded: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  failed: "bg-red-50 text-red-700 ring-1 ring-red-200",
  cancelled: "bg-neutral-50 text-neutral-500 ring-1 ring-neutral-200",
  queued: "bg-neutral-50 text-neutral-500 ring-1 ring-neutral-200",
};

interface StatusFilterProps {
  value: FilterOption;
  onChange: (v: FilterOption) => void;
}

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={cn(
            "inline-flex items-center rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-all duration-[180ms] ease-out",
            value === opt.value
              ? ACTIVE[opt.value]
              : "text-fg-muted hover:text-fg hover:bg-black/[0.05]",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export type { FilterOption };
