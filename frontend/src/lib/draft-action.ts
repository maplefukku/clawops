import type { ChatMessage } from "./mock-pm-state";

export type DraftAction = NonNullable<ChatMessage["draft_actions"]>[number];

export const DRAFT_ACTION_LABEL: Record<DraftAction["kind"], string> = {
  create_inbox: "判断カードに変える",
  delegate: "エージェントに委任",
  replan: "計画を書き換える",
  show_evidence: "根拠を引き出す",
};

export const DRAFT_ACTION_DESCRIPTION: Record<DraftAction["kind"], string> = {
  create_inbox: "判断カードを作成して、後で確定するために積みます。",
  delegate: "低リスク作業だけを対象に、エージェントへの依頼下書きを作成します。",
  replan: "現在の計画を書き換える下書きを作成します。",
  show_evidence: "PMから根拠の参照リンクを引き出します。",
};
