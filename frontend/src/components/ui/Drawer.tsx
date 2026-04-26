"use client";

import { type ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type DrawerSize = "md" | "lg" | "xl";

const SIZE_CLASSES: Record<DrawerSize, string> = {
  md: "max-w-lg",
  lg: "max-w-xl",
  xl: "max-w-2xl",
};

interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  size?: DrawerSize;
  children: ReactNode;
  className?: string;
}

export function Drawer({
  open,
  onOpenChange,
  size = "lg",
  children,
  className,
}: DrawerProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/20 backdrop-blur-[1px] fade-in"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <div
        className={cn(
          "relative flex flex-col h-full w-full surface shadow-sm",
          "border-r-0 rounded-r-none",
          SIZE_CLASSES[size],
          className,
        )}
        style={{ animation: "drawer-slide-in 220ms ease-out" }}
        role="dialog"
        aria-modal="true"
      >
        {children}
      </div>

      <style>{`
        @keyframes drawer-slide-in {
          from { transform: translateX(100%); }
          to   { transform: translateX(0); }
        }
      `}</style>
    </div>,
    document.body,
  );
}

export function DrawerHeader({
  children,
  onClose,
  className,
}: {
  children: ReactNode;
  onClose?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-start justify-between gap-4 border-b border-black/[0.08] px-4 pb-4 pt-5 sm:px-6 sm:pt-6",
        className,
      )}
    >
      <div className="min-w-0">{children}</div>
      {onClose && (
        <button
          onClick={onClose}
          className={cn(
            "shrink-0 flex items-center justify-center size-7 rounded-md",
            "text-fg-subtle hover:text-fg hover:bg-black/[0.05]",
            "transition-colors duration-[180ms] ease-out",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]",
          )}
          aria-label="Close"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export function DrawerTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("text-base font-semibold leading-none text-fg", className)}>
      {children}
    </p>
  );
}

export function DrawerDescription({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("text-[12.5px] text-fg-muted mt-1.5", className)}>
      {children}
    </p>
  );
}

export function DrawerBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5", className)}>
      {children}
    </div>
  );
}

export function DrawerFooter({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-wrap justify-end gap-2 border-t border-black/[0.08] px-4 py-3 sm:px-6 sm:py-4",
        className,
      )}
    >
      {children}
    </div>
  );
}
