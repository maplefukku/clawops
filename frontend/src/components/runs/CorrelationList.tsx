import { ConfidenceBadge } from "@/components/badges/ConfidenceBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { GitFork } from "lucide-react";
import { shortId } from "@/lib/utils";
import type { CorrelationEdge } from "@/types/entities";

interface CorrelationListProps {
  edges: CorrelationEdge[];
}

export function CorrelationList({ edges }: CorrelationListProps) {
  if (edges.length === 0) {
    return (
      <EmptyState
        icon={GitFork}
        title="No correlations"
        description="No correlation edges found for this run."
      />
    );
  }

  return (
    <div className="space-y-2">
      {edges.map((edge) => (
        <div
          key={edge.correlation_edge_id}
          className="surface-2 rounded-md px-3 py-2.5 hairline"
        >
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-mono text-[11.5px] text-fg tracking-tight">
              {edge.from_type}/{shortId(edge.from_id, 8)}
            </span>
            <span className="text-fg-subtle text-[11px]">→</span>
            <span className="font-mono text-[11.5px] text-fg tracking-tight">
              {edge.to_type}/{shortId(edge.to_id, 8)}
            </span>
            <span className="ml-auto inline-flex items-center rounded-md px-1.5 py-0.5 text-[10.5px] font-medium bg-black/[0.04] text-fg-muted ring-1 ring-inset ring-black/[0.10]">
              {edge.edge_type}
            </span>
            <ConfidenceBadge level={edge.confidence} />
          </div>
          <p className="text-[11px] text-fg-subtle">{edge.correlation_method}</p>
        </div>
      ))}
    </div>
  );
}
