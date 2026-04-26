# 20 Autonomy And Human Control

## Purpose

ClawOps の価値は、PM エージェントが人間の細かい指示なしに自発的にプロジェクトを前に進めることです。

ただし、自発性が増えるほど人間が管理しやすい設計が必要になります。

この設計では、PM を「逐次指示」で管理しません。人間は次で管理します。

- intent
- standing orders
- autonomy envelope
- approval gates
- budgets
- review gates
- stop conditions
- exception-based Inbox
- autonomy ledger
- kill switches

## Core Principle

```text
Humans manage intent and boundaries.
PM manages execution.
```

人間がやること:

- 何を達成したいかを決める
- 何を守るべきかを決める
- どこまで任せるかを決める
- 重要判断を承認する
- PM の運営方針を調整する

PM がやること:

- 要件を深掘りする
- Mission を作る
- Task Contract を作る
- 人間と AI を編成する
- 進捗を見て先回りする
- 成果物をレビューする
- 詰まりを検知して再計画する
- 承認が必要なものだけ上げる

## Autonomy Envelope

Autonomy Envelope は、PM が自発的に動ける範囲です。

```json
{
  "autonomy_envelope_id": "ae_goal_lp_v1",
  "goal_id": "goal_lp_v1",
  "autonomy_level": 2,
  "allowed_initiatives": [
    "requirement_refinement",
    "task_contract_creation",
    "low_risk_agent_assignment",
    "pm_review",
    "peer_review_assignment",
    "local_replan",
    "quality_check"
  ],
  "approval_required_for": [
    "production_deploy",
    "external_send",
    "budget_overrun",
    "major_scope_change",
    "new_privileged_agent"
  ],
  "budget": {
    "max_ai_cost_usd": 50,
    "max_parallel_assignments": 6,
    "max_replans_without_human": 2
  },
  "reporting": {
    "briefing_cadence": "daily",
    "interrupt_only_for": ["red", "black", "human_required"]
  }
}
```

## Autonomy Levels

### Level 0: Manual PM

PM drafts plans and suggestions only.

### Level 1: Assisted PM

PM may create requirements, missions, and task contracts. Human approves before dispatch.

### Level 2: Managed Autonomy

PM may dispatch low/medium-risk tasks, create review tasks, and replan locally.

### Level 3: Proactive PM

PM may start background research, QA, documentation, dependency checks, and low-risk cleanup without being asked.

### Level 4: Executive PM

PM may coordinate sub-PMs and multiple goals within budget and policy. Privileged actions still require human approval.

MVP should target Level 2, then selectively add Level 3 initiatives.

## Standing Orders

Standing Orders are persistent instructions that shape PM behavior.

Examples:

```text
Always prefer reversible work before asking me.
Batch low-priority FYI into daily brief.
Do not interrupt me for green/yellow risk.
If a task fails twice, reassign once before asking me unless risk is red.
Always run QA before asking for deploy approval.
Prefer smaller deliverables with faster review cycles.
Do not create new agents without approval.
```

Standing Order object:

```text
standing_order_id
scope_type
scope_id
title
instruction
priority
status
created_by_participant_id
created_at
updated_at
```

Scopes:

```text
organization
goal
mission
agent
capability
```

## PM Initiative

PM Initiative is work the PM starts proactively.

Examples:

- refine vague requirements
- create missing Task Contracts
- run competitor research before copywriting
- ask QA agent to review implementation
- check deadline risk
- rebalance overloaded agent
- create documentation draft
- create test plan
- propose new specialist agent
- prepare deploy checklist

PM Initiative object:

```text
pm_initiative_id
goal_id
mission_id
initiative_type
title
why_now
risk_tier
autonomy_envelope_id
policy_decision_id
status
created_by_pm_agent_id
created_at
completed_at
evidence_refs_json
```

Initiative status:

```text
proposed
started
in_progress
completed
blocked
escalated
cancelled
```

## Proactive PM Behaviors

PM should proactively:

- split abstract requirements into task-ready requirements
- create Task Contracts when a Mission is ready
- start low-risk research without waiting
- assign peer review when quality risk is non-trivial
- watch for stale assignments
- reassign work when an agent is overloaded or failing
- create QA tasks before final approval
- prepare decision packets before asking humans
- create deploy readiness checklists
- update completion forecasts
- identify missing capabilities
- propose temporary agents
- clean up obsolete tasks after replanning

PM should not wait for humans to ask:

- "what is blocked?"
- "who owns this?"
- "what should happen next?"
- "is this good enough?"
- "what is the risk?"

## Human Manageability Model

The human manages PM through five surfaces.

### 1. Goal Definition

Sets intent, constraints, available people, quality bar, and approval gates.

### 2. Autonomy Control

Sets autonomy level, standing orders, budgets, allowed initiatives, and interrupt rules.

### 3. Inbox

Handles human-required decisions only.

### 4. Briefing

Shows what PM did, what changed, what is blocked, and what it will do next.

### 5. Operational Visibility

Shows assignments, agents, review queues, bottlenecks, and load.

## Autonomy Control UI

Route:

```text
/autonomy
/goals/:goal_id/autonomy
```

Sections:

- autonomy level
- allowed PM initiatives
- approval-required actions
- standing orders
- interrupt rules
- budget and parallelism limits
- current holds
- kill switches
- recent autonomy ledger

Controls:

```text
increase autonomy
reduce autonomy
pause goal
pause PM
pause agent
hold mission
require plan approval
require human review for next deliverable
allow PM to reassign automatically
allow PM to create low-risk review tasks
```

## Autonomy Ledger

The Autonomy Ledger is a human-readable record of what PM did on its own.

Ledger entry:

```text
autonomy_ledger_id
occurred_at
pm_agent_id
goal_id
mission_id
action_type
summary
why_pm_did_it
autonomy_envelope_id
policy_decision_id
risk_tier
reversible
human_was_not_asked_because
evidence_refs_json
```

Examples:

```text
PM created a QA review task because implementation was submitted and Review Contract required independent review.
PM reassigned competitor research because the research agent had no progress for 18h and the deadline risk turned yellow.
PM created a form integration decision packet because deployment was blocked by missing form destination.
```

## Briefing Format For Black-Box Autonomy

Some PM operation can remain black-box, but the human needs compressed explanations.

Brief should answer:

```text
What changed?
What did PM do without asking?
Why was that allowed?
What is blocked?
What needs human decision?
What will PM do next?
What should I worry about?
```

## Interrupt Rules

Interrupt rules prevent both under-escalation and over-escalation.

```text
interrupt_immediately:
  - red or black risk
  - external side effect
  - production deploy
  - data deletion
  - credential request
  - conflict evidence

batch_for_brief:
  - green/yellow task completion
  - low-risk reassignments
  - routine review pass
  - documentation updates

do_not_show_unless_asked:
  - raw tool calls
  - low-level run events
  - internal prompt iterations
```

## Kill Switches

Human can stop autonomy at different scopes.

```text
pause_pm_global
pause_goal
pause_mission
pause_assignment
pause_agent
disable_initiative_type
require_human_approval_for_all_assignments
require_human_review_for_all_deliverables
```

Kill switch effects must be immediate and audited.

## Black Box Boundaries

Allowed black box:

- PM internal reasoning
- prompt drafting
- ranking candidate agents
- summarizing evidence
- low-risk task ordering

Not allowed black box:

- why a human was not asked for a privileged action
- policy decision
- approval gate bypass
- evidence used for review
- budget consumption
- scope changes
- deliverable acceptance

## Management Anti-Patterns

Do not:

- make the user approve every task
- make PM wait for instructions when work is reversible and allowed
- hide PM-initiated work
- turn autonomy into raw logs
- allow autonomy without budgets
- allow self-approval
- make pausing difficult
- make humans inspect evidence for every low-risk decision

## Acceptance Criteria

- Human can set autonomy level per Goal.
- PM can start allowed low-risk initiatives without asking.
- PM records self-started actions in Autonomy Ledger.
- Human can see what PM did without reading raw logs.
- Human can pause PM, Goal, Mission, Assignment, or Agent.
- PM interruptions follow explicit interrupt rules.
- Privileged actions still require approval.
