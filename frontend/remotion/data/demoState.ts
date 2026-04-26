import type { StatusTone } from "../lib/tokens";

export const goal = {
  title: "7日以内に有料ベータを公開",
  outcome: "料金、請求、公開判断までレビュー済みの状態で最初の有料ユーザーへ届ける。",
  boundary: "外部送信と本番デプロイは承認なしで実行しない。",
  deadline: "7日",
};

export const contextPack = [
  "ゴール要約",
  "現在のミッション",
  "制約条件",
  "承認ゲート",
  "直近の判断",
  "関連証跡",
  "エージェント能力",
];

export const runtimeSteps = [
  "ゴール理解",
  "文脈構築",
  "作業計画",
  "委任",
  "監視",
  "レビュー",
  "エスカレーション",
  "再計画",
];

export const agentDisplayNames: Record<string, string> = {
  Research: "調査",
  Writer: "ライター",
  Dev: "開発",
  QA: "QA",
  Ops: "運用",
};

export const statusLabels: Record<string, string> = {
  accepted: "受理済み",
  waiting: "待機中",
  blocked: "停止中",
  ready: "準備済み",
  running: "進行中",
  review: "レビュー中",
};

export const permissionLabels: Record<string, string> = {
  "Research task": "調査タスク",
  "Local draft": "ローカル下書き",
  "Production deploy": "本番デプロイ",
  "QA check": "QAチェック",
  "External send": "外部送信",
};

export const gateLabels: Record<string, string> = {
  allowed: "通過",
  "approval required": "承認が必要",
};

export const agentLabel = (name: string) => agentDisplayNames[name] ?? name;
export const statusLabel = (status: string) => statusLabels[status] ?? status;
export const permissionLabel = (permission: string) =>
  permissionLabels[permission] ?? permission;
export const gateLabel = (gate: string) => gateLabels[gate] ?? gate;

export const planningNodes = [
  {
    type: "要件",
    title: "有料ベータ公開の品質条件",
    meta: "料金、請求、QA、ロールアウト",
    tone: "info" as StatusTone,
  },
  {
    type: "ミッション",
    title: "有料ベータを公開する",
    meta: "担当: PMエージェント",
    tone: "running" as StatusTone,
  },
  {
    type: "タスク契約",
    title: "料金案を比較する",
    meta: "証跡が必要",
    tone: "success" as StatusTone,
  },
  {
    type: "担当作業",
    title: "Stripe Checkoutを接続",
    meta: "開発エージェント + ツール境界",
    tone: "running" as StatusTone,
  },
  {
    type: "レビュー契約",
    title: "公開前QA承認",
    meta: "人間承認を保持",
    tone: "warn" as StatusTone,
  },
];

export const agents = [
  {
    name: "Research",
    role: "競合料金調査",
    task: "料金案を比較",
    status: "accepted",
    tone: "success" as StatusTone,
    permission: "Research task",
    gate: "allowed",
  },
  {
    name: "Writer",
    role: "料金ページ文案",
    task: "料金コピーを作成",
    status: "waiting",
    tone: "warn" as StatusTone,
    permission: "Local draft",
    gate: "allowed",
  },
  {
    name: "Dev",
    role: "Stripe Checkout",
    task: "Stripe Checkoutを接続",
    status: "blocked",
    tone: "danger" as StatusTone,
    permission: "Production deploy",
    gate: "approval required",
  },
  {
    name: "QA",
    role: "請求スモークテスト",
    task: "請求スモークテストを実行",
    status: "waiting",
    tone: "warn" as StatusTone,
    permission: "QA check",
    gate: "allowed",
  },
  {
    name: "Ops",
    role: "公開チェックリスト",
    task: "ロールバック計画を準備",
    status: "ready",
    tone: "info" as StatusTone,
    permission: "External send",
    gate: "approval required",
  },
];

export const workItems = [
  {
    title: "調査が受理済み",
    detail: "競合マトリクス + ソース一覧",
    before: "running",
    after: "accepted",
    tone: "success" as StatusTone,
  },
  {
    title: "ライターは料金判断待ち",
    detail: "方向性が決まると文案作成へ",
    before: "blocked",
    after: "running",
    tone: "running" as StatusTone,
  },
  {
    title: "開発はStripe準備中",
    detail: "チェックアウト経路は準備済み、公開は承認待ち",
    before: "blocked",
    after: "running",
    tone: "running" as StatusTone,
  },
  {
    title: "QAはチェックアウト待ち",
    detail: "スモークテストを待機",
    before: "waiting",
    after: "running",
    tone: "running" as StatusTone,
  },
  {
    title: "運用は公開準備済み",
    detail: "ロールバック手順を作成済み",
    before: "ready",
    after: "review",
    tone: "warn" as StatusTone,
  },
];

export const approval = {
  title: "料金方針を承認",
  blocks: "ライター、開発、QA",
  risk: "medium",
  confidence: "derived",
  recommendation: "$0トライアル / $49スターター / $149チーム",
  gate: "pricing_direction",
};

export const guardrailTrace = [
  { label: "ポリシー確認", value: "公開料金に影響", tone: "info" as StatusTone },
  { label: "影響範囲", value: "中", tone: "warn" as StatusTone },
  { label: "判断者", value: "創業者", tone: "neutral" as StatusTone },
  { label: "結果", value: "人間承認が必要", tone: "danger" as StatusTone },
];

export const evidence = [
  "競合料金調査",
  "QA料金監査",
  "創業者の成功条件",
  "信頼度: 根拠あり",
  "承認ゲート: pricing_direction",
];

export const memoryNodes = [
  { id: "goal", label: "ゴール", x: 28, y: 28 },
  { id: "req", label: "要件", x: 178, y: 64 },
  { id: "mission", label: "ミッション", x: 328, y: 36 },
  { id: "decision", label: "料金判断", x: 84, y: 174 },
  { id: "evidence", label: "証跡", x: 272, y: 196 },
  { id: "writer", label: "ライター解除", x: 430, y: 146 },
  { id: "qa", label: "QAはチェックアウト待ち", x: 454, y: 264 },
];

export const memoryEdges: Array<[string, string]> = [
  ["goal", "req"],
  ["req", "mission"],
  ["mission", "decision"],
  ["decision", "evidence"],
  ["evidence", "writer"],
  ["evidence", "qa"],
];

export const qualityMetrics = [
  { label: "エスカレーション網羅率", value: 100 },
  { label: "タスク契約の完全性", value: 94 },
  { label: "人間の注意削減", value: 72 },
  { label: "レビューゲート網羅率", value: 91 },
  { label: "承認漏れ", value: 0, invert: true },
];
