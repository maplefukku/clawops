import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "brand" | "warn" | "danger" | "success" | "muted";

const TONE_VALUE: Record<Tone, string> = {
  brand: "text-[var(--color-brand-fg)]",
  warn: "text-amber-700",
  danger: "text-red-700",
  success: "text-emerald-700",
  muted: "text-fg-muted",
};

const TONE_RING: Record<Tone, string> = {
  brand: "ring-1 ring-inset ring-[var(--color-brand)]/20",
  warn: "ring-1 ring-inset ring-amber-400/20",
  danger: "ring-1 ring-inset ring-red-500/20",
  success: "ring-1 ring-inset ring-emerald-500/20",
  muted: "",
};

interface StatProps {
  label: string;
  value: ReactNode;
  sub?: string;
  tone?: Tone;
  icon?: LucideIcon;
  className?: string;
}

export function Stat({ label, value, sub, tone, icon: Icon, className }: StatProps) {
  return (
    <div
      className={cn(
        "surface relative rounded-lg p-4 transition-all duration-[180ms] ease-out sm:p-5",
        "hover:border-[var(--color-border-strong)]",
        tone && TONE_RING[tone],
        className,
      )}
    >
      {Icon && (
        <div className="absolute top-4 right-4 text-fg-subtle">
          <Icon size={16} />
        </div>
      )}
      <p className="pr-6 text-[11px] uppercase tracking-wider text-fg-subtle">
        {label}
      </p>
      <p
        className={cn(
          "mt-2 text-[22px] font-semibold tabular-nums tracking-tight sm:text-2xl",
          tone ? TONE_VALUE[tone] : "text-fg",
        )}
      >
        {value}
      </p>
      {sub && (
        <p className="text-[12px] text-fg-muted mt-1">{sub}</p>
      )}
    </div>
  );
}
