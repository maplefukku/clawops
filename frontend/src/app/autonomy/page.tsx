import Link from "next/link";
import { ShieldCheck, SlidersHorizontal } from "lucide-react";
import { PageHeader, PageSubtitle, PageTitle } from "@/components/ui";
import { StatusPill } from "@/components/badges/StatusPill";

const ALLOWED = [
  "要件の精緻化",
  "タスク契約の作成",
  "低リスクのエージェント割り当て",
  "PMレビュー",
  "ローカル再計画",
  "品質チェック",
];

const GATES = [
  "本番デプロイ",
  "外部送信",
  "予算超過",
  "大幅なスコープ変更",
  "新しい特権エージェント",
];

const STANDING_ORDERS = [
  "人間へ確認する前に、可逆な作業を優先する。",
  "低優先度の参考情報はPMブリーフにまとめる。",
  "緑または黄色リスクでは割り込まない。",
  "デプロイ承認を求める前にQAを実行する。",
];

export default function AutonomyPage() {
  return (
    <div className="mx-auto w-full max-w-6xl">
      <PageHeader>
        <div>
          <PageTitle>自律性</PageTitle>
          <PageSubtitle>人間が意図と境界を管理し、PMがその範囲内の実行を管理します。
          </PageSubtitle>
        </div>
        <Link
          href="/advanced/governance"
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-black/[0.04] px-3 text-[13px] font-medium text-fg-muted ring-1 ring-inset ring-black/[0.10] hover:bg-black/[0.06] hover:text-fg"
        >
          <ShieldCheck size={14} aria-hidden />詳細ガバナンス
        </Link>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <section className="surface-2 rounded-lg p-4 ring-1 ring-black/[0.08]">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={15} className="text-fg-subtle" aria-hidden />
            <h2 className="text-[15px] font-semibold text-fg">実行範囲</h2>
          </div>
          <div className="mt-4 space-y-3 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-fg-muted">自律レベル</span>
              <StatusPill tone="running" dot={false}>レベル2</StatusPill>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-fg-muted">最大並列割り当て</span>
              <span className="font-medium text-fg">6</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-fg-muted">人間なしの最大再計画回数</span>
              <span className="font-medium text-fg">2</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-fg-muted">割り込みルール</span>
              <span className="font-medium text-fg">赤 / 黒 / 人間</span>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <PolicyList title="PMに許可された取り組み" items={ALLOWED} tone="running" />
          <PolicyList title="人間の承認が必要" items={GATES} tone="warn" />
          <PolicyList title="常設指示" items={STANDING_ORDERS} tone="muted" wide />
        </div>
      </div>
    </div>
  );
}

function PolicyList({
  title,
  items,
  tone,
  wide,
}: {
  title: string;
  items: string[];
  tone: "running" | "warn" | "muted";
  wide?: boolean;
}) {
  return (
    <section className={`surface-2 rounded-lg p-4 ring-1 ring-black/[0.08] ${wide ? "xl:col-span-2" : ""}`}>
      <h2 className="mb-3 text-[15px] font-semibold text-fg">{title}</h2>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item} className="flex items-start justify-between gap-3 text-[13px]">
            <span className="leading-relaxed text-fg-muted">{item}</span>
            <StatusPill tone={tone} dot={false}>
              {tone === "warn" ? "ゲート" : tone === "running" ? "許可" : "指示"}
            </StatusPill>
          </li>
        ))}
      </ul>
    </section>
  );
}
