"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/badges/StatusPill";
import {
  Drawer,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerBody,
} from "@/components/ui/Drawer";
import { AlertTriangle, Eye, FileSearch, Shield } from "lucide-react";
import { useEvidence } from "@/hooks/useEvidence";
import { useUIStore } from "@/store/ui";
import { cn } from "@/lib/utils";

const FAKE_EVIDENCE = [
  { id: "ev-1a2b3c", action_name: "bash:write_file", redaction_status: "clean" },
  { id: "ev-4d5e6f", action_name: "model_call:claude-3-7", redaction_status: "redacted" },
  { id: "ev-7g8h9i", action_name: "tool_call:read_file", redaction_status: "clean" },
  { id: "ev-jk0lmn", action_name: "side_effect:external_post", redaction_status: "redacted" },
  { id: "ev-op1qrs", action_name: "policy_check:v2.1.0", redaction_status: "denied" },
] as const;

type RedactionStatus = "clean" | "redacted" | "denied";

function redactionTone(s: RedactionStatus) {
  if (s === "clean") return "success" as const;
  if (s === "redacted") return "warn" as const;
  return "danger" as const;
}

interface EvidencePanelProps {
  count: number;
}

export function EvidencePanel({ count }: EvidencePanelProps) {
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [raw, setRaw] = useState(false);
  const mode = useUIStore((s) => s.mode);
  const selectedEvidence = useEvidence(selectedId, {
    raw,
    enabled: open && selectedId !== null,
  });
  const canRequestRaw = mode === "operator";

  function openDrawer() {
    setSelectedId(FAKE_EVIDENCE[0]?.id ?? null);
    setRaw(false);
    setOpen(true);
  }

  function selectEvidence(id: string) {
    setSelectedId(id);
    setRaw(false);
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-3">
        <span className="inline-flex items-center gap-1.5 text-[12.5px] text-fg-muted">
          <FileSearch className="size-3.5 text-fg-subtle" />
          {count} evidence reference{count !== 1 ? "s" : ""}
        </span>
      </div>
      <p className="text-[12.5px] text-fg-muted leading-relaxed mb-4">
        Evidence payloads are subject to redaction enforcement. Redacted records are stored
        encrypted and require operator role to access. All evidence access is audited.
      </p>
      <Button variant="secondary" size="sm" onClick={openDrawer}>
        Open evidence drawer
      </Button>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerHeader onClose={() => setOpen(false)}>
          <DrawerTitle>Evidence</DrawerTitle>
          <DrawerDescription>
            Evidence access is audited. Operator role required to open redacted payloads.
          </DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(220px,260px)_minmax(0,1fr)]">
            <div className="space-y-2">
              {FAKE_EVIDENCE.map((item) => (
                <button
                  key={item.id}
                  onClick={() => selectEvidence(item.id)}
                  className={cn(
                    "w-full surface-2 rounded-md px-3 py-2.5 hairline flex items-center gap-3 text-left",
                    "transition-colors duration-150 hover:bg-black/[0.04]",
                    selectedId === item.id && "ring-1 ring-[var(--color-brand)]",
                  )}
                >
                  <div className="flex-1 min-w-0">
                    <span className="font-mono text-[12px] text-fg tracking-tight block truncate">
                      {item.action_name}
                    </span>
                    <span className="font-mono text-[10.5px] text-fg-subtle tracking-tight">
                      {item.id}
                    </span>
                  </div>
                  <StatusPill tone={redactionTone(item.redaction_status)} dot={false}>
                    {item.redaction_status}
                  </StatusPill>
                </button>
              ))}
            </div>

            <div className="surface-2 rounded-md hairline min-h-[280px]">
              <div className="flex flex-col gap-3 border-b border-black/[0.08] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-fg">Evidence payload</p>
                  <p className="font-mono text-[10.5px] text-fg-subtle truncate">
                    {selectedId ?? "no evidence selected"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone={canRequestRaw ? "success" : "warn"} dot={false}>
                    {mode}
                  </StatusPill>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!selectedId || !canRequestRaw || raw}
                    onClick={() => setRaw(true)}
                    className="w-full sm:w-auto"
                  >
                    <Shield className="size-3.5" />
                    Raw
                  </Button>
                </div>
              </div>

              <div className="p-4">
                {selectedEvidence.isLoading ? (
                  <p className="text-[12.5px] text-fg-muted">Loading evidence…</p>
                ) : selectedEvidence.isError ? (
                  <div className="flex items-start gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-[12px] text-red-700 ring-1 ring-red-500/25">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                    <span>
                      {selectedEvidence.error instanceof Error
                        ? selectedEvidence.error.message
                        : "Evidence access denied"}
                    </span>
                  </div>
                ) : selectedEvidence.data ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusPill
                        tone={selectedEvidence.data.access.raw_granted ? "danger" : "warn"}
                        dot={false}
                      >
                        {selectedEvidence.data.access.raw_granted ? "raw granted" : "redacted"}
                      </StatusPill>
                      <span className="text-[12px] text-fg-muted">
                        {selectedEvidence.data.access.reason}
                      </span>
                    </div>
                    <pre className="max-h-[320px] overflow-auto whitespace-pre-wrap rounded-md bg-black/25 p-3 font-mono text-[11.5px] leading-5 text-fg-muted">
                      {selectedEvidence.data.raw_payload ??
                        selectedEvidence.data.redacted_payload}
                    </pre>
                    <div className="flex items-center gap-1.5 text-[11.5px] text-fg-subtle">
                      <Eye className="size-3.5" />
                      Access audited under {selectedEvidence.data.access.policy_version}
                    </div>
                  </div>
                ) : (
                  <p className="text-[12.5px] text-fg-muted">
                    Select an evidence record.
                  </p>
                )}
              </div>
            </div>
          </div>
        </DrawerBody>
      </Drawer>
    </div>
  );
}
