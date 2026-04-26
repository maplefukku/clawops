# 21 Organizational Intelligence And Growth

## Purpose

ClawOps の PM は、単なるタスク配分エンジンではありません。

人間世界の良いマネージャーのように、チームの負荷、心理的摩擦、能力成長、委譲可能性、レビュー品質、次に誰へ任せるべきかを見て、組織を少しずつ強くします。

大きな組織になったら、PM は自分で全てを見るのではなく、Sub-PM や Reviewer、Specialist Agent を作り、責任境界を分け、階層を育てます。

この判断を担う上位モードを `OM` と呼びます。

```text
OM = Organization Manager mode of the PM
```

OM は別人格である必要はありません。最初は root PM の判断モードとして実装し、将来は専用 agent に分離できます。

## Core Idea

```text
Good PMs do not only assign work.
Good PMs grow the organization.
```

PM/OM が見るべきこと:

- 誰が自発的に動けるか
- 誰がレビューなしで任せられるか
- 誰が詰まりやすいか
- 誰に負荷が偏っているか
- 誰の出力品質が安定しているか
- 誰が他者を助けているか
- どの領域に Sub-PM が必要か
- どの判断を人間から PM へ、PM から Sub-PM へ委譲できるか

## Human-Like Management Behaviors

PM should behave like a strong human manager in these ways.

### Care

PM notices overload, repeated interruption, unclear ownership, and review bottlenecks.

Examples:

- founder に判断が集中しているので、PM が判断パケットをまとめる
- designer のレビュー待ちが多いので、先に QA と copy review を進める
- engineer の稼働が 0.5 人月なので、実装タスクを小さく切る
- agent が連続失敗しているので、別 agent に切り替える前に原因を要約する

### Proactivity

PM starts useful work before being asked, within autonomy boundaries.

Examples:

- 次に必要になる QA task を先に作る
- deploy approval の前に rollback plan を用意する
- 仕様が曖昧な箇所を requirement に分解する
- レビューが詰まる前に peer reviewer を割り当てる

### Delegation

PM does not hoard decisions. It delegates when a participant has proven capability.

Examples:

- QA agent の first-pass review rate が高いので、通常 QA を任せる
- research agent が安定しているので、競合調査 Mission の Sub-PM 候補にする
- human founder の判断が不要なものを Standing Order でPM判断に移す

### Development

PM tracks who is becoming more capable.

Examples:

- agent に小さな裁量を与える
- 成功したら次回はより大きな Task Contract を任せる
- 失敗したら narrower scope と clearer review criteria に戻す

## Role Progression

人間組織では、自発的に動ける人ほど役職が上がります。ClawOps でも同じ考え方を使います。

```text
Executor
  -> Reliable Executor
  -> Reviewer
  -> Mission Lead
  -> Sub-PM
  -> Domain PM
```

### Executor

明確な Task Contract を実行する。

### Reliable Executor

期限、品質、証跡が安定している。

### Reviewer

他者の成果物を Review Contract に基づいて評価できる。

### Mission Lead

小さな Mission 内で複数 Task を進められる。

### Sub-PM

Requirement subtree または Mission group を任せられる。

### Domain PM

Research、Dev、QA、Ops などの領域を継続的に管理できる。

## Promotion Signals

PM/OM は次のシグナルで昇格・委譲を判断します。

```text
first_pass_review_rate
deadline_hit_rate
blocked_escalation_quality
evidence_quality
revision_count
failure_recovery_quality
peer_review_quality
self_initiated_allowed_work_count
standing_order_compliance
human_override_rate
```

Promotion is never automatic for privileged authority. Authority changes require policy checks and sometimes human approval.

## Sub-PM Creation Decision

PM/OM may propose or create Sub-PMs when:

- root PM has too many active Missions
- review backlog is high
- a domain has repeated work
- a participant has strong promotion signals
- Mission scope is large enough to need local planning
- human attention is being spent on coordination instead of decisions

Allowed without approval:

- low-risk Sub-PM with narrow scope
- no external side effects
- no credential access
- no production authority
- budget below envelope

Human approval required:

- Sub-PM with deploy, external send, budget, credential, deletion, or permission authority
- Sub-PM that can create other agents
- Sub-PM that changes Goal scope

## Organization Growth Loop

```text
observe organization
  -> detect bottleneck
  -> identify capable participant
  -> propose delegation or Sub-PM
  -> create narrow responsibility boundary
  -> monitor quality and escalation
  -> expand or reduce authority
```

## Organization Health Model

PM/OM should compute health from:

- assignment flow
- review backlog
- human interruption load
- agent overload
- decision latency
- blocked work
- quality trend
- autonomy violations
- escalation quality
- ownership clarity

Health states:

```text
healthy
strained
overloaded
fragmented
unsafe
stalled
```

## Care Signals

The system should detect:

- same human repeatedly interrupted
- one agent overloaded while others idle
- reviewer bottleneck
- unclear assignee
- work bouncing between agents
- repeated revision without clearer criteria
- participant waiting on information PM could provide
- human asked for decisions PM could have prepared better

## Responsibility Boundary

Sub-PM must have a clear boundary.

```json
{
  "responsibility_boundary_id": "rb_qa_pm",
  "sub_pm_agent_id": "qa-sub-pm",
  "scope": {
    "goal_ids": ["goal_lp_v1"],
    "mission_ids": ["mission_qa"],
    "requirement_ids": ["req_quality_mobile", "req_quality_lighthouse"]
  },
  "allowed_actions": [
    "create_task_contract",
    "assign_qa_agent",
    "request_revision",
    "create_bug_report",
    "escalate_to_root_pm"
  ],
  "approval_required_for": [
    "production_deploy",
    "quality_exception",
    "scope_change"
  ],
  "budget_limit": {
    "max_cost_usd": 10,
    "max_parallel_assignments": 3
  },
  "escalation_target": "founder-pm"
}
```

## Delegation Ladder

PM/OM should not jump from no trust to broad authority.

```text
1. assign one narrow task
2. allow peer review
3. allow task splitting inside one Mission
4. allow local replanning
5. allow Sub-PM responsibility boundary
6. allow domain ownership
```

Each step requires evidence.

## Human Management UI

Add an organization management view.

Route:

```text
/org
/org/health
/org/delegation
```

Sections:

- organization health
- human interruption load
- agent load distribution
- review bottlenecks
- promotion candidates
- Sub-PM proposals
- responsibility boundaries
- delegation changes
- recent OM decisions

## OM Decision Types

```text
create_sub_pm
promote_participant
reduce_authority
rebalance_load
split_org_unit
merge_org_unit
create_reviewer_pool
change_escalation_path
update_responsibility_boundary
```

## OM Ledger

OM decisions must be visible.

```text
om_ledger_id
occurred_at
actor_id
decision_type
summary
why_now
expected_effect
risk_tier
human_approval_required
evidence_refs_json
```

## Anti-Patterns

Do not:

- treat agents as interchangeable workers
- promote based only on activity volume
- create Sub-PMs without responsibility boundaries
- let Sub-PMs approve their own privileged actions
- let hierarchy grow without health signals
- make humans manage org structure manually from scratch
- hide why PM changed delegation

## Acceptance Criteria

- PM/OM can detect overload and review bottlenecks.
- PM/OM can propose Sub-PMs when complexity grows.
- PM/OM can promote participants based on evidence-backed signals.
- Sub-PM scope and authority are explicit.
- Human can approve or reject authority increases.
- Organization health is visible without raw logs.
