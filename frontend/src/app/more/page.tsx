import Link from "next/link";
import {
  Activity,
  Bot,
  Building2,
  ClipboardList,
  Inbox,
  PackageCheck,
  Radar,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  Workflow,
} from "lucide-react";
import { PageHeader, PageSubtitle, PageTitle } from "@/components/ui";

const productLinks = [
  { label: "目標", href: "/goals", icon: Target, description: "目標定義と計画。" },
  { label: "受信箱", href: "/inbox", icon: Inbox, description: "人間の判断と承認。" },
  { label: "割り当て", href: "/assignments", icon: ClipboardList, description: "タスク所有者とレビュー状態。" },
  { label: "エージェント", href: "/agents", icon: Bot, description: "能力一覧と負荷。" },
  { label: "成果物", href: "/deliverables", icon: PackageCheck, description: "成果物と品質状態。" },
  { label: "自律性", href: "/autonomy", icon: SlidersHorizontal, description: "PMの境界と常設指示。" },
  { label: "組織", href: "/org", icon: Building2, description: "負荷、委任、責任。" },
] as const;

const advancedLinks = [
  { label: "PMエージェント", href: "/pm-agent", icon: Radar },
  { label: "承認", href: "/approvals", icon: ShieldCheck },
  { label: "実行履歴", href: "/runs", icon: Workflow },
  { label: "ガバナンス", href: "/governance", icon: Shield },
  { label: "ヘルス", href: "/advanced/health", icon: Activity },
] as const;

export default function MorePage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <PageHeader className="mb-0">
        <div>
          <PageTitle>その他</PageTitle>
          <PageSubtitle>
            日々の作業は「今日」「作業」「相談」に集約し、それ以外をここに置きます。
          </PageSubtitle>
        </div>
      </PageHeader>

      <section className="space-y-2">
        <h2 className="text-[13px] font-medium text-fg-subtle">プロダクト</h2>
        <div className="divide-y divide-black/[0.08] border-y border-black/[0.08]">
          {productLinks.map(({ label, href, icon: Icon, description }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 py-3 text-[13px] transition-colors hover:text-fg"
            >
              <Icon className="size-4 shrink-0 text-fg-subtle" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-fg">{label}</span>
                <span className="mt-0.5 block text-[12px] text-fg-muted">{description}</span>
              </span>
              <span className="text-fg-subtle" aria-hidden>
                -&gt;
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-[13px] font-medium text-fg-subtle">詳細</h2>
        <div className="divide-y divide-black/[0.08] border-y border-black/[0.08]">
          {advancedLinks.map(({ label, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 py-3 text-[13px] transition-colors hover:text-fg"
            >
              <Icon className="size-4 shrink-0 text-fg-subtle" aria-hidden />
              <span className="min-w-0 flex-1 font-medium text-fg">{label}</span>
              <span className="text-fg-subtle" aria-hidden>
                -&gt;
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
