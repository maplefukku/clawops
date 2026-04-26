import {
  CheckCircle2,
  Hand,
  Shield,
  ShieldAlert,
  ShieldX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PolicyDecisionKind } from "@/types/enums";

const META: Record<
  PolicyDecisionKind,
  { label: string; tone: string; icon: React.ReactNode }
> = {
  allow: {
    label: "Allow",
    tone: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    icon: <CheckCircle2 className="size-3" />,
  },
  allow_with_constraints: {
    label: "Allow w/ constraints",
    tone: "bg-teal-50 text-teal-700 ring-teal-200",
    icon: <Shield className="size-3" />,
  },
  require_approval: {
    label: "Approval required",
    tone: "bg-amber-50 text-amber-700 ring-amber-200",
    icon: <Hand className="size-3" />,
  },
  deny: {
    label: "Deny",
    tone: "bg-red-50 text-red-700 ring-red-200",
    icon: <ShieldX className="size-3" />,
  },
};

export function PolicyBadge({
  decision,
  className,
}: {
  decision: PolicyDecisionKind;
  className?: string;
}) {
  const m = META[decision];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
        m.tone,
        className,
      )}
    >
      {m.icon}
      {m.label}
    </span>
  );
}

export { ShieldAlert };
