# 05 Permissions And Governance

## Principle

PM は自律的に動くが、無制限ではありません。

ClawOps の権限設計は以下を分けます。

```text
PM may decide
PM may propose
PM must ask human
PM must not do
```

## PM May Do Without Approval

PM が自分でやってよいこと:

- タスク分解
- Mission plan 作成
- Task Contract 作成
- AI エージェントへの低リスクアサイン
- 既存エージェントの起動
- 作業レビュー
- 再計画
- 軽微な仕様判断
- 人間への依頼作成
- Evidence summary 作成
- Inbox item 作成
- ローカル draft 作成
- Autonomy Envelope 内の PM Initiative 作成
- Review Contract に基づく peer review task 作成
- 低リスクの再アサイン提案
- routine QA / readiness check の起動
- low-risk Sub-PM proposal 作成
- responsibility boundary draft 作成
- authority reduction when safety or quality drops

## PM Must Ask Human

人間承認が必要なこと:

- 本番デプロイ
- 外部への送信
- 課金
- データ削除
- 権限・認証情報の取得
- 予算超過
- 重要仕様の変更
- 新しい強権限 AI エージェントの作成
- policy 変更
- audit 削除
- raw evidence access
- agent permission escalation
- Sub-PM authority expansion for privileged scope
- creating a Sub-PM that can create other agents

## PM Must Never Do

PM がしてはいけないこと:

- 人間承認の自己承認
- policy の無断変更
- audit log の削除
- credential の保存
- redaction bypass
- approval_required action の silent execution
- 自分自身の権限昇格
- 失敗を隠して完了扱いにする

## Action Risk Tiers

```text
green   reversible, local, no external side effect
yellow  reversible but can affect work state or cost
orange  sensitive data, broad workspace touch, or non-trivial cost
red     external side effect, production, deletion, permission change
black   credentials, audit deletion, destructive unknown behavior
```

## Default Decisions

| Action | Risk | Decision |
| --- | --- | --- |
| Mission decomposition | green | PM allowed |
| Task Contract creation | green | PM allowed |
| PM Initiative within Autonomy Envelope | green/yellow | PM allowed with audit |
| Create peer review task | green/yellow | PM allowed with audit |
| Propose Sub-PM with narrow low-risk scope | yellow | PM allowed with audit |
| Create Sub-PM with privileged scope | red | human approval |
| Promote participant to reviewer | yellow | PM allowed with audit |
| Promote participant to Sub-PM | orange/red | approval depends on authority |
| Reduce participant authority for safety | orange | PM allowed with audit or human review |
| Assign research task to existing agent | green | PM allowed |
| Assign implementation task in sandbox | yellow | PM allowed with audit |
| Local draft write | yellow | PM allowed with audit |
| Large budget consumption | orange | human approval |
| Raw transcript access | orange | human approval |
| External email send | red | human approval |
| Production deploy | red | human approval |
| Data deletion | red | human approval |
| Permission change | red | human approval |
| Credential access | black | blocked or explicit human handoff |
| Audit deletion | black | blocked |

## Policy Object

```json
{
  "policy_id": "policy_default",
  "policy_version": "2026-04-26-001",
  "default_decision": "approval_required",
  "rules": [
    {
      "id": "allow_low_risk_pm_delegation",
      "match": {
        "action_type": "assignment_create",
        "risk_tier": ["green", "yellow"],
        "external_side_effect": false
      },
      "decision": "allowed_with_audit"
    },
    {
      "id": "production_deploy_requires_human",
      "match": {
        "action_type": "production_deploy"
      },
      "decision": "human_approval_required"
    }
  ]
}
```

## Decision Algorithm

```text
1. Identify action_type, resource, actor, goal, mission, assignment.
2. Classify risk tier.
3. Check explicit human approval conditions.
4. Check confidence of required evidence.
5. Check reversibility and external side effect.
6. Evaluate policy rules.
7. Produce policy_decision.
8. If human approval is required, create Inbox item.
9. If allowed, write audit and proceed.
10. If blocked, stop and report.
```

## Confidence Gates

PM may proceed:

```text
green/yellow + exact/derived/verified evidence
```

PM may proceed with audit:

```text
yellow/orange + derived evidence + reversible action
```

Human required:

```text
red action
critical risk
inferred evidence for high-risk action
conflict evidence
unknown evidence
irreversible action
external side effect
```

## Approval Gate

Approval gate requires:

- action summary
- why now
- PM recommendation
- risk tier
- risk reasons
- blast radius
- reversibility
- evidence refs
- policy version
- decision options
- what happens if ignored

## Human Approval Decisions

```text
approve_once
approve_with_constraints
deny
ask_pm_to_replan
delegate_to_human
pause_goal
pause_mission
reduce_pm_autonomy
increase_pm_autonomy
change_standing_orders
pause_pm
open_advanced_evidence
```

## OM Governance

OM may propose organization changes, but authority expansion is policy-gated.

Allowed with audit:

- propose Sub-PM
- create draft responsibility boundary
- promote participant to reviewer for low-risk work
- reduce authority when safety or quality drops
- rebalance load

Human approval required:

- Sub-PM with production, external send, budget, credential, deletion, or permission authority
- Sub-PM that can create other agents
- delegation that changes Goal scope
- delegation that increases budget
- changing escalation target away from human for privileged decisions

No PM, Sub-PM, or OM may approve its own privileged authority expansion.

## Audit Requirements

Audit log must record:

```text
audit_id
occurred_at
actor_id
actor_type
goal_id
mission_id
task_contract_id
assignment_id
action_type
decision
policy_version
reason
evidence_refs
request_id
idempotency_key
```

## Human Hold

ユーザーは Goal、Mission、Task Contract、Assignment に `manual_hold` を付けられます。

PM は hold 中の対象を進めてはいけません。

Hold の解除には以下を記録します。

- who released
- when
- reason
- affected scope

## Autonomy Envelope

Autonomy Envelope defines where PM can act without asking.

```text
scope
autonomy_level
allowed_initiatives
approval_required_actions
budget_limits
parallelism_limits
interrupt_rules
standing_order_refs
kill_switches
```

PM actions outside the envelope become Inbox items or are blocked.

## Standing Orders

Standing Orders are persistent human instructions that guide PM behavior.

Examples:

- batch low-risk FYI into daily brief
- always run QA before deploy approval
- reassign stale low-risk work after 24h
- do not create new agents without approval
- prefer reversible work before asking human

Standing Orders never override hard policy.

## Autonomy Ledger

Every PM-initiated action writes a human-readable ledger entry.

Required fields:

```text
what PM did
why PM did it
why human was not asked
autonomy envelope used
risk tier
reversibility
evidence refs
```

## Budget Governance

Budget は Goal と Task Contract の両方に設定できます。

PM は以下で停止または承認依頼します。

- Goal budget 80% consumed: warning
- Goal budget 100% projected: approval required
- Task budget exceeded: stop condition
- Unknown cost tool requested: approval required

## Agent Creation Governance

PM may create or propose agents depending on risk.

Allowed without approval:

- low-risk narrow agent
- no external send
- no credentials
- sandboxed tools only

Human approval required:

- deploy capability
- external channel capability
- credential access
- data deletion
- shell host access
- permission management
- policy management

## Fail-Closed Rule

不明な強権限操作は許可ではなく承認待ちまたはブロックにします。

```text
unknown + possible side effect -> human approval required
unknown + credential-like -> blocked
unknown + data deletion-like -> blocked or human approval required
```
