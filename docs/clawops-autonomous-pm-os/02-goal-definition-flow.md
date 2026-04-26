# 02 Goal Definition Flow

## Purpose

Goal Definition は ClawOps の最初の画面です。ここでユーザーはチャットに雑に依頼するのではなく、PM が自律運営に必要な初期条件を入力します。

PM はこの入力をもとに、足りない要件だけを質問し、Mission plan を生成します。

入力が哲学、夢、大規模構想のように抽象的な場合、PM は Goal をすぐ Task に落とさず、階層的な Requirement Definition を自発的に作ります。

## Route

```text
/goals/new
```

Goal 作成後:

```text
/goals/:goal_id
```

## Required Inputs

### Goal

ユーザーが達成したい最終目的。

```text
例:
v1 のランディングページを公開したい
AI と人間が一緒に働く未来の会社を作りたい
```

### Deadline

期限または希望完了時期。

```text
例:
2週間以内
2026-05-10 18:00 まで
```

### Human Participants

参加可能な人間、スキル、稼働量、承認権限。

```text
founder: 週5h, product decision, final approval
designer: 週8h, visual design, brand review
engineer: 週10h, frontend implementation, deploy approvalなし
```

### AI Delegation Scope

AI に任せてよい範囲。

```text
調査
仕様整理
実装
QA
ドキュメント作成
```

### Human Approval Required

人間承認が必要な操作。

```text
本番デプロイ
外部送信
課金
データ削除
権限・認証情報の取得
予算超過
重要仕様変更
```

### Quality Criteria

完了判定に使う品質基準。

```text
モバイル対応
SEO 基本設定
フォーム動作確認
Lighthouse 90+
```

## Optional Inputs

- Budget
- Target users
- Brand constraints
- Existing assets
- Forbidden approaches
- Dependencies
- Competitors
- Required deliverable formats
- Preferred tools
- Environments
- Legal / compliance requirements

## Goal Definition Schema

```json
{
  "goal": {
    "title": "v1 landing page launch",
    "description": "v1 のランディングページを公開したい",
    "desired_outcome": "public URL is live and form works",
    "success_criteria": [
      "mobile responsive",
      "basic SEO configured",
      "form submission verified",
      "Lighthouse score 90+"
    ]
  },
  "constraints": {
    "deadline": "2026-05-10T18:00:00+09:00",
    "budget": {
      "max_usd": 200,
      "max_ai_cost_usd": 50
    },
    "approval_required_for": [
      "production_deploy",
      "external_send",
      "payment",
      "data_delete",
      "credential_request",
      "budget_overrun",
      "major_scope_change"
    ],
    "forbidden_actions": [
      "delete_customer_data_without_approval",
      "send_external_email_without_approval"
    ]
  },
  "participants": [
    {
      "participant_id": "human_founder",
      "type": "human",
      "display_name": "founder",
      "skills": ["product", "copy_review", "final_approval"],
      "availability": {
        "hours_per_week": 5
      },
      "approval_authority": [
        "production_deploy",
        "budget_overrun",
        "major_scope_change"
      ]
    }
  ],
  "ai_scope": {
    "allowed": ["research", "spec", "implementation", "qa", "docs"],
    "disallowed": ["production_deploy_without_approval"]
  }
}
```

## PM Clarification Policy

PM は不足要件を何でも質問してはいけません。実行不能または高リスクな不明点だけ質問します。

質問すべき条件:

- Goal の完了判定が曖昧
- 期限がない、または制約と矛盾している
- 承認が必要な操作が不明
- 必須参加者の稼働量が不明
- 品質基準がなく、成果物レビューができない
- 外部送信、課金、削除、デプロイが関係する
- 依存先や認証情報が必要

質問せず PM が仮定してよいもの:

- 低リスクな作業順序
- 調査対象の初期候補
- 一般的な品質チェックリスト
- AI エージェントへの下位タスク分解
- reversibile な軽微仕様判断

## Clarification Output

PM は不足要件を最大 5 問に圧縮します。

```text
PM needs:
1. 本番公開先は Vercel でよいですか?
2. フォーム送信先は既存 CRM ですか、それとも一旦メール通知でよいですか?
3. デザインの最終承認者は founder ですか?
```

## Generated Mission Plan

Goal Definition が十分なら PM は Mission を生成します。

```text
Mission: v1 landing page launch
├─ 要件整理
├─ 競合調査
├─ コピー作成
├─ デザイン作成
├─ 実装
├─ QA
├─ デプロイ準備
└─ 本番公開承認
```

Goal の抽象度が高い場合、PM は先に Requirement hierarchy を生成します。

```text
Dream:
  Human x AI 組織のための運営OSを作りたい

Strategic Intent:
  ユーザーが細かく指示しなくてもPMがプロジェクトを進める

Outcomes:
  Goal DefinitionからMission planが生成される
  Task実行後にレビューが行われる
  人間判断だけInboxに上がる

Requirements:
  Goal Definition UI
  Requirement hierarchy
  Task Contract
  Review Contract
  Decision Inbox
```

## Goal Intake State Machine

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> NeedsClarification
  NeedsClarification --> Draft
  Draft --> ReadyForPlanning
  ReadyForPlanning --> PlanGenerated
  PlanGenerated --> HumanReview
  HumanReview --> Active: approve plan
  HumanReview --> NeedsClarification: request changes
  Active --> [*]
```

## UI Layout

```text
/goals/new

Goal
  [textarea]

Deadline
  [date/time or natural language input]

Participants
  [human rows: name, skill, availability, approval authority]

AI Delegation Scope
  [checkboxes]

Human Approval Required
  [checkboxes + custom]

Quality Criteria
  [checklist + custom]

Advanced Constraints
  [collapsed]

[Ask PM to plan]
```

## Acceptance Criteria

- Goal Definition can be saved as draft.
- PM can generate clarification questions.
- PM can generate hierarchical requirements for abstract goals.
- PM can generate initial Mission plan.
- User can approve or edit the plan.
- Every generated Mission links back to Goal and Constraints.
- Human-only operations are converted into policy gates.
