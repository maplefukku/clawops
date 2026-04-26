"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ElementType, ReactNode } from "react";
import {
  Activity,
  Bot,
  Building2,
  ClipboardList,
  Home,
  Inbox,
  MessageSquare,
  PackageCheck,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  Workflow,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useFounderInbox } from "@/hooks/useFounderHQ";
import { useUIStore } from "@/store/ui";

type NavItem = {
  label: string;
  href: string;
  icon: ElementType;
  badge?: "inbox";
};

const PRIMARY_NAV: NavItem[] = [
  { label: "Home", href: "/home", icon: Home },
  { label: "Work", href: "/work", icon: Target },
  { label: "Agents", href: "/agents", icon: Bot },
  { label: "Runs", href: "/runs", icon: Workflow },
  { label: "Approvals", href: "/approvals", icon: ShieldCheck },
  { label: "Inbox", href: "/inbox", icon: Inbox, badge: "inbox" },
  { label: "Governance", href: "/governance", icon: Shield },
  { label: "Health", href: "/health", icon: Activity },
];

const ADVANCED_NAV: NavItem[] = [
  { label: "Goals", href: "/goals", icon: Target },
  { label: "Assignments", href: "/assignments", icon: ClipboardList },
  { label: "PM", href: "/pm", icon: MessageSquare },
  { label: "Autonomy", href: "/autonomy", icon: SlidersHorizontal },
  { label: "Org", href: "/org", icon: Building2 },
  { label: "Deliverables", href: "/deliverables", icon: PackageCheck },
];

const ACTIVE_ALIASES: Record<string, string[]> = {
  "/runs": ["/advanced/runs"],
  "/approvals": ["/advanced/approvals"],
  "/governance": ["/advanced/governance"],
  "/health": ["/advanced/health"],
};

function InboxBadge() {
  const items = useFounderInbox({ status: "open" });
  const count = items.length;
  if (count === 0) return null;
  return (
    <span className="ml-auto inline-flex min-w-[18px] items-center justify-center rounded-full bg-amber-50 px-1.5 py-px text-[10px] font-medium leading-none text-amber-700 ring-1 ring-inset ring-amber-200">
      {count}
    </span>
  );
}

function isActivePath(pathname: string, href: string): boolean {
  if (pathname === href || pathname.startsWith(`${href}/`)) return true;
  return (ACTIVE_ALIASES[href] ?? []).some(
    (alias) => pathname === alias || pathname.startsWith(`${alias}/`),
  );
}

function NavLink({
  href,
  icon: Icon,
  label,
  badge,
  expanded,
  muted,
}: {
  href: string;
  icon: ElementType;
  label: string;
  badge?: ReactNode;
  expanded?: boolean;
  muted?: boolean;
}) {
  const pathname = usePathname();
  const isActive = isActivePath(pathname, href);

  return (
    <Link
      href={href}
      className={cn(
        "group flex h-8 items-center gap-2 rounded-md px-2 text-[13px] transition-colors duration-[180ms] ease-out",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]",
        isActive
          ? "bg-black/[0.06] text-[var(--color-fg)]"
          : muted
            ? "text-[var(--color-fg-subtle)] hover:bg-black/[0.03] hover:text-[var(--color-fg-muted)]"
            : "text-[var(--color-fg-muted)] hover:bg-black/[0.04] hover:text-[var(--color-fg)]",
      )}
    >
      <Icon
        size={15}
        className={cn(
          "flex-shrink-0 transition-colors duration-[180ms]",
          isActive
            ? "text-[var(--color-fg)]"
            : muted
              ? "text-[var(--color-fg-subtle)]"
              : "text-[var(--color-fg-subtle)] group-hover:text-[var(--color-fg-muted)]",
        )}
        aria-hidden
      />
      <span
        className={cn(
          "min-w-0 flex-1 truncate font-medium",
          expanded ? "block" : "hidden lg:block",
        )}
      >
        {label}
      </span>
      {badge && (
        <span className={cn(expanded ? "flex" : "hidden lg:flex")}>
          {badge}
        </span>
      )}
    </Link>
  );
}

function NavSection({
  label,
  items,
  expanded,
  alwaysShowLabel,
  muted,
}: {
  label: string;
  items: NavItem[];
  expanded?: boolean;
  alwaysShowLabel?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span
        className={cn(
          "px-2 pb-1 pt-2 text-[11px] font-medium text-fg-subtle",
          expanded || alwaysShowLabel ? "block" : "hidden lg:block",
        )}
      >
        {label}
      </span>
      {items.map(({ label: itemLabel, href, icon, badge }) => (
        <NavLink
          key={href}
          href={href}
          icon={icon}
          label={itemLabel}
          badge={badge === "inbox" ? <InboxBadge /> : undefined}
          expanded={expanded}
          muted={muted}
        />
      ))}
    </div>
  );
}

export function Sidebar() {
  const mode = useUIStore((s) => s.mode);
  const isOperator = mode === "operator";

  return (
    <aside
      className={cn(
        "hidden min-h-screen flex-shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface-2)] transition-[width] duration-200 md:flex",
        isOperator ? "w-[248px]" : "w-16 lg:w-[248px]",
      )}
    >
      <div className="flex h-[52px] flex-shrink-0 items-center gap-2 border-b border-[var(--color-border)] px-4">
        <Image
          src="/clawops-icon.svg"
          alt=""
          width={24}
          height={24}
          unoptimized
          className="size-6 flex-shrink-0 rounded-md shadow-sm"
          aria-hidden
        />
        <span
          className={cn(
            "min-w-0 flex-col gap-0 overflow-hidden",
            isOperator ? "flex" : "hidden lg:flex",
          )}
        >
          <span className="truncate text-[13px] font-semibold leading-tight text-[var(--color-fg)]">
            ClawOps
          </span>
          <span className="truncate text-[11px] leading-tight text-[var(--color-fg-subtle)]">
            Workspace
          </span>
        </span>
      </div>

      <nav className="flex flex-1 flex-col gap-3 overflow-y-auto px-2 py-3">
        <NavSection label="Pages" items={PRIMARY_NAV} expanded={isOperator} />
      </nav>
      <div className="border-t border-[var(--color-border)] px-2 pb-3 pt-2">
        <NavSection
          label="More"
          items={ADVANCED_NAV}
          expanded={isOperator}
          alwaysShowLabel
          muted
        />
      </div>
    </aside>
  );
}

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="border-b border-[var(--color-border)] bg-[var(--color-surface-2)] md:hidden">
      <div className="scrollbar-none overflow-x-auto px-3 py-2">
        <div className="flex min-w-max items-center gap-1">
          {PRIMARY_NAV.map(({ label, href, icon: Icon, badge }) => {
            const active = isActivePath(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition-colors",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]",
                  active
                    ? "bg-black/[0.06] text-fg"
                    : "text-fg-muted hover:bg-black/[0.04] hover:text-fg",
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden />
                <span>{label}</span>
                {badge === "inbox" && <InboxBadge />}
              </Link>
            );
          })}
          <span className="mx-1 h-5 w-px bg-[var(--color-border)]" aria-hidden />
          <span className="inline-flex h-8 items-center px-1 text-[10px] font-medium uppercase tracking-wider text-fg-subtle">
            More
          </span>
          {ADVANCED_NAV.map(({ label, href, icon: Icon }) => {
            const active = isActivePath(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition-colors",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]",
                  active
                    ? "bg-black/[0.06] text-fg"
                    : "text-fg-subtle hover:bg-black/[0.04] hover:text-fg-muted",
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
