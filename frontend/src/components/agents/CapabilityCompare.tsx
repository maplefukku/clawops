import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/Tooltip";

interface CapabilityCompareProps {
  configured: string[];
  effective: string[];
  observed: string[];
}

function ToolChip({
  name,
  variant,
  tooltip,
}: {
  name: string;
  variant: "normal" | "escalated" | "conflict";
  tooltip?: string;
}) {
  const chip = (
    <span
      className={cn(
        "inline-block rounded px-2 py-0.5 text-[11px] font-mono ring-1 ring-inset leading-5",
        variant === "normal" &&
          "bg-black/[0.04] text-fg-muted ring-black/[0.10]",
        variant === "escalated" &&
          "bg-amber-500/10 text-amber-700 ring-amber-500/40",
        variant === "conflict" &&
          "bg-red-500/10 text-red-700 ring-red-500/40",
      )}
    >
      {name}
    </span>
  );

  if (!tooltip) return chip;
  return <Tooltip content={tooltip}>{chip}</Tooltip>;
}

function ColHeader({ label, sub }: { label: string; sub?: string }) {
  return (
    <div className="mb-3">
      <p className="text-[10.5px] uppercase tracking-wider text-fg-subtle font-medium">
        {label}
      </p>
      {sub && <p className="text-[11px] text-fg-subtle mt-0.5">{sub}</p>}
    </div>
  );
}

export function CapabilityCompare({
  configured,
  effective,
  observed,
}: CapabilityCompareProps) {
  const configuredSet = new Set(configured);
  const effectiveSet = new Set(effective);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div>
        <ColHeader label="Configured" sub={`${configured.length} tools`} />
        <div className="flex flex-col gap-1.5">
          {configured.length === 0 ? (
            <span className="text-[11px] text-fg-subtle">None</span>
          ) : (
            configured.map((t) => (
              <ToolChip key={t} name={t} variant="normal" />
            ))
          )}
        </div>
      </div>

      <div>
        <ColHeader label="Effective" sub={`${effective.length} tools`} />
        <div className="flex flex-col gap-1.5">
          {effective.length === 0 ? (
            <span className="text-[11px] text-fg-subtle">None</span>
          ) : (
            effective.map((t) => {
              const escalated = !configuredSet.has(t);
              return (
                <ToolChip
                  key={t}
                  name={t}
                  variant={escalated ? "escalated" : "normal"}
                  tooltip={escalated ? "Not in configured — possible privilege escalation" : undefined}
                />
              );
            })
          )}
        </div>
      </div>

      <div>
        <ColHeader label="Observed" sub={`${observed.length} tools`} />
        <div className="flex flex-col gap-1.5">
          {observed.length === 0 ? (
            <span className="text-[11px] text-fg-subtle">None</span>
          ) : (
            observed.map((t) => {
              const conflict = !effectiveSet.has(t);
              return (
                <ToolChip
                  key={t}
                  name={t}
                  variant={conflict ? "conflict" : "normal"}
                  tooltip={conflict ? "Observed but not in effective tools — usage conflict" : undefined}
                />
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
