# 10 UI Information Architecture

## Principle

UI の中心は PM が進めている Goal です。

人間は毎回 agent や run を監視しません。必要なときだけ、Inbox と Work を見ます。

## Primary Navigation

```text
Goals
Inbox
Work
Assignments
Agents
PM
Autonomy
Org
Deliverables
```

Advanced enabled:

```text
Advanced
  Health
  Agents
  Runs
  Approvals
  Evidence
  Governance
```

## Route Map

```text
/goals/new
/goals
/goals/:goal_id
/goals/:goal_id/requirements
/goals/:goal_id/plan
/goals/:goal_id/deliverables
/inbox
/inbox/:item_id
/work
/work/:mission_id
/assignments
/assignments/:assignment_id
/pm
/autonomy
/goals/:goal_id/autonomy
/org
/org/health
/org/delegation
/agents
/agents/:agent_id/status
/advanced/health
/advanced/agents
/advanced/runs
/advanced/approvals
/advanced/evidence
/advanced/governance
```

## First Screen Logic

```text
if no active goal:
  show /goals/new
else:
  show /home or /goals/:active_goal_id
```

`/home` can remain as a daily brief, but it should be Goal-aware.

## /goals/new

Purpose:

```text
Goal Definition を入力し、PM に計画させる
```

Sections:

- Goal
- Deadline
- Participants
- AI delegation scope
- Human approval required
- Quality criteria
- Advanced constraints
- PM clarification questions
- Generated mission plan preview

Primary action:

```text
Ask PM to plan
```

Secondary actions:

```text
Save draft
Import from brief
Use template
```

## /goals/:goal_id

Goal Command Center。

Above the fold:

```text
Goal title
Status
Deadline
PM confidence
Next human action
Next checkpoint
Progress summary
```

Main sections:

- PM brief
- Requirement tree
- Mission tree
- Pending decisions
- Risks
- Deliverables
- Recent PM actions
- Quality gates

Do not show:

- raw logs
- all tool calls
- run timeline by default

Requirement tree shows:

- user-provided dream / philosophy
- PM-generated strategic intent
- PM-generated outcomes
- task-ready requirements
- verification status
- assumptions that need confirmation

## /inbox

Purpose:

```text
人間が今処理すべき判断・承認・レビューだけを見る
```

Filters:

- all
- approvals
- decisions
- reviews
- blocked
- escalations
- human tasks
- FYI

Sort:

```text
urgent first
deadline impact
blocked downstream count
age
```

Inbox card shows:

- type
- title
- Goal / Mission
- why human is needed
- PM recommendation
- risk
- confidence
- due
- actions

## /work

Purpose:

```text
Goal across missions, tasks, owners, blockers, checkpoints
```

Default view:

```text
Goal group
  Mission
    active task contracts
    assignment owner
    status
    next checkpoint
    blocker if any
```

Views:

- by Goal
- by Mission
- by assignee
- blocked only
- due soon
- review queue
- overdue
- waiting on human

Depth:

```text
Goal -> Mission -> Task Contract -> Assignment
```

Do not go deeper in default view.

Requirement trace is available from task detail:

```text
Task Contract -> Requirement -> Outcome -> Goal
```

## /assignments

Purpose:

```text
タスクのアサイン状況、滞留、レビュー待ち、期限リスク、担当者負荷を見る
```

Sections:

- active assignments
- blocked assignments
- submitted / under review
- needs revision
- overdue
- waiting on human
- recently completed

Assignment row shows:

- Goal
- Mission
- Task Contract
- assignee
- status
- risk
- due
- last progress
- review status
- blocker
- PM next action

Primary actions:

- open assignment
- ask PM why blocked
- ask PM to reassign
- create review task
- escalate to Inbox

## /pm

Purpose:

```text
PM への指示、質問、再計画依頼
```

The PM surface is not the Goal Definition form. It is for steering active work.

Allowed user intents:

- ask status
- change priority
- pause / resume
- replan
- add constraint
- create new goal
- ask why
- ask evidence summary
- delegate something

PM response should include:

- what changed
- what PM will do next
- whether human decision is needed
- relevant Goal / Mission refs

## /autonomy

Purpose:

```text
PM の自発性を、人間が細かい逐次指示ではなく境界条件で管理する
```

Sections:

- autonomy level by Goal
- allowed PM initiatives
- standing orders
- interrupt rules
- budgets and parallelism limits
- approval-required actions
- active holds
- kill switches
- autonomy ledger

Controls:

- increase autonomy
- reduce autonomy
- pause PM
- pause Goal
- pause Mission
- pause Agent
- require plan approval
- require human review for next deliverable
- allow automatic reassignment
- allow low-risk PM initiatives

Autonomy Ledger shows:

- what PM did without asking
- why it was allowed
- what changed
- risk
- reversibility
- evidence refs

## /org

Purpose:

```text
PM/OM がチームの負荷、成長、委譲、Sub-PM 作成、責任境界を管理する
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

Primary actions:

- approve Sub-PM proposal
- reject Sub-PM proposal
- adjust responsibility boundary
- reduce authority
- ask PM to rebalance load
- create reviewer pool
- open org health evidence

This view should show management signals, not raw activity.

## /deliverables

Purpose:

```text
最終成果物と品質状態を見る
```

Shows:

- Deliverable title
- Goal
- status
- latest version
- quality gate result
- reviewer
- publish state
- evidence refs

## /agents

This is not the old agent table.

New `/agents` is a capability roster and operational status view for PM assignment.

Shows:

- humans
- AI agents
- capability
- availability
- current load
- active assignments
- queued assignments
- blocked assignments
- review backlog
- health
- trust
- approval boundaries
- missing capabilities
- suggested new agents
- output quality trend

Detailed runtime agent state remains under `/advanced/agents`.

Agent detail status shows:

- current assignments
- queue
- last activity
- last failure
- failure rate
- first-pass review rate
- permission boundary summary
- blocked reason
- recommended PM action

## Advanced Mode

Advanced mode is available but not inviting.

Use cases:

- investigate PM mistake
- inspect run evidence
- governance audit
- source correlation conflict
- raw redacted evidence access

Advanced should not appear as primary navigation for normal users unless enabled.

## Home / Morning Brief

If retained, `/home` answers:

```text
Do I need to act today?
```

Sections:

- top human decision
- PM brief by active Goal
- running without you
- goals at risk
- recently completed deliverables

## Mobile Rules

Mobile must support:

- review Inbox item
- approve / deny / ask PM
- read PM brief
- see next human action
- pause Goal

Mobile does not need:

- advanced evidence inspection
- dense mission tree editing
- governance matrix

## UI Anti-Patterns

Avoid:

- dashboard KPI grid as first screen
- generic chat as first screen
- Kanban as canonical model
- raw event streams in primary views
- agent activity feed as product center
- asking user to monitor all agents

## Acceptance Criteria

- First-time user lands on Goal Definition.
- Active user sees what needs them now.
- Every Inbox item has actions.
- Work view shows progress, not logs.
- Assignment dashboard shows blocked, overdue, and review-waiting work.
- Agent view shows availability, load, health, and permission boundaries.
- Org view shows overload, promotion candidates, delegation proposals, and Sub-PM boundaries.
- PM surface can steer active Goals.
- Advanced layer remains reachable for audit.
