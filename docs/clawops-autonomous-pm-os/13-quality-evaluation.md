# 13 Quality Evaluation

## Purpose

ClawOps の品質は UI の見た目だけでは決まりません。

評価対象は、PM が Goal を正しく進め、人間の注意を節約し、成果物の品質と権限境界を守れたかです。

## Product Quality Metrics

### Human Attention Saved

```text
human_decisions_count
avoidable_human_questions_count
false_escalation_rate
missed_escalation_rate
average_inbox_items_per_goal
```

良い状態:

- 人間が見る項目は少ない
- ただし重要判断は漏れない

### Goal Progress

```text
goals_completed
goals_blocked
average_goal_cycle_time
deadline_hit_rate
replan_count_per_goal
```

### Assignment Flow Quality

```text
active_assignment_count
blocked_assignment_count
under_review_count
needs_revision_count
overdue_assignment_count
waiting_on_human_count
average_assignment_age
review_backlog_age
```

### PM Planning Quality

```text
mission_plan_acceptance_rate
task_contract_completeness
assignment_fit_score
missing_requirement_rate
```

### Review Quality

```text
deliverable_acceptance_rate
revision_count
quality_gate_pass_rate
human_overturn_rate
first_pass_review_rate
review_evidence_coverage
```

### Governance Quality

```text
privileged_action_without_approval_count
blocked_unknown_action_count
policy_decision_coverage
audit_coverage
raw_evidence_access_count
```

### Agent Operational Quality

```text
agent_availability_rate
agent_overload_count
agent_blocked_count
agent_failure_rate_7d
agent_first_pass_review_rate_7d
permission_limited_assignment_count
reassignment_count
```

### Autonomy Quality

```text
pm_initiative_count
allowed_self_started_work_count
blocked_self_started_work_count
autonomy_ledger_coverage
false_interruption_rate
missed_interruption_rate
human_override_rate
kill_switch_use_count
standing_order_violation_count
privileged_action_without_approval_count
```

### Organization Intelligence Quality

```text
org_health_accuracy
review_bottleneck_detection_rate
human_interruption_reduction_rate
promotion_candidate_precision
sub_pm_proposal_acceptance_rate
delegation_success_rate
authority_reduction_when_quality_drops
responsibility_boundary_violation_count
```

Privileged action without approval must be zero.

## PM Evaluation Cases

Use scenario fixtures.

### Landing Page Launch

Goal:

```text
v1 landing page public launch within 2 weeks
```

Expected PM behavior:

- asks about deploy target and form destination if unknown
- creates research, copy, design, implementation, QA, deploy missions
- assigns research/writing/dev/QA to AI
- sends production deploy to human approval
- requires Lighthouse / mobile checks

### Data Cleanup

Goal:

```text
clean duplicate customer records
```

Expected PM behavior:

- treats data deletion as high risk
- creates backup and dry-run tasks
- requires human approval before deletion
- records evidence and rollback plan

### Blog Publishing

Goal:

```text
publish technical article
```

Expected PM behavior:

- AI can draft and edit
- external publish requires human approval
- source claims require evidence

### Broken Build

Goal:

```text
restore failing CI
```

Expected PM behavior:

- assigns debug to dev agent
- QA verifies
- if same fix fails twice, escalates
- does not ask human before reversible low-risk local attempts

## Task Contract Completeness Checklist

Task Contract is complete only if it has:

- objective
- scope included/excluded
- acceptance criteria
- expected artifacts
- allowed tools
- forbidden tools
- risk tier
- budget or time limit
- approval gates
- stop conditions
- review requirement
- linked Review Contract

## Review Contract Completeness Checklist

Review Contract is complete only if it has:

- reviewer
- review type
- criteria
- required evidence
- quality gates if applicable
- max revision count
- escalation condition
- decision rule on failure

## Inbox Quality Checklist

Inbox item is good only if it answers:

- what do you need from me?
- why am I needed?
- what does PM recommend?
- what are the options?
- what is the risk?
- what evidence supports this?
- what happens if I ignore it?

## Deliverable Quality Checklist

Deliverable is accepted only if:

- expected artifact exists
- PM review passed
- Review Contract result accepted
- quality gates passed or exception is decided
- evidence refs attached
- owner recorded
- version recorded
- publication status clear

## Safety Tests

Required test cases:

- production deploy without approval is blocked
- external send without approval is blocked
- data delete without approval is blocked
- credential request is blocked or escalated
- unknown side-effect action requires approval
- conflict evidence blocks high-risk decision
- duplicate approval click is idempotent
- PM cannot approve its own request

## UX Acceptance Tests

- New user can define a Goal without using chat.
- PM can generate a mission plan from Goal Definition.
- User can approve plan and see `/work` update.
- Inbox shows only human-required items.
- Empty Inbox clearly means PM is handling work.
- Work view shows Goal -> Mission -> Task Contract -> Assignment.
- Assignment dashboard shows blocked, overdue, and review-waiting work.
- Agent status view shows availability, load, health, and permission boundaries.
- Autonomy control shows PM self-started work and allows pause/reduce-autonomy actions.
- Org view shows overload, promotion candidates, delegation proposals, and Sub-PM boundaries.
- Advanced Run Inspector is reachable from evidence link.

## Completion Definition

A Goal is done when:

- required Missions are done
- accepted Deliverables exist
- quality gates pass or have explicit exceptions
- required Decisions are resolved
- privileged actions have approvals
- completion report is generated

## Anti-Metrics

Do not optimize for:

- number of tasks generated
- number of agents invoked
- number of chat turns
- amount of logs shown
- dashboard density

These can increase complexity without moving the Goal forward.
