import { cn } from "@/lib/utils";
import { RISK_LABEL } from "@/lib/risk";
import type { RiskTier } from "@/types/enums";

const TONE: Record<RiskTier, string> = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  yellow: "bg-amber-50 text-amber-700 ring-amber-200",
  orange: "bg-orange-50 text-orange-700 ring-orange-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  black: "bg-neutral-100 text-neutral-800 ring-neutral-300",
};

/** showAll=true にすると low/medium 含む全tier表示。デフォルトは high (red/black) のみ表示 */
export function RiskBadge({
  tier,
  className,
  showLabel = true,
  showAll = false,
}: {
  tier: RiskTier;
  className?: string;
  showLabel?: boolean;
  showAll?: boolean;
}) {
  // デフォルトは high リスク (red/black) のみ表示
  if (!showAll && (tier === "green" || tier === "yellow" || tier === "orange")) {
    return null;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
        TONE[tier],
        className,
      )}
    >
      <span
        className="size-1.5 rounded-full"
        style={{
          background:
            tier === "black" ? "#ef4444" : `var(--color-risk-${tier})`,
        }}
      />
      {showLabel ? RISK_LABEL[tier] : null}
    </span>
  );
}
