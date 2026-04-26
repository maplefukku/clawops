import { AlertTriangle, GitFork, HelpCircle, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { CONFIDENCE_DESCRIPTION, CONFIDENCE_LABEL } from "@/lib/confidence";
import type { Confidence } from "@/types/enums";

const TONE: Record<Confidence, string> = {
  exact: "text-zinc-700",
  derived: "text-zinc-500 dot-underline decoration-zinc-400",
  inferred:
    "text-amber-700 bg-amber-50 ring-amber-200 ring-1 ring-inset rounded-full px-2 py-0.5",
  conflict:
    "text-red-700 bg-red-50 ring-red-200 ring-1 ring-inset rounded-full px-2 py-0.5",
  unknown:
    "text-zinc-600 bg-neutral-50 ring-neutral-200 ring-1 ring-inset rounded-full px-2 py-0.5",
};

const ICON: Record<Confidence, React.ReactNode> = {
  exact: null,
  derived: null,
  inferred: <AlertTriangle className="size-3" />,
  conflict: <GitFork className="size-3" />,
  unknown: <HelpCircle className="size-3" />,
};

export function ConfidenceBadge({
  level,
  showLabel = true,
  className,
}: {
  level: Confidence;
  showLabel?: boolean;
  className?: string;
}) {
  // exact は常に省略（信頼度が高い場合は表示不要）
  if (level === "exact") return null;

  const icon = ICON[level];
  return (
    <span
      title={CONFIDENCE_DESCRIPTION[level]}
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-medium",
        TONE[level],
        className,
      )}
    >
      {icon}
      {showLabel ? CONFIDENCE_LABEL[level] : null}
    </span>
  );
}

export function ConfidenceText({
  level,
  children,
  className,
}: {
  level: Confidence;
  children: React.ReactNode;
  className?: string;
}) {
  // Inline rendering: "exact" looks normal, "derived" uses dotted underline, others get an icon prefix
  if (level === "exact") return <span className={className}>{children}</span>;
  if (level === "derived") {
    return (
      <span
        className={cn("dot-underline decoration-zinc-500", className)}
        title={CONFIDENCE_DESCRIPTION.derived}
      >
        {children}
      </span>
    );
  }
  return (
    <span
      className={cn("inline-flex items-center gap-1", className)}
      title={CONFIDENCE_DESCRIPTION[level]}
    >
      <span
        className={cn(
          "inline-flex items-center justify-center size-3.5 rounded-full",
          level === "inferred" && "text-amber-700 bg-amber-50",
          level === "conflict" && "text-red-700 bg-red-50",
          level === "unknown" && "text-zinc-600 bg-neutral-100",
        )}
      >
        {level === "inferred" ? (
          <AlertTriangle className="size-2.5" />
        ) : level === "conflict" ? (
          <GitFork className="size-2.5" />
        ) : (
          <HelpCircle className="size-2.5" />
        )}
      </span>
      {children}
    </span>
  );
}

export { Sparkles };
