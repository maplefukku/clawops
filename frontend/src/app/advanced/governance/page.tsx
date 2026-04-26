"use client";

import {
  AlertTriangle,
  FileKey,
  ListChecks,
  LockKeyhole,
  Shield,
} from "lucide-react";
import { PageHeader, PageTitle, PageSubtitle, PageActions } from "@/components/ui/Heading";
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusPill } from "@/components/badges/StatusPill";
import { useAuditLog } from "@/hooks/useAuditLog";
import { useGovernancePolicy } from "@/hooks/useGovernancePolicy";
import { useUIStore, type AppMode } from "@/store/ui";
import { formatRelativeTime } from "@/lib/utils";
import type { AuditLogRecord } from "@/types/entities";

function boolTone(value: boolean) {
  return value ? "success" : "muted";
}

function boolLabel(value: boolean, trueLabel = "allowed", falseLabel = "blocked") {
  return value ? trueLabel : falseLabel;
}

function outcomeTone(outcome: AuditLogRecord["outcome"]) {
  if (outcome === "allowed") return "success" as const;
  if (outcome === "redacted") return "warn" as const;
  return "danger" as const;
}

export default function GovernancePage() {
  const mode = useUIStore((s) => s.mode);
  const setMode = useUIStore((s) => s.setMode);
  const policy = useGovernancePolicy();
  const auditLog = useAuditLog();

  const isLoading = policy.isLoading || auditLog.isLoading;
  const isError = policy.isError || auditLog.isError;
  const auditRows = auditLog.data ?? [];

  function switchMode(nextMode: AppMode) {
    setMode(nextMode);
  }

  return (
    <div>
      <PageHeader>
        <div>
          <PageTitle>Governance</PageTitle>
          <PageSubtitle>
            Confidence gate, approval gate, redaction, audit log, and mode separation
          </PageSubtitle>
        </div>
        <PageActions>
          <div className="flex items-center rounded-md surface p-0.5 gap-px">
            {(["inspector", "operator"] as AppMode[]).map((item) => (
              <button
                key={item}
                onClick={() => switchMode(item)}
                className={`rounded-[5px] px-3 py-1 text-[12px] font-medium transition-colors ${
                  mode === item
                    ? "bg-black/[0.05] text-fg ring-1 ring-black/[0.10]"
                    : "text-fg-muted hover:text-fg"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </PageActions>
      </PageHeader>

      {isError ? (
        <EmptyState
          icon={AlertTriangle}
          title="Governance policy unavailable"
          description="Policy and audit endpoints did not return a valid response."
        />
      ) : isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-[260px] rounded-lg" />
          <Skeleton className="h-[260px] rounded-lg" />
          <Skeleton className="h-[360px] rounded-lg lg:col-span-2" />
        </div>
      ) : policy.data ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Confidence Gate</CardTitle>
                  <CardDescription>High-risk approvals require strong evidence.</CardDescription>
                </div>
                <Shield className="size-4 text-fg-subtle" />
              </CardHeader>
              <CardBody className="space-y-3 text-[12.5px] text-fg-muted">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>High-risk tiers</span>
                  <span className="break-all font-mono text-fg sm:text-right">
                    {policy.data.high_risk_tiers.join(", ")}
                  </span>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>Required confidence</span>
                  <span className="break-all font-mono text-fg sm:text-right">
                    {policy.data.confidence_gate.high_risk_requires.join(", ")}
                  </span>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>Blocks</span>
                  <span className="break-all font-mono text-fg sm:text-right">
                    {policy.data.confidence_gate.blocks.join(", ")}
                  </span>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Approval Gate</CardTitle>
                  <CardDescription>Only Operator mode can mutate approval state.</CardDescription>
                </div>
                <LockKeyhole className="size-4 text-fg-subtle" />
              </CardHeader>
              <CardBody className="space-y-3 text-[12.5px] text-fg-muted">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>Operator required</span>
                  <StatusPill tone={boolTone(policy.data.approval_gate.operator_required)} dot={false}>
                    {boolLabel(policy.data.approval_gate.operator_required, "required", "missing")}
                  </StatusPill>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>PM high-risk approval</span>
                  <StatusPill tone={boolTone(policy.data.approval_gate.pm_agent_may_approve_high_risk)} dot={false}>
                    {boolLabel(policy.data.approval_gate.pm_agent_may_approve_high_risk)}
                  </StatusPill>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>Policy changes in app</span>
                  <StatusPill tone={boolTone(policy.data.approval_gate.policy_changes_allowed_in_app)} dot={false}>
                    {boolLabel(policy.data.approval_gate.policy_changes_allowed_in_app)}
                  </StatusPill>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Raw Evidence</CardTitle>
                  <CardDescription>Raw payload access is default-deny.</CardDescription>
                </div>
                <FileKey className="size-4 text-fg-subtle" />
              </CardHeader>
              <CardBody className="space-y-3 text-[12.5px] text-fg-muted">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>Redaction</span>
                  <StatusPill tone={boolTone(policy.data.redaction.enforced)} dot={false}>
                    enforced
                  </StatusPill>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>Raw default</span>
                  <span className="break-all font-mono text-fg sm:text-right">{policy.data.redaction.raw_default}</span>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <span>Raw modes</span>
                  <span className="break-all font-mono text-fg sm:text-right">
                    {policy.data.redaction.raw_allowed_modes.join(", ")}
                  </span>
                </div>
              </CardBody>
            </Card>
          </div>

          <Card className="mb-6">
            <CardHeader>
              <div>
                <CardTitle>Mode Capabilities</CardTitle>
                <CardDescription>
                  PM may recommend, draft, and delegate low-risk work. It cannot approve high-risk actions, change policy, or expose raw evidence.
                </CardDescription>
              </div>
              <ListChecks className="size-4 text-fg-subtle" />
            </CardHeader>
            <CardBody className="scrollbar-none overflow-x-auto">
              <table className="w-full min-w-[760px] text-[12px]">
                <thead>
                  <tr className="border-b border-black/[0.08] text-left text-[10.5px] uppercase tracking-wider text-fg-subtle">
                    <th className="py-2 pr-3 font-medium">Mode</th>
                    <th className="py-2 pr-3 font-medium">Recommend</th>
                    <th className="py-2 pr-3 font-medium">Draft</th>
                    <th className="py-2 pr-3 font-medium">Delegate low risk</th>
                    <th className="py-2 pr-3 font-medium">Decide approvals</th>
                    <th className="py-2 pr-3 font-medium">Approve high risk</th>
                    <th className="py-2 pr-3 font-medium">Change policy</th>
                    <th className="py-2 pr-3 font-medium">Raw evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06]">
                  {policy.data.mode_capabilities.map((row) => (
                    <tr key={row.mode}>
                      <td className="py-2.5 pr-3 font-mono text-fg">{row.mode}</td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_recommend)} dot={false}>{boolLabel(row.can_recommend)}</StatusPill></td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_draft)} dot={false}>{boolLabel(row.can_draft)}</StatusPill></td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_delegate_low_risk)} dot={false}>{boolLabel(row.can_delegate_low_risk)}</StatusPill></td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_decide_approvals)} dot={false}>{boolLabel(row.can_decide_approvals)}</StatusPill></td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_approve_high_risk)} dot={false}>{boolLabel(row.can_approve_high_risk)}</StatusPill></td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_change_policy)} dot={false}>{boolLabel(row.can_change_policy)}</StatusPill></td>
                      <td className="py-2.5 pr-3"><StatusPill tone={boolTone(row.can_access_raw_evidence)} dot={false}>{boolLabel(row.can_access_raw_evidence)}</StatusPill></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Audit Log</CardTitle>
                <CardDescription>
                  Append-only audit trail. {policy.data.audit.records_count} records, {policy.data.audit.denied_count} denied or blocked.
                </CardDescription>
              </div>
            </CardHeader>
            <CardBody className="space-y-2">
              {auditRows.slice(0, 10).map((entry) => (
                <div
                  key={entry.audit_id}
                  className="surface-2 hairline flex flex-col gap-2.5 rounded-md px-3 py-2.5 sm:flex-row sm:items-start sm:gap-3"
                >
                  <StatusPill tone={outcomeTone(entry.outcome)} dot={false}>
                    {entry.outcome}
                  </StatusPill>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[12px] text-fg">{entry.action}</span>
                      <span className="font-mono text-[11px] text-fg-subtle">
                        {entry.target_type}:{entry.target_id}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-fg-muted leading-5">
                      {entry.reason}
                    </p>
                  </div>
                  <div className="shrink-0 sm:text-right">
                    <p className="font-mono text-[11px] text-fg-subtle">
                      {entry.actor_mode}
                    </p>
                    <p className="text-[11px] text-fg-subtle">
                      {formatRelativeTime(entry.occurred_at)}
                    </p>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        </>
      ) : null}
    </div>
  );
}
