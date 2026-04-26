"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface NavSection {
  id: string;
  label: string;
}

const SECTIONS: NavSection[] = [
  { id: "timeline", label: "Timeline" },
  { id: "policy", label: "Policy decisions" },
  { id: "calls", label: "Tool / Model calls" },
  { id: "side-effects", label: "Side effects" },
  { id: "artifacts", label: "Artifacts" },
  { id: "correlation", label: "Correlation" },
  { id: "evidence", label: "Evidence" },
];

export function SectionNav() {
  const [active, setActive] = useState<string>("timeline");
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const elements = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      Boolean,
    ) as HTMLElement[];

    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px", threshold: 0 },
    );

    elements.forEach((el) => observerRef.current?.observe(el));

    return () => observerRef.current?.disconnect();
  }, []);

  return (
    <div className="surface rounded-lg p-3 sticky top-6">
      <p className="text-[10.5px] font-medium text-fg-subtle uppercase tracking-wider px-2 mb-2">
        Sections
      </p>
      <nav className="flex flex-col gap-0.5">
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            onClick={(e) => {
              e.preventDefault();
              document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth" });
              setActive(s.id);
            }}
            className={cn(
              "flex items-center gap-2 px-2 py-1.5 rounded-md text-[12.5px] transition-all duration-[180ms] ease-out",
              active === s.id
                ? "bg-black/[0.06] text-fg font-medium"
                : "text-fg-muted hover:text-fg hover:bg-black/[0.04]",
            )}
          >
            {active === s.id && (
              <span className="w-1 h-1 rounded-full bg-[var(--color-brand)] shrink-0" />
            )}
            {active !== s.id && <span className="w-1 h-1 shrink-0" />}
            {s.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
