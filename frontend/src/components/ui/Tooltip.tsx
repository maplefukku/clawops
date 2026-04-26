import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom";
  multiline?: boolean;
  className?: string;
}

export function Tooltip({
  content,
  children,
  side = "top",
  multiline = false,
  className,
}: TooltipProps) {
  const isTop = side === "top";

  return (
    <span className={cn("relative group inline-flex", className)}>
      {children}
      <span
        className={cn(
          "absolute left-1/2 -translate-x-1/2 z-50 pointer-events-none",
          "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
          "transition-opacity duration-150 ease-out",
          "bg-[var(--color-elev)] text-fg text-[11px]",
          "shadow-sm ring-1 ring-black/[0.10] rounded-md px-2 py-1",
          multiline ? "whitespace-normal max-w-xs" : "whitespace-nowrap",
          isTop ? "bottom-full mb-2" : "top-full mt-2",
        )}
        role="tooltip"
      >
        {content}
      </span>
    </span>
  );
}
