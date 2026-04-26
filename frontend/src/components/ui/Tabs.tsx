"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

interface TabsContextValue {
  value: string;
  onChange: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("Tab/TabPanel must be used inside <Tabs>");
  return ctx;
}

export function Tabs({
  value,
  onChange,
  children,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <TabsContext.Provider value={{ value, onChange }}>
      <div className={cn("", className)}>{children}</div>
    </TabsContext.Provider>
  );
}

export function TabsList({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "scrollbar-none flex max-w-full overflow-x-auto rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] p-0.5 gap-0.5",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Tab({
  value,
  badge,
  children,
  className,
}: {
  value: string;
  badge?: number;
  children: ReactNode;
  className?: string;
}) {
  const { value: current, onChange } = useTabsContext();
  const isActive = current === value;

  return (
    <button
      role="tab"
      aria-selected={isActive}
      onClick={() => onChange(value)}
      className={cn(
        "px-3 h-7 text-[12px] font-medium rounded-[5px] transition-all duration-[180ms] ease-out",
        "whitespace-nowrap",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]",
        isActive
          ? "bg-white text-fg ring-1 ring-inset ring-[var(--color-border)]"
          : "text-fg-muted hover:bg-black/[0.03] hover:text-fg",
        className,
      )}
    >
      {children}
      {badge !== undefined && (
        <span className="ml-2 rounded-full bg-black/[0.06] px-1.5 py-0.5 text-[10px] text-fg-muted tabular-nums">
          {badge}
        </span>
      )}
    </button>
  );
}

export function TabPanel({
  value,
  children,
  className,
}: {
  value: string;
  children: ReactNode;
  className?: string;
}) {
  const { value: current } = useTabsContext();
  if (current !== value) return null;

  return (
    <div role="tabpanel" className={cn("fade-in", className)}>
      {children}
    </div>
  );
}
