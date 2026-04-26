import { PolicyBadge } from "@/components/badges/PolicyBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Shield } from "lucide-react";
import type { PolicyDecisionRecord } from "@/types/entities";

interface PolicyDecisionsListProps {
  records: PolicyDecisionRecord[];
}

export function PolicyDecisionsList({ records }: PolicyDecisionsListProps) {
  if (records.length === 0) {
    return (
      <EmptyState
        icon={Shield}
        title="No policy decisions"
        description="No policy decisions recorded for this run."
      />
    );
  }

  return (
    <div className="space-y-2">
      {records.map((rec) => (
        <div key={rec.policy_decision_id} className="surface-2 rounded-md p-3 hairline">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <PolicyBadge decision={rec.decision} />
            <span className="font-mono text-[11px] text-fg-subtle tracking-tight">
              {rec.policy_version}
            </span>
          </div>
          {rec.matched_rules.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-1.5">
              {rec.matched_rules.map((rule) => (
                <span
                  key={rule}
                  className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10.5px] font-mono bg-black/[0.04] text-fg-muted ring-1 ring-inset ring-black/[0.10]"
                >
                  {rule}
                </span>
              ))}
            </div>
          )}
          {rec.risk_reasons.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {rec.risk_reasons.map((reason) => (
                <span
                  key={reason}
                  className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10.5px] font-medium bg-amber-500/10 text-amber-700 ring-1 ring-inset ring-amber-500/25"
                >
                  {reason}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
