# 18 Organization Scaling

## Purpose

ClawOps は小さなチームのために始まりますが、設計上は大きな Human x AI 組織へ育つ可能性があります。

そのため、最初から責任分界、階層、レビュー、権限、証跡を持つ必要があります。

## Scaling Model

```text
Founder
└─ PM / OM Agent
   ├─ Mission PM / Sub-PM
   │  ├─ Specialist Agents
   │  └─ Human Contributors
   ├─ Reviewer Agents
   ├─ Ops Agents
   └─ Human Decision Inbox
```

`OM` is the organization-management mode of the root PM. It judges when the organization should grow, when responsibility should be delegated, and when authority should be reduced.

## When To Introduce Sub-PMs

Sub-PM が必要になる条件:

- Goal が複数 Mission に分かれ、並列進行が多い
- 1つの PM がレビュー待ちを処理しきれない
- 分野ごとの判断基準が違う
- 長期運用で継続的な Mission がある
- 大規模 requirement hierarchy がある
- human attention is spent on coordination instead of decisions
- a participant has proven enough reliability to own a subtree

PM/OM should detect these conditions proactively. The human should not have to design the hierarchy from scratch.

## Sub-PM Responsibilities

Sub-PM は特定 Mission または Requirement subtree を担当します。

Allowed:

- sub requirements refinement
- task contract generation within mission
- assignment to approved agents
- progress monitoring
- first-level review
- escalation to root PM

Not allowed:

- Goal-level scope change
- production deploy approval
- budget increase approval
- policy change
- root PM authority change

## Promotion And Delegation

PM/OM should gradually increase responsibility for reliable participants.

```text
Executor
  -> Reliable Executor
  -> Reviewer
  -> Mission Lead
  -> Sub-PM
  -> Domain PM
```

Promotion signals:

- first-pass review rate
- deadline hit rate
- evidence quality
- escalation quality
- low revision count
- recovery after failure
- standing order compliance
- human override rate

Authority increase for privileged actions still requires governance checks and often human approval.

## Organization Objects

### Org Unit

```text
org_unit_id
parent_org_unit_id
name
purpose
owner_participant_id
pm_agent_id
scope
status
```

### Responsibility Boundary

```text
boundary_id
org_unit_id
allowed_goal_ids
allowed_requirement_ids
allowed_mission_ids
allowed_actions
approval_required_actions
budget_limit
escalation_target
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
promotion_candidates_json
sub_pm_recommendations_json
created_at
```

## Escalation Path

```text
Specialist Agent
  -> Sub-PM
  -> Root PM
  -> Human Inbox
```

Escalation must include:

- reason
- attempted actions
- evidence
- recommendation
- deadline impact

## OM Decisions

OM decisions include:

- create_sub_pm
- promote_participant
- reduce_authority
- rebalance_load
- split_org_unit
- create_reviewer_pool
- change_escalation_path
- update_responsibility_boundary

OM decisions that expand authority must create an Inbox approval if the new scope includes privileged actions.

## Review At Scale

Large orgs need independent review.

Patterns:

- maker/checker split
- QA agent reviews dev agent
- editor agent reviews writer agent
- security agent reviews ops changes
- human reviews final high-impact decisions

PM should avoid assigning reviewer and maker to the same agent for high-risk work.

## Capability Directory

As organization grows, Capability Roster becomes a directory.

It must support:

- skill search
- availability
- trust level
- historical success
- review specialty
- permission boundary
- cost profile
- current load

## Governance At Scale

Policies move from simple user preferences to org-level rules.

Examples:

```text
No agent can approve its own output.
Production deploy requires human approval.
Data deletion requires backup evidence.
External send requires final human review.
Critical tasks require independent review.
Sub-PM budget limit: $20 per goal unless approved.
```

## UI At Scale

The UI should not become a giant dashboard.

Scale through:

- Goal portfolio
- Inbox prioritization
- PM summaries
- organization health
- delegation proposals
- promotion candidates
- org unit filters
- exception views
- advanced audit only on demand

Avoid:

- per-agent firehose
- all-task Kanban across org
- vanity productivity metrics

## MVP Constraint

Do not implement full org hierarchy in MVP.

But design data models so future expansion does not require rewriting:

- Participant can be human or AI
- PM can assign to sub-PM later
- PM/OM can propose Sub-PM creation
- responsibility boundaries can be stored
- Requirement tree supports ownership
- Review Contract supports separate reviewer
- Decision has escalation target
- Capability has trust and evidence

## Acceptance Criteria

- Current model can represent one PM and many agents.
- Model can later add Sub-PMs without changing Goal/Requirement fundamentals.
- PM/OM can propose org growth based on health signals.
- Review system supports maker/checker separation.
- Escalation path is explicit.
- Human Inbox remains the final authority for privileged decisions.
