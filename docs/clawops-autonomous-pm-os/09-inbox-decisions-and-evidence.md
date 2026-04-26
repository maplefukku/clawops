# 09 Inbox Decisions And Evidence

## Purpose

Inbox は人間判断が必要なものだけを扱う場所です。

旧 Approval Inbox より広い概念です。

```text
Approval
Decision
Review
Blocked
Escalation
Human Task
FYI
```

## Inbox Rule

PM は人間に全ログを見せません。

Inbox item は必ず以下を持ちます。

- 人間に何をしてほしいか
- なぜ人間が必要か
- PM の推奨
- 選択肢
- リスク
- confidence
- evidence refs
- 放置した場合の影響
- 期限

## Inbox Item Types

### Approval

承認が必要な操作。

例:

- production deploy
- external send
- payment
- data delete
- permission change

### Decision

PM が勝手に決めるべきでない選択。

例:

- product positioning
- scope tradeoff
- DB migration path
- budget increase

### Review

人間レビューが必要な成果物。

例:

- final copy review
- design approval
- legal wording review

### Blocked

PM または agent が進められない状態。

例:

- credentials required
- dependency missing
- agent failed twice

### Escalation

リスクや矛盾により人間判断が必要。

例:

- conflicting evidence
- unknown risk
- important spec change

### Human Task

人間自身に作業してもらう必要があるもの。

例:

- 既存顧客にヒアリングする
- ブランド素材をアップロードする
- 契約書を確認する

### FYI

判断不要だが重要な通知。

例:

- goal completed
- major milestone reached
- deadline risk recovered

## Inbox Item Schema

```json
{
  "inbox_item_id": "inbox_001",
  "goal_id": "goal_lp_v1",
  "mission_id": "mission_deploy",
  "task_contract_id": "tc_deploy_prepare",
  "assignment_id": "as_ops_001",
  "type": "approval",
  "priority": "high",
  "status": "pending",
  "title": "本番公開を承認してください",
  "summary": "LP の QA が完了し、PM は本番公開可能と判断しています。",
  "why_human_needed": "production_deploy は人間承認が必要です。",
  "pm_recommendation": "approve_once",
  "options": [
    {
      "key": "approve_once",
      "label": "今回だけ承認",
      "effect": "ops agent may deploy this version once"
    },
    {
      "key": "deny",
      "label": "拒否",
      "effect": "deployment remains blocked"
    },
    {
      "key": "ask_pm_to_replan",
      "label": "再計画",
      "effect": "PM creates revised deploy plan"
    }
  ],
  "risk_tier": "red",
  "confidence": "derived",
  "evidence_refs": ["ev_qa_report", "ev_lighthouse", "ev_deploy_diff"],
  "ignored_impact": "Goal completion will remain blocked.",
  "due_at": "2026-05-10T17:00:00+09:00"
}
```

## Priority

Priority is calculated from:

```text
risk tier
deadline impact
blocked downstream work count
age
user preference
manual priority
```

Suggested priorities:

```text
urgent
high
normal
low
fyi
```

## Evidence Panel

Inbox item の Evidence panel は raw log ではありません。

表示するもの:

- PM summary
- relevant artifacts
- policy decision
- quality gate result
- key run summaries
- confidence explanation

隠すもの:

- raw transcript
- raw tool payload
- secrets
- unrelated event stream

Raw evidence は Advanced で明示的に開きます。

## Decision Recording

人間が判断したら Decision record を作ります。

```json
{
  "decision_id": "dec_001",
  "inbox_item_id": "inbox_001",
  "decided_by_participant_id": "human_founder",
  "decision": "approve_once",
  "reason": "QA evidence and deploy diff reviewed",
  "constraints": {
    "version": "commit abc123",
    "expires_at": "2026-05-10T20:00:00+09:00"
  },
  "decided_at": "2026-05-10T16:12:00+09:00"
}
```

## Decision Effects

Decision can trigger:

- assignment resume
- approval token creation
- replan
- mission pause
- goal pause
- task cancellation
- new task contract
- deliverable acceptance
- quality exception

Effects must be idempotent.

## Idempotency

Every actionable decision submission requires:

```text
idempotency_key
actor_id
inbox_item_id
decision_value
```

Double-clicking approve must not deploy twice.

## Empty State

Inbox empty state:

```text
今あなたが決めることはありません。PM が進めています。
```

## Inbox Anti-Patterns

Do not:

- show raw logs as inbox items
- create FYI noise for every task completion
- ask human for reversible low-risk decisions
- hide why human is needed
- allow approval without evidence
- allow high-risk approval with conflict/unknown confidence

## Acceptance Criteria

- Inbox item has explicit human ask.
- Inbox item links to Goal and Mission.
- High-risk items show risk and evidence.
- Human decisions are recorded as Decision.
- Decision effects are idempotent.
- Empty Inbox means PM can proceed without human attention.
