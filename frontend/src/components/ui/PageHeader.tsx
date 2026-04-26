import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  eyebrow?: string;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  actions,
  eyebrow,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "mb-5 flex flex-col items-start justify-between gap-3 sm:mb-6 sm:flex-row sm:gap-4",
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] uppercase tracking-wider text-[var(--color-fg-subtle)] mb-1.5">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[20px] font-semibold leading-tight tracking-tight text-[var(--color-fg)] sm:text-[21px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-[13px] text-[var(--color-fg-muted)]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex w-full flex-wrap items-center gap-2 sm:ml-4 sm:w-auto sm:shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}
