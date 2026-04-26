import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AutonomyPage from "@/app/autonomy/page";

export default function GoalAutonomyPage() {
  return (
    <div className="space-y-4">
      <Link
        href="/goals"
        className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-fg-muted hover:bg-black/[0.04] hover:text-fg"
      >
        <ArrowLeft size={13} aria-hidden />
        Goals
      </Link>
      <AutonomyPage />
    </div>
  );
}
