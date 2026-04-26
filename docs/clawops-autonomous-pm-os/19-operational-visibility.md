# 19 Operational Visibility

## Purpose

ClawOps は PM エージェントが主役ですが、組織が大きくなるほど人間と PM は全体の流れを見られる必要があります。

ここで必要なのは、従来型の監視ダッシュボードではなく、プロジェクト運営の詰まりを発見するための可視化です。

対象:

- Task / Assignment の状況
- Review backlog
- Blocker
- Human waiting
- Agent availability
- Agent load
- Agent health
- Agent permission boundary
- Agent output quality

## Principle

```text
Show flow and exceptions, not raw activity.
```

表示すべきもの:

- 誰が何を持っているか
- どこで止まっているか
- レビュー待ちはどれか
- 期限リスクはどれか
- エージェントが過負荷か
- エージェントが権限不足で止まっているか
- PM が次に何をするつもりか

表示しないもの:

- raw logs
- all tool calls
- token stream
- meaningless activity count
- vanity productivity score

## Assignment Dashboard

Route:

```text
/assignments
```

Purpose:

```text
Task Contract と Assignment の流量、担当、滞留、レビュー待ち、ブロックを把握する
```

Default sections:

```text
Active assignments
Blocked assignments
Submitted / under review
Needs revision
Overdue
Waiting on human
Recently completed
```

Default columns:

```text
assignment_id
goal
mission
task_contract
assignee
assignee_type
status
risk
due
last_progress
review_status
blocker
next_action
```

Views:

```text
by goal
by mission
by assignee
by status
by risk
blocked only
review queue
overdue
waiting on human
```

## Assignment Flow Board

The dashboard can show columns, but it is not the canonical data model.

```text
Ready
Assigned
In Progress
Submitted
Under Review
Needs Revision
Done
Blocked
```

Each card shows:

- Task Contract title
- Goal / Mission
- assignee
- due time
- risk
- review state
- blocker state
- PM next action

## Review Queue

Review queue is first-class.

```text
Review Queue
├─ automated review running
├─ PM review needed
├─ peer agent review needed
├─ human review needed
└─ failed review / needs revision
```

This matters because submitted work is not done until reviewed.

Review queue columns:

```text
deliverable
assignment
review_contract
reviewer
review_type
submitted_at
age
failed_criteria
next_action
```

## Agent Status Visualization

Route:

```text
/agents
/agents/:agent_id/status
```

Purpose:

```text
PM がアサイン判断に使う agent の稼働、負荷、能力、権限、品質傾向を見る
```

Agent status summary:

```text
availability
health
current_load
active_assignments
review_backlog
last_activity
capability_match
permission_boundary
risk_tier
quality_trend
failure_rate
blocked_reason
```

Agent states:

```text
available
busy
overloaded
blocked
needs_attention
offline
paused
permission_limited
unknown
```

## Agent Detail

Agent detail should show:

- current assignments
- queue
- capabilities
- allowed tools
- forbidden tools
- approval-required actions
- recent review results
- failure / retry history
- last heartbeat or last run
- current workspace
- evidence links

Do not default to raw session logs.

## PM Assignment Heatmap

For larger organizations, show a compact heatmap.

Rows:

```text
participants / agents
```

Columns:

```text
active
queued
reviewing
blocked
overdue
risk
```

This helps PM rebalance work.

## Derived Views

### Assignment Dashboard State

```text
goal_id
assignments_total
active_count
blocked_count
under_review_count
needs_revision_count
overdue_count
waiting_on_human_count
done_24h_count
next_bottleneck
pm_recommendation
```

### Agent Operational Status

```text
agent_id
participant_id
availability_status
health_status
current_load
max_parallel_assignments
active_assignment_count
queued_assignment_count
under_review_count
blocked_assignment_count
last_activity_at
last_success_at
last_failure_at
failure_rate_7d
first_pass_review_rate_7d
permission_boundary_summary
blocked_reason
recommended_action
```

## PM Actions From Dashboard

Allowed actions:

- open assignment
- ask PM why blocked
- ask PM to rebalance
- ask PM to reassign
- pause assignment
- create review task
- escalate to Inbox
- open evidence

Human approval may be required for:

- cancelling high-impact work
- assigning privileged agent
- changing scope
- bypassing review

## UI Placement

Primary nav can include:

```text
Assignments
Agents
```

But the first screen remains Goal Definition or Goal Command Center.

Recommended navigation:

```text
Goals
Inbox
Work
Assignments
Agents
PM
Deliverables
```

Advanced agent runtime details remain under:

```text
/advanced/agents
/advanced/runs
```

## Anti-Patterns

Do not:

- make dashboards the product center again
- show all agent activity as a feed
- rank humans and agents with simplistic productivity scores
- mark busy as healthy
- hide review backlog
- hide permission-limited agents

## Acceptance Criteria

- User can see all active assignments by Goal, Mission, and assignee.
- User can see blocked, overdue, and review-waiting assignments.
- User can see agent availability, load, and health.
- PM can use the views to reassign or rebalance work.
- Primary views avoid raw logs and link to Advanced only when needed.
