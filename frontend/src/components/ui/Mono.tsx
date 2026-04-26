import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface MonoProps {
  children: ReactNode;
  className?: string;
}

export function Mono({ children, className }: MonoProps) {
  return (
    <span className={cn("text-mono text-[var(--color-fg-muted)]", className)}>
      {children}
    </span>
  );
}
