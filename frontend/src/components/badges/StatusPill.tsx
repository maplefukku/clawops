import { cn } from "@/lib/utils";

type Tone =
  | "neutral"
  | "info"
  | "success"
  | "warn"
  | "danger"
  | "running"
  | "muted";

const TONE: Record<Tone, string> = {
  neutral: "bg-neutral-100 text-neutral-700 ring-neutral-200",
  info: "bg-sky-50 text-sky-700 ring-sky-200",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  warn: "bg-amber-50 text-amber-700 ring-amber-200",
  danger: "bg-red-50 text-red-700 ring-red-200",
  running: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  muted: "bg-neutral-50 text-neutral-500 ring-neutral-200",
};

const DOT: Record<Tone, string> = {
  neutral: "bg-zinc-400",
  info: "bg-blue-400",
  success: "bg-emerald-400",
  warn: "bg-amber-400",
  danger: "bg-red-400",
  running: "bg-indigo-400 animate-[pulse-soft_1.4s_ease-in-out_infinite]",
  muted: "bg-zinc-500",
};

export function StatusPill({
  tone = "neutral",
  children,
  className,
  dot = true,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
        TONE[tone],
        className,
      )}
    >
      {dot ? <span className={cn("size-1.5 rounded-full", DOT[tone])} /> : null}
      {children}
    </span>
  );
}

export type StatusTone = Tone;
