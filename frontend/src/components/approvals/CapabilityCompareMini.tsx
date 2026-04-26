import { cn } from "@/lib/utils";

interface CapabilityCompareMiniProps {
  configured: string;
  effective: string;
  observed: string;
}

function MiniBlock({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex-1 min-w-0">
      <p className="text-[10px] uppercase tracking-wider text-fg-subtle font-medium mb-1">
        {label}
      </p>
      <p
        className={cn(
          "text-[11.5px] font-mono break-all leading-5",
          highlight ? "text-amber-700" : "text-fg-muted",
        )}
      >
        {value || "—"}
      </p>
    </div>
  );
}

export function CapabilityCompareMini({
  configured,
  effective,
  observed,
}: CapabilityCompareMiniProps) {
  const effectiveDiffers = effective !== configured;

  return (
    <div className="flex gap-4 p-3 bg-black/[0.03] rounded-lg ring-1 ring-black/[0.08]">
      <MiniBlock label="Configured" value={configured} />
      <div className="w-px bg-black/[0.05] shrink-0" />
      <MiniBlock label="Effective" value={effective} highlight={effectiveDiffers} />
      <div className="w-px bg-black/[0.05] shrink-0" />
      <MiniBlock label="Observed" value={observed} />
    </div>
  );
}
