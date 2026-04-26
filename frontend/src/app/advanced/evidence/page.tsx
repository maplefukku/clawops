import Link from "next/link";
import { Database, ExternalLink } from "lucide-react";
import { PageHeader, PageSubtitle, PageTitle } from "@/components/ui";
import { pmState } from "@/lib/mock-pm-state";

const evidenceRefs = Array.from(
  new Set([
    ...pmState.inbox.flatMap((item) => item.evidence_refs),
    ...pmState.taskContracts.flatMap((task) => task.evidence_refs),
    ...pmState.assignments.flatMap((assignment) =>
      assignment.evidence_summary.flatMap((summary) => summary.evidence_refs),
    ),
    ...pmState.reviewResults.flatMap((result) => result.evidence_refs),
  ]),
).sort();

export default function AdvancedEvidencePage() {
  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader>
        <div>
          <PageTitle>根拠</PageTitle>
          <PageSubtitle>目標、受信箱、タスク契約、レビューに紐づく秘匿済み根拠参照の詳細復旧インデックス。
          </PageSubtitle>
        </div>
      </PageHeader>

      <div className="surface-2 overflow-hidden rounded-lg ring-1 ring-black/[0.08]">
        <div className="grid grid-cols-[minmax(0,1fr)_150px] gap-3 border-b border-black/[0.08] px-4 py-2.5 text-[11px] uppercase tracking-wider text-fg-subtle">
          <span>根拠参照</span>
          <span>アクセス</span>
        </div>
        <div className="divide-y divide-black/[0.07]">
          {evidenceRefs.map((ref) => (
            <div key={ref} className="grid grid-cols-1 gap-2 px-4 py-3 text-[13px] md:grid-cols-[minmax(0,1fr)_150px] md:gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Database size={14} className="shrink-0 text-fg-subtle" aria-hidden />
                <span className="truncate font-mono text-fg">{ref}</span>
              </div>
              <Link
                href={`/api/evidence/${encodeURIComponent(ref)}`}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-fg-muted hover:text-fg"
              >秘匿済みAPI
                <ExternalLink size={12} aria-hidden />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
