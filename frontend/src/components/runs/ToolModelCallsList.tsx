import { StatusPill } from "@/components/badges/StatusPill";
import { EvidenceCount } from "@/components/badges/EvidenceCount";
import { EmptyState } from "@/components/ui/EmptyState";
import { Terminal } from "lucide-react";
import type { Event } from "@/types/entities";
import type { StatusTone } from "@/components/badges/StatusPill";

function eventStatusTone(status: Event["status"]): StatusTone {
  if (status === "ok") return "success";
  if (status === "warn") return "warn";
  if (status === "error") return "danger";
  if (status === "blocked") return "danger";
  return "info";
}

interface ToolModelCallsListProps {
  events: Event[];
}

export function ToolModelCallsList({ events }: ToolModelCallsListProps) {
  const calls = events.filter(
    (e) => e.event_type === "tool_call" || e.event_type === "model_call",
  );

  if (calls.length === 0) {
    return (
      <EmptyState
        icon={Terminal}
        title="No tool or model calls"
        description="No tool or model call events recorded for this run."
      />
    );
  }

  return (
    <div className="space-y-2">
      {calls.map((event) => (
        <div
          key={event.event_id}
          className="flex items-center gap-3 surface-2 rounded-md px-3 py-2.5 hairline"
        >
          <StatusPill tone={eventStatusTone(event.status)} dot={false}>
            {event.event_type === "tool_call" ? "tool" : "model"}
          </StatusPill>
          <span className="font-mono text-[12px] text-fg tracking-tight flex-1 min-w-0 truncate">
            {event.action_name}
          </span>
          <p className="text-[11.5px] text-fg-muted truncate max-w-[280px] hidden sm:block">
            {event.summary}
          </p>
          <EvidenceCount count={event.evidence_count} />
        </div>
      ))}
    </div>
  );
}
