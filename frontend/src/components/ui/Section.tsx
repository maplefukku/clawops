import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Section({
  title,
  description,
  actions,
  children,
  className,
}: SectionProps) {
  return (
    <section className={cn("", className)}>
      <div className="flex items-end justify-between border-b border-black/[0.08] pb-2 mb-4">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-medium text-[var(--color-fg-subtle)]">
            {title}
          </p>
          {description && (
            <p className="text-sm text-[var(--color-fg-muted)] mt-0.5">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex items-center gap-2 ml-4 shrink-0">{actions}</div>
        )}
      </div>
      {children}
    </section>
  );
}
