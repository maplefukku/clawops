import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { File } from "lucide-react";
import type { Event } from "@/types/entities";

interface ArtifactsListProps {
  events: Event[];
}

export function ArtifactsList({ events }: ArtifactsListProps) {
  const artifacts = events.filter((e) => e.event_type === "artifact_created");

  if (artifacts.length === 0) {
    return (
      <EmptyState
        icon={File}
        title="No artifacts"
        description="No artifacts were created during this run."
      />
    );
  }

  return (
    <div className="space-y-2">
      {artifacts.map((event) => (
        <div
          key={event.event_id}
          className="flex items-center gap-3 surface-2 rounded-md px-3 py-2.5 hairline"
        >
          <File className="size-3.5 text-fg-subtle shrink-0" />
          <span className="font-mono text-[12px] text-fg tracking-tight flex-1 min-w-0 truncate">
            {event.action_name}
          </span>
          <span className="text-[11px] text-fg-subtle shrink-0">—</span>
          <Button variant="ghost" size="sm" onClick={() => {}}>
            Open
          </Button>
        </div>
      ))}
    </div>
  );
}
