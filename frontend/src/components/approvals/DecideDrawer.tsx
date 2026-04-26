"use client";

import { useState } from "react";
import { AlertTriangle, ArrowRight, FileSearch } from "lucide-react";
import {
  Drawer,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerBody,
  DrawerFooter,
} from "@/components/ui/Drawer";
import { Button } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { RiskBadge } from "@/components/badges/RiskBadge";
import { ConfidenceBadge } from "@/components/badges/ConfidenceBadge";
import { EvidenceCount } from "@/components/badges/EvidenceCount";
import { StatusPill } from "@/components/badges/StatusPill";
import { CapabilityCompareMini } from "./CapabilityCompareMini";
import { useDecideApproval } from "@/hooks/useDecideApproval";
import { blocksApproval, blockReason, CONFIDENCE_DESCRIPTION } from "@/lib/confidence";
import { RelativeTime } from "@/components/ui/RelativeTime";
import { shortId } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/ui";
import type { Approval } from "@/types/entities";

interface DecideDrawerProps {
  approval: Approval | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10.5px] uppercase tracking-wider text-fg-subtle font-medium mb-2">
      {children}
    </p>
  );
}

function Section({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-5", className)}>
      <SectionLabel>{label}</SectionLabel>
      {children}
    </div>
  );
}

export function DecideDrawer({ approval, open, onOpenChange }: DecideDrawerProps) {
  const [reason, setReason] = useState("");
  const decide = useDecideApproval();
  const mode = useUIStore((s) => s.mode);

  if (!approval) return null;

  const blocked = blocksApproval(approval.critical_relationship_confidence, approval.risk_tier);
  const canDecide = mode === "operator";
  const blockMsg = !canDecide
    ? "Operator mode is required to mutate approval state."
    : blockReason(approval.critical_relationship_confidence);
  const isPending = decide.isPending;

  function handleDecide(decision: "approve" | "deny") {
    decide.mutate(
      { id: approval!.approval_id, decision, reason: reason || undefined },
      {
        onSuccess: () => {
          onOpenChange(false);
          setReason("");
        },
      },
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} size="lg">
      <DrawerHeader onClose={() => onOpenChange(false)}>
        <DrawerTitle>Decide approval</DrawerTitle>
        <DrawerDescription>{approval.action_summary}</DrawerDescription>
        <p className="mt-1.5 font-mono text-[11px] text-fg-subtle">
          {shortId(approval.approval_id, 12)}
        </p>
      </DrawerHeader>

      <DrawerBody className="space-y-0">
        <Section label="Action">
          <div className="bg-black/[0.03] rounded-lg p-3 ring-1 ring-black/[0.08]">
            <pre className="font-mono text-[11.5px] text-fg-muted whitespace-pre-wrap break-all leading-5">
              {approval.action_detail}
            </pre>
          </div>
        </Section>

        <Section label="Risk + Confidence">
          <div className="flex items-center gap-3 mb-2">
            <RiskBadge tier={approval.risk_tier} />
            <ConfidenceBadge level={approval.critical_relationship_confidence} showLabel />
          </div>
          <p className="text-[12px] text-fg-muted">
            {CONFIDENCE_DESCRIPTION[approval.critical_relationship_confidence]}
          </p>
        </Section>

        <Section label="Mode gate">
          <div className="flex items-center gap-2 flex-wrap">
            <StatusPill tone={canDecide ? "success" : "warn"} dot={false}>
              {mode}
            </StatusPill>
            <span className="text-[12.5px] text-fg-muted">
              {canDecide
                ? "Operator mode can decide only after policy gates pass."
                : "Inspector mode can inspect evidence and policy only."}
            </span>
          </div>
        </Section>

        <Section label="Why this is happening">
          <p className="text-[12.5px] text-fg-muted leading-5">{approval.why}</p>
        </Section>

        <Section label="Policy decision">
          <p className="text-[12.5px] text-fg-muted leading-5 mb-2">{approval.policy_reason}</p>
          {approval.evidence_count > 0 && <EvidenceCount count={approval.evidence_count} />}
        </Section>

        <Section label="Capability comparison">
          <CapabilityCompareMini
            configured={approval.configured_capability}
            effective={approval.effective_capability}
            observed={approval.observed_capability}
          />
        </Section>

        {(approval.before_state || approval.after_state) && (
          <Section label="State change">
            <div className="flex flex-col gap-2">
              <pre className="font-mono text-[11.5px] text-fg-muted bg-black/[0.03] rounded-lg p-3 ring-1 ring-black/[0.08] whitespace-pre-wrap break-all leading-5">
                {approval.before_state ?? "(no before state)"}
              </pre>
              <div className="flex items-center justify-center">
                <ArrowRight className="size-4 text-fg-subtle" />
              </div>
              <pre className="font-mono text-[11.5px] text-fg-muted bg-black/[0.03] rounded-lg p-3 ring-1 ring-black/[0.08] whitespace-pre-wrap break-all leading-5">
                {approval.after_state ?? "(no after state)"}
              </pre>
            </div>
          </Section>
        )}

        <Section label="Blast radius + reversibility">
          <div className="flex flex-col gap-1.5 text-[12.5px]">
            <div className="flex items-center gap-2">
              <span className="text-fg-subtle w-28 shrink-0">Blast radius</span>
              <span className="text-fg font-mono text-[11.5px]">{approval.blast_radius}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-fg-subtle w-28 shrink-0">Reversible</span>
              <StatusPill tone={approval.reversible ? "success" : "danger"} dot={false}>
                {approval.reversible ? "reversible" : "irreversible"}
              </StatusPill>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-fg-subtle w-28 shrink-0">External side effect</span>
              <StatusPill tone={approval.external_side_effect ? "warn" : "muted"} dot={false}>
                {approval.external_side_effect ? "yes" : "no"}
              </StatusPill>
            </div>
          </div>
        </Section>

        <Section label="Evidence">
          <div className="flex items-center gap-3">
            <EvidenceCount count={approval.evidence_count} />
            <Button variant="ghost" size="sm" disabled className="cursor-not-allowed opacity-40">
              <FileSearch className="size-3.5" />
              Open redacted bundle
            </Button>
          </div>
        </Section>

        <Section label="Decision" className="!mb-0">
          {decide.isError && (
            <div className="mb-3 flex items-start gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-[12px] text-red-700 ring-1 ring-red-500/25">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              <span>
                {decide.error instanceof Error
                  ? decide.error.message
                  : "Decision blocked by governance policy."}
              </span>
            </div>
          )}
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Optional reason…"
            className={cn(
              "w-full bg-black/[0.03] ring-1 ring-black/[0.10] rounded-lg px-3 py-2",
              "text-[12.5px] text-fg placeholder:text-fg-subtle",
              "resize-none focus:outline-none focus:ring-[var(--color-brand)] transition-colors duration-150",
              "mb-3",
            )}
          />
          <div className="flex gap-2">
            {blocked || !canDecide ? (
              <Tooltip content={blockMsg} multiline>
                <Button
                  variant="primary"
                  disabled
                  className="cursor-not-allowed"
                >
                  Approve
                </Button>
              </Tooltip>
            ) : (
              <Button
                variant="primary"
                loading={isPending}
                disabled={isPending}
                onClick={() => handleDecide("approve")}
              >
                Approve
              </Button>
            )}
            <Button
              variant="danger"
              loading={isPending}
              disabled={isPending || !canDecide}
              onClick={() => handleDecide("deny")}
            >
              Deny
            </Button>
          </div>
        </Section>
      </DrawerBody>

      <DrawerFooter className="!justify-start">
        <p className="text-[11px] text-fg-subtle">
          Requested <RelativeTime iso={approval.requested_at} fallback="—" /> by{" "}
          <span className="font-mono">{shortId(approval.requested_by_actor_id)}</span>
        </p>
      </DrawerFooter>
    </Drawer>
  );
}
