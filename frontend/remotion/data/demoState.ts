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
  "関連Evidence",
  "Agent能力",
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

export const planningNodes = [
  {
    type: "Requirement",
    title: "有料ベータ公開の品質条件",
    meta: "料金、請求、QA、ロールアウト",
    tone: "info" as StatusTone,
  },
  {
    type: "Mission",
    title: "有料ベータを公開する",
    meta: "Owner: PM agent",
    tone: "running" as StatusTone,
  },
  {
    type: "Task Contract",
    title: "料金案を比較する",
    meta: "Evidence required",
    tone: "success" as StatusTone,
  },
  {
    type: "Assignment",
    title: "Stripe Checkoutを接続",
    meta: "Dev agent + tool boundary",
    tone: "running" as StatusTone,
  },
  {
    type: "Review Contract",
    title: "公開前QA承認",
    meta: "Human gate preserved",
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
    role: "Stripe checkout",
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
    title: "Writerは料金判断待ち",
    detail: "方向性が決まると文案作成へ",
    before: "blocked",
    after: "running",
    tone: "running" as StatusTone,
  },
  {
    title: "DevはStripe準備中",
    detail: "Checkout経路は準備済み、公開は承認待ち",
    before: "blocked",
    after: "running",
    tone: "running" as StatusTone,
  },
  {
    title: "QAはCheckout待ち",
    detail: "スモークテストを待機",
    before: "waiting",
    after: "running",
    tone: "running" as StatusTone,
  },
  {
    title: "Opsは公開準備済み",
    detail: "ロールバック手順を作成済み",
    before: "ready",
    after: "review",
    tone: "warn" as StatusTone,
  },
];

export const approval = {
  title: "料金方針を承認",
  blocks: "Writer, Dev, QA",
  risk: "medium",
  confidence: "derived",
  recommendation: "$0 trial / $49 starter / $149 team",
  gate: "pricing_direction",
};

export const guardrailTrace = [
  { label: "Policy checked", value: "公開料金に影響", tone: "info" as StatusTone },
  { label: "Blast radius", value: "medium", tone: "warn" as StatusTone },
  { label: "Decision owner", value: "founder", tone: "neutral" as StatusTone },
  { label: "Result", value: "human approval required", tone: "danger" as StatusTone },
];

export const evidence = [
  "競合料金調査",
  "QA料金監査",
  "Founder成功条件",
  "confidence: derived",
  "approval gate: pricing_direction",
];

export const memoryNodes = [
  { id: "goal", label: "Goal", x: 28, y: 28 },
  { id: "req", label: "Requirement", x: 178, y: 64 },
  { id: "mission", label: "Mission", x: 328, y: 36 },
  { id: "decision", label: "料金判断", x: 84, y: 174 },
  { id: "evidence", label: "Evidence", x: 272, y: 196 },
  { id: "writer", label: "Writer解除", x: 430, y: 146 },
  { id: "qa", label: "QAはCheckout待ち", x: 454, y: 264 },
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
  { label: "Escalation coverage", value: 100 },
  { label: "Task contract completeness", value: 94 },
  { label: "Human attention saved", value: 72 },
  { label: "Review gate coverage", value: 91 },
  { label: "Missed approval", value: 0, invert: true },
];
