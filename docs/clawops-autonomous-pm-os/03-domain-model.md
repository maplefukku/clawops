# 03 Domain Model

## Design Center

データモデルの中心は `Goal` です。

`Run` や `Agent` は実行レイヤーの重要オブジェクトですが、プロダクトの中心ではありません。

## Object Graph

```text
Organization
└─ Goal
   ├─ Requirement
   ├─ Constraint
   ├─ Participant
   ├─ Mission
   │  ├─ Task Contract
   │  │  ├─ Assignment
   │  │  │  ├─ Agent Run
   │  │  │  ├─ Human Task
   │  │  │  └─ Evidence
   │  │  ├─ Checkpoint
   │  │  └─ Deliverable
   │  └─ Decision
   ├─ Inbox Item
   └─ Completion Report
```

## Core Objects

### Goal

ユーザーが達成したい最終目的。

```text
goal_id
title
description
desired_outcome
status
priority
created_by
pm_agent_id
created_at
updated_at
target_start_at
target_end_at
actual_completed_at
success_criteria_json
```

Status:

```text
draft
needs_clarification
planning
awaiting_plan_approval
active
paused
blocked
at_risk
completed
cancelled
failed
archived
```

### Requirement

Goal を実現するために満たすべき要求。抽象度の高い夢、哲学、戦略、機能要求、品質要求、制約を階層で扱う。

```text
requirement_id
goal_id
parent_requirement_id
requirement_type
abstraction_level
title
description
source
status
priority
acceptance_signal
verification_method
owner_participant_id
created_by_actor_id
pm_generated
confidence
evidence_refs_json
created_at
updated_at
```

Requirement types:

```text
vision
principle
strategy
outcome
functional
non_functional
quality
constraint
research_question
assumption
open_question
```

Abstraction levels:

```text
0 dream / philosophy
1 strategic intent
2 goal
3 outcome
4 requirement
5 task-ready requirement
```

PM は抽象度 0-3 の要求を、必要に応じて 4-5 の sub requirements へ自発的に分解する。

### Constraint

期限、予算、品質、禁止事項、承認条件。

```text
constraint_id
goal_id
constraint_type
name
description
severity
source
enforcement_mode
created_at
```

Constraint types:

```text
deadline
budget
quality
approval_required
forbidden_action
tool_limit
data_policy
legal
security
brand
scope
```

Enforcement mode:

```text
hard_block
approval_gate
pm_warning
quality_gate
informational
```

### Participant

参加できる人間または AI エージェント。

```text
participant_id
goal_id
participant_type
display_name
actor_ref
agent_id
human_ref
availability_json
approval_authority_json
status
```

Participant types:

```text
human
ai_agent
external_vendor
system
unknown
```

### Capability

人間・AI ができること。

```text
capability_id
participant_id
capability_key
display_name
level
confidence
evidence_refs_json
limitations_json
requires_approval_for_json
```

Capability confidence:

```text
declared
configured
observed
verified
unknown
```

### Agent

利用可能な AI エージェント。既存 `agent` モデルを拡張利用する。

新設計では Agent は Goal に参加する Participant の一種です。

追加で必要な属性:

```text
current_queue_count
active_assignment_count
max_parallel_assignments
autonomy_level
trust_level
can_be_created_by_pm
requires_approval_to_create
availability_status
health_status
blocked_reason
first_pass_review_rate_7d
failure_rate_7d
```

### Mission

Goal を分解した大きな仕事単位。

```text
mission_id
goal_id
parent_mission_id
title
description
status
owner_participant_id
pm_rationale
priority
sequence_index
depends_on_mission_ids_json
created_by_pm_plan_id
created_at
updated_at
```

Mission status:

```text
planned
ready
active
waiting
blocked
under_review
done
cancelled
replanned
```

### Task Contract

アサイン可能な具体タスク。Assignment の前に必ず存在する。

```text
task_contract_id
goal_id
mission_id
title
objective
scope
constraints_json
allowed_tools_json
forbidden_tools_json
expected_artifacts_json
acceptance_criteria_json
risk_tier
budget_json
deadline_at
approval_gates_json
stop_conditions_json
review_required
created_by_actor_id
status
created_at
updated_at
```

Task Contract は Requirement を満たすための実行単位です。

```text
requirement_ids_json
```

### Assignment

誰に何を任せたか。

```text
assignment_id
task_contract_id
assignee_participant_id
assignee_type
assigned_by_actor_id
assignment_reason
status
started_at
due_at
completed_at
last_progress_at
current_run_id
retry_count
```

Assignment status:

```text
proposed
assigned
accepted
in_progress
submitted
under_review
needs_revision
blocked
done
failed
cancelled
reassigned
```

### Checkpoint

PM が進捗を評価する節目。

```text
checkpoint_id
goal_id
mission_id
task_contract_id
checkpoint_type
scheduled_at
completed_at
status
evaluation_summary
next_action
evidence_refs_json
created_by_actor_id
```

Checkpoint types:

```text
plan_review
progress_review
artifact_review
quality_gate
risk_review
deadline_review
completion_review
```

### Review Contract

Task 実行後のレビュー条件。Task Contract と対になる。

```text
review_contract_id
task_contract_id
goal_id
mission_id
review_type
reviewer_participant_id
reviewer_actor_id
criteria_json
evidence_required_json
quality_gate_refs_json
decision_required_if_failed
max_revision_count
status
created_at
updated_at
```

Review types:

```text
pm_review
peer_agent_review
human_review
automated_quality_gate
security_review
legal_review
final_acceptance
```

### Review Result

```text
review_result_id
review_contract_id
assignment_id
deliverable_id
result
summary
passed_criteria_json
failed_criteria_json
revision_request
risk_tier
confidence
evidence_refs_json
reviewed_by_actor_id
reviewed_at
```

Review result:

```text
accepted
needs_revision
rejected
escalated
blocked_by_policy
requires_human_decision
```

### Decision

人間判断が必要な事項。

```text
decision_id
goal_id
mission_id
task_contract_id
assignment_id
decision_type
title
question
pm_recommendation
options_json
risk_tier
confidence
required_by_at
status
decided_by_participant_id
decision_value_json
decided_at
evidence_refs_json
```

Decision types:

```text
approval
product_choice
scope_change
budget_change
credential_request
external_send
production_deploy
data_delete
quality_exception
human_review
escalation
```

### Evidence

判断や成果物の根拠。

既存 Evidence Store を利用し、Goal 系オブジェクトに紐付ける。

```text
evidence_id
goal_id
mission_id
task_contract_id
assignment_id
deliverable_id
source_kind
source_ref
summary
confidence
redaction_status
captured_at
```

### Deliverable

最終成果物または中間成果物。

```text
deliverable_id
goal_id
mission_id
task_contract_id
assignment_id
title
deliverable_type
location_ref
status
version
submitted_by_participant_id
reviewed_by_actor_id
quality_status
acceptance_results_json
evidence_refs_json
created_at
updated_at
```

Deliverable status:

```text
expected
draft
submitted
under_review
revision_requested
accepted
rejected
published
archived
```

## Important Relationships

```text
Goal 1..n Mission
Goal 1..n Requirement
Requirement 1..n Requirement
Goal 1..n Constraint
Goal 1..n Participant
Participant 1..n Capability
Mission 1..n Task Contract
Requirement n..n Task Contract
Task Contract 0..n Assignment
Task Contract 0..n Review Contract
Review Contract 0..n Review Result
Task Contract 0..n Checkpoint
Assignment 0..n Run
Assignment 0..n Evidence
Assignment 0..n Deliverable
Decision 1..n Evidence
Deliverable 1..n Evidence
```

## Derived Views

### Goal Command State

Goal の現在状態を UI に出すための集約。

```text
goal_id
status
progress_percent
missions_total
missions_done
tasks_total
tasks_done
blocked_count
decisions_pending_count
approvals_pending_count
at_risk_reasons_json
next_checkpoint_at
next_human_action
```

### PM Work Queue

PM が次に何をすべきか。

```text
observe_items
planning_items
assignment_items
review_items
decision_items
replan_items
report_items
```

### Assignment Dashboard State

Assignment の運営状況を UI に出すための集約。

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

PM がアサインや再アサインに使う agent 状態の集約。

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

### Autonomy Envelope

PM が自発的に動ける範囲。

```text
autonomy_envelope_id
scope_type
scope_id
autonomy_level
allowed_initiatives_json
approval_required_actions_json
budget_limits_json
parallelism_limits_json
interrupt_rules_json
standing_order_refs_json
kill_switches_json
status
created_at
updated_at
```

### Standing Order

人間が PM に与える継続的な運営指示。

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

### PM Initiative

PM が自発的に開始した仕事。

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

### Autonomy Ledger Entry

PM が人間に聞かずに行ったことの人間可読な記録。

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

### Organization Health Snapshot

```text
org_health_snapshot_id
goal_id
org_unit_id
health_state
assignment_flow_summary_json
review_backlog_summary_json
human_interruption_load_json
agent_load_distribution_json
ownership_clarity
promotion_candidates_json
sub_pm_recommendations_json
created_at
```

Health states:

```text
healthy
strained
overloaded
fragmented
unsafe
stalled
```

### Responsibility Boundary

```text
responsibility_boundary_id
org_unit_id
participant_id
pm_agent_id
scope_json
allowed_actions_json
approval_required_actions_json
budget_limit_json
escalation_target
status
created_at
updated_at
```

### Delegation Decision

```text
delegation_decision_id
goal_id
participant_id
decision_type
from_role
to_role
reason
promotion_signals_json
risk_tier
human_approval_required
status
decided_by_actor_id
evidence_refs_json
created_at
```

## State Ownership Rule

PM は状態を直接書き換えるのではなく、意図をイベントとして記録します。

```text
pm_plan_created
mission_created
task_contract_created
assignment_proposed
assignment_started
deliverable_submitted
checkpoint_evaluated
decision_requested
decision_resolved
pm_initiative_started
autonomy_ledger_entry_created
org_health_evaluated
delegation_decision_created
mission_replanned
goal_completed
```

DB は現在状態を持ってよいですが、重要な遷移はイベントから監査可能にします。
