import Link from "next/link";
import { ShieldCheck, SlidersHorizontal } from "lucide-react";
import { PageHeader, PageSubtitle, PageTitle } from "@/components/ui";
import { StatusPill } from "@/components/badges/StatusPill";

const ALLOWED = [
  "Requirement refinement",
  "Task contract creation",
  "Low-risk agent assignment",
  "PM review",
  "Local replan",
  "Quality check",
];

const GATES = [
  "Production deploy",
  "External send",
  "Budget overrun",
  "Major scope change",
  "New privileged agent",
];

const STANDING_ORDERS = [
  "Prefer reversible work before asking a human.",
  "Batch low-priority FYI into the PM brief.",
  "Do not interrupt for green or yellow risk.",
  "Run QA before asking for deploy approval.",
];

export default function AutonomyPage() {
  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader>
        <div>
          <PageTitle>Autonomy</PageTitle>
          <PageSubtitle>
            Humans manage intent and boundaries. PM manages execution inside the envelope.
          </PageSubtitle>
        </div>
        <Link
          href="/advanced/governance"
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-black/[0.04] px-3 text-[13px] font-medium text-fg-muted ring-1 ring-inset ring-black/[0.10] hover:bg-black/[0.06] hover:text-fg"
        >
          <ShieldCheck size={14} aria-hidden />
          Advanced governance
        </Link>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <section className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={15} className="text-fg-subtle" aria-hidden />
            <h2 className="text-[15px] font-semibold text-fg">Envelope</h2>
          </div>
          <div className="mt-4 space-y-3 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-fg-muted">Autonomy level</span>
              <StatusPill tone="running" dot={false}>Level 2</StatusPill>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-fg-muted">Max parallel assignments</span>
              <span className="font-medium text-fg">6</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-fg-muted">Max replans without human</span>
              <span className="font-medium text-fg">2</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-fg-muted">Interrupt rule</span>
              <span className="font-medium text-fg">red / black / human</span>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <PolicyList title="Allowed PM initiatives" items={ALLOWED} tone="running" />
          <PolicyList title="Human approval required" items={GATES} tone="warn" />
          <PolicyList title="Standing orders" items={STANDING_ORDERS} tone="muted" wide />
        </div>
      </div>
    </div>
  );
}

function PolicyList({
  title,
  items,
  tone,
  wide,
}: {
  title: string;
  items: string[];
  tone: "running" | "warn" | "muted";
  wide?: boolean;
}) {
  return (
    <section className={`surface-2 rounded-lg p-4 ring-1 ring-black/[0.08] ${wide ? "xl:col-span-2" : ""}`}>
      <h2 className="mb-3 text-[15px] font-semibold text-fg">{title}</h2>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item} className="flex items-start justify-between gap-3 text-[13px]">
            <span className="leading-relaxed text-fg-muted">{item}</span>
            <StatusPill tone={tone} dot={false}>
              {tone === "warn" ? "gate" : tone === "running" ? "allowed" : "order"}
            </StatusPill>
          </li>
        ))}
      </ul>
    </section>
  );
}
