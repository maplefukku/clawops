# 11 API And Storage

## Storage Principle

Persist Goal-first state, while retaining existing Run / Agent / Evidence structures for execution and audit.

Initial implementation can use the existing frontend mock store, but the schema should be shaped as if it will move to SQLite/Postgres.

## Tables

Goal-first tables:

```text
goals
requirements
constraints
participants
capabilities
missions
task_contracts
assignments
assignment_progress_updates
review_contracts
review_results
assignment_dashboard_snapshots
agent_operational_status_snapshots
autonomy_envelopes
standing_orders
pm_initiatives
autonomy_ledger_entries
org_health_snapshots
responsibility_boundaries
delegation_decisions
om_ledger_entries
checkpoints
decisions
inbox_items
deliverables
quality_gates
pm_plans
pm_plan_versions
pm_actions
replan_proposals
goal_completion_reports
```

Existing / advanced tables to retain:

```text
agents
runs
events
approvals
evidence
claims
correlation_edges
policy_decisions
audit_logs
source_records
redaction_results
```

## Goal Table

```sql
goals (
  goal_id text primary key,
  title text not null,
  description text not null,
  desired_outcome text,
  status text not null,
  priority text not null,
  created_by_actor_id text not null,
  pm_agent_id text not null,
  target_start_at text,
  target_end_at text,
  actual_completed_at text,
  success_criteria_json text not null,
  created_at text not null,
  updated_at text not null
)
```

## Mission Table

```sql
missions (
  mission_id text primary key,
  goal_id text not null,
  parent_mission_id text,
  title text not null,
  description text,
  status text not null,
  owner_participant_id text,
  pm_rationale text,
  priority text not null,
  sequence_index integer not null,
  depends_on_mission_ids_json text not null,
  created_by_pm_plan_id text,
  created_at text not null,
  updated_at text not null
)
```

## Requirement Table

```sql
requirements (
  requirement_id text primary key,
  goal_id text not null,
  parent_requirement_id text,
  requirement_type text not null,
  abstraction_level integer not null,
  title text not null,
  description text,
  source text not null,
  status text not null,
  priority text not null,
  acceptance_signal text,
  verification_method text,
  owner_participant_id text,
  created_by_actor_id text not null,
  pm_generated integer not null,
  confidence text not null,
  evidence_refs_json text not null,
  created_at text not null,
  updated_at text not null
)
```

## Task Contract Table

```sql
task_contracts (
  task_contract_id text primary key,
  goal_id text not null,
  mission_id text not null,
  requirement_ids_json text not null,
  title text not null,
  objective text not null,
  scope_json text not null,
  constraints_json text not null,
  allowed_tools_json text not null,
  forbidden_tools_json text not null,
  expected_artifacts_json text not null,
  acceptance_criteria_json text not null,
  risk_tier text not null,
  budget_json text not null,
  deadline_at text,
  approval_gates_json text not null,
  stop_conditions_json text not null,
  review_required integer not null,
  created_by_actor_id text not null,
  status text not null,
  created_at text not null,
  updated_at text not null
)
```

## Review Contract Table

```sql
review_contracts (
  review_contract_id text primary key,
  task_contract_id text not null,
  goal_id text not null,
  mission_id text not null,
  review_type text not null,
  reviewer_participant_id text,
  reviewer_actor_id text,
  criteria_json text not null,
  evidence_required_json text not null,
  quality_gate_refs_json text not null,
  decision_required_if_failed integer not null,
  max_revision_count integer not null,
  status text not null,
  created_at text not null,
  updated_at text not null
)
```

## Review Result Table

```sql
review_results (
  review_result_id text primary key,
  review_contract_id text not null,
  assignment_id text not null,
  deliverable_id text,
  result text not null,
  summary text not null,
  passed_criteria_json text not null,
  failed_criteria_json text not null,
  revision_request text,
  risk_tier text not null,
  confidence text not null,
  evidence_refs_json text not null,
  reviewed_by_actor_id text not null,
  reviewed_at text not null
)
```

## API Response Shape

All responses:

```json
{
  "data": {},
  "meta": {
    "generated_at": "2026-04-26T10:00:00+09:00",
    "mode": "mock | local | live",
    "source_confidence": "derived",
    "evidence_count": 0,
    "warnings": []
  }
}
```

## Goal APIs

```text
GET    /api/goals
POST   /api/goals
GET    /api/goals/:goal_id
PATCH  /api/goals/:goal_id
POST   /api/goals/:goal_id/clarify
POST   /api/goals/:goal_id/refine-requirements
POST   /api/goals/:goal_id/plan
POST   /api/goals/:goal_id/approve-plan
POST   /api/goals/:goal_id/pause
POST   /api/goals/:goal_id/resume
POST   /api/goals/:goal_id/complete
GET    /api/goals/:goal_id/report
```

## Requirement APIs

```text
GET    /api/goals/:goal_id/requirements
POST   /api/goals/:goal_id/requirements
GET    /api/requirements/:requirement_id
PATCH  /api/requirements/:requirement_id
POST   /api/requirements/:requirement_id/refine
POST   /api/requirements/:requirement_id/verify
```

## Mission APIs

```text
GET    /api/goals/:goal_id/missions
POST   /api/goals/:goal_id/missions
GET    /api/missions/:mission_id
PATCH  /api/missions/:mission_id
POST   /api/missions/:mission_id/replan
POST   /api/missions/:mission_id/pause
POST   /api/missions/:mission_id/resume
```

## Task Contract APIs

```text
GET    /api/missions/:mission_id/task-contracts
POST   /api/missions/:mission_id/task-contracts
GET    /api/task-contracts/:task_contract_id
PATCH  /api/task-contracts/:task_contract_id
POST   /api/task-contracts/:task_contract_id/assign
POST   /api/task-contracts/:task_contract_id/review
```

## Review APIs

```text
GET    /api/task-contracts/:task_contract_id/review-contracts
POST   /api/task-contracts/:task_contract_id/review-contracts
GET    /api/review-contracts/:review_contract_id
POST   /api/review-contracts/:review_contract_id/results
POST   /api/review-results/:review_result_id/apply
```

## Assignment APIs

```text
GET    /api/assignments
GET    /api/assignments/dashboard
GET    /api/assignments/:assignment_id
POST   /api/assignments/:assignment_id/start
POST   /api/assignments/:assignment_id/progress
POST   /api/assignments/:assignment_id/submit
POST   /api/assignments/:assignment_id/block
POST   /api/assignments/:assignment_id/cancel
POST   /api/assignments/:assignment_id/reassign
```

## Agent Operational APIs

```text
GET    /api/agents/status
GET    /api/agents/:agent_id/status
GET    /api/agents/:agent_id/assignments
GET    /api/agents/:agent_id/review-results
POST   /api/agents/:agent_id/pause
POST   /api/agents/:agent_id/resume
```

Primary `/api/agents/status` is for assignment decisions. Deep runtime inspection stays in Advanced APIs.

## Inbox APIs

```text
GET    /api/inbox
GET    /api/inbox/:inbox_item_id
POST   /api/inbox/:inbox_item_id/decide
POST   /api/inbox/:inbox_item_id/ask-pm
POST   /api/inbox/:inbox_item_id/dismiss
```

Decision request:

```json
{
  "decision": "approve_once",
  "reason": "reviewed evidence",
  "constraints": {
    "expires_at": "2026-05-10T20:00:00+09:00"
  },
  "idempotency_key": "inbox_001:approve_once:20260510T161200"
}
```

## PM APIs

```text
POST   /api/pm/message
POST   /api/pm/observe
POST   /api/pm/plan
POST   /api/pm/replan
POST   /api/pm/review
POST   /api/pm/initiate
GET    /api/pm/actions
GET    /api/pm/brief
```

## Autonomy APIs

```text
GET    /api/autonomy/envelopes
GET    /api/goals/:goal_id/autonomy
PATCH  /api/goals/:goal_id/autonomy
GET    /api/goals/:goal_id/standing-orders
POST   /api/goals/:goal_id/standing-orders
PATCH  /api/standing-orders/:standing_order_id
GET    /api/pm/initiatives
POST   /api/pm/initiatives/:pm_initiative_id/cancel
GET    /api/autonomy/ledger
POST   /api/autonomy/pause-pm
POST   /api/autonomy/pause-goal
POST   /api/autonomy/pause-mission
POST   /api/autonomy/pause-agent
```

## Organization Management APIs

```text
GET    /api/org/health
GET    /api/org/delegation
GET    /api/org/responsibility-boundaries
POST   /api/org/responsibility-boundaries
PATCH  /api/org/responsibility-boundaries/:boundary_id
GET    /api/org/sub-pm-proposals
POST   /api/org/sub-pm-proposals/:proposal_id/decide
GET    /api/org/promotion-candidates
POST   /api/org/delegation-decisions
GET    /api/org/om-ledger
```

Sub-PM creation and authority expansion must route through policy and Inbox when privileged scope is requested.

## Participant And Capability APIs

```text
GET    /api/participants
POST   /api/participants
GET    /api/participants/:participant_id
PATCH  /api/participants/:participant_id
GET    /api/capabilities
POST   /api/agents/propose
POST   /api/agents/create
```

`POST /api/agents/create` must enforce approval gates.

## Deliverable APIs

```text
GET    /api/goals/:goal_id/deliverables
GET    /api/deliverables/:deliverable_id
POST   /api/deliverables/:deliverable_id/review
POST   /api/deliverables/:deliverable_id/accept
POST   /api/deliverables/:deliverable_id/request-revision
```

## Mock Mode

Phase 1 can implement all APIs with mock state.

Mock mode should still obey:

- idempotency
- policy gates
- status transitions
- evidence refs
- Goal-first object graph

## Live Mode

When connected to OpenClaw:

```text
Goal / Mission / Task Contract state: ClawOps backend
Agent execution: OpenClaw Gateway
Run / Event / Evidence: OpenClaw + Control Tower ingestion
```

## Data Integrity Rules

- Never delete Decision records.
- Never overwrite PM plan versions.
- Replans create new versions.
- Assignment retries create events.
- Evidence refs are append-only.
- Approval decisions are idempotent.
- Raw evidence is never exposed in primary APIs.

## Acceptance Criteria

- Goal can be created through API.
- PM can create Mission plan through API.
- PM can refine abstract requirements through API.
- Task Contract can be assigned.
- Assignment dashboard can show blocked, overdue, and review-waiting work.
- Agent status APIs can show availability, load, health, and permission boundaries.
- PM initiatives are policy-checked against Autonomy Envelope.
- Autonomy Ledger can show what PM did without asking.
- Org APIs can show health, delegation proposals, Sub-PM proposals, and responsibility boundaries.
- Submitted Assignment can be reviewed through Review Contract.
- Inbox decision can update blocked assignment.
- Deliverables can be reviewed.
- All objects can trace back to Goal.
