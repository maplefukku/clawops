import { FileSearch } from "lucide-react";
import { cn } from "@/lib/utils";

export function EvidenceCount({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  if (count === 0) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-[11px] font-medium text-fg-subtle",
          className,
        )}
      >
        <FileSearch className="size-3" />
        根拠なし
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-medium text-fg-muted",
        className,
      )}
    >
      <FileSearch className="size-3 text-fg-subtle" />
      根拠 {count}件
    </span>
  );
}
