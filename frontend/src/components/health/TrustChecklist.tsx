import { CheckCircle2, AlertTriangle } from "lucide-react";

interface ChecklistItem {
  id: string;
  title: string;
  detail: string;
  ok: boolean;
}

interface TrustChecklistProps {
  items: ChecklistItem[];
}

export function TrustChecklist({ items }: TrustChecklistProps) {
  return (
    <ul className="divide-y divide-black/[0.08]">
      {items.map((item) => (
        <li key={item.id} className="flex items-start gap-3 px-4 py-3.5 sm:px-6">
          {item.ok ? (
            <CheckCircle2 className="text-emerald-400 mt-0.5 size-4 shrink-0" />
          ) : (
            <AlertTriangle className="text-amber-700 mt-0.5 size-4 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-fg leading-tight">
              {item.title}
            </p>
            <p className="text-[12px] text-fg-muted leading-snug mt-0.5">
              {item.detail}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
