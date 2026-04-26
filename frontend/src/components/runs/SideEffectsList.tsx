import { EmptyState } from "@/components/ui/EmptyState";
import { Zap } from "lucide-react";
import type { Event } from "@/types/entities";

const SIDE_EFFECT_KEYWORDS = [
  "file_write",
  "artifact",
  "external_send",
  "deploy",
  "write",
  "send",
  "emit",
  "push",
  "post",
  "delete",
  "remove",
  "create",
];

function isSideEffect(event: Event): boolean {
  if (event.event_type === "side_effect") return true;
  const combined = `${event.action_name} ${event.summary}`.toLowerCase();
  return SIDE_EFFECT_KEYWORDS.some((kw) => combined.includes(kw));
}

interface SideEffectsListProps {
  events: Event[];
  totalCount: number;
}

export function SideEffectsList({ events, totalCount }: SideEffectsListProps) {
  const effects = events.filter(isSideEffect);

  return (
    <div>
      <p className="text-[12px] text-fg-muted mb-3">
        {totalCount} side effect{totalCount !== 1 ? "s" : ""} recorded for this run.
      </p>
      {effects.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="No side effect events"
          description="No side effect events visible in the event log."
        />
      ) : (
        <div className="space-y-2">
          {effects.map((event) => (
            <div
              key={event.event_id}
              className="flex items-start gap-3 surface-2 rounded-md px-3 py-2.5 hairline"
            >
              <span className="font-mono text-[12px] text-fg tracking-tight shrink-0">
                {event.action_name}
              </span>
              <p className="text-[11.5px] text-fg-muted flex-1 min-w-0">{event.summary}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
