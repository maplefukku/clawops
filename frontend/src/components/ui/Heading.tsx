import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-5 flex flex-col items-start justify-between gap-3 sm:mb-6 sm:flex-row sm:items-end sm:gap-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PageTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h1
      className={cn(
        "text-[20px] font-semibold tracking-tight text-fg leading-tight sm:text-[21px]",
        className,
      )}
    >
      {children}
    </h1>
  );
}

export function PageSubtitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("mt-1.5 text-[13px] text-fg-muted", className)}>
      {children}
    </p>
  );
}

export function PageActions({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex w-full flex-wrap items-center gap-2 sm:w-auto", className)}>
      {children}
    </div>
  );
}
