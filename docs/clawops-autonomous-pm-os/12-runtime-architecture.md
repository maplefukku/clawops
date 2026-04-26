# 12 Runtime Architecture

## Architecture Overview

```text
ClawOps UI
  ├─ Goal Definition
  ├─ Inbox
  ├─ Work
  ├─ PM
  ├─ Autonomy
  ├─ Org
  └─ Advanced

ClawOps Backend
  ├─ Goal Service
  ├─ PM Orchestrator
  ├─ Mission Planner
  ├─ Task Contract Service
  ├─ Assignment Dispatcher
  ├─ Checkpoint Scheduler
  ├─ Review Engine
  ├─ Operational Visibility Service
  ├─ Autonomy Control Service
  ├─ Organization Intelligence Service
  ├─ Decision / Inbox Service
  ├─ Governance / Policy Service
  ├─ Evidence Adapter
  └─ Agent Capability Registry

Execution Substrate
  ├─ OpenClaw Gateway
  ├─ AI agents
  ├─ Human tasks
  ├─ Workspace
  ├─ Tool runtimes
  └─ Observability / Evidence
```

## Component Responsibilities

### Goal Service

- stores Goal Definition
- stores Constraints
- owns Goal status
- exposes Goal Command State

### PM Orchestrator

- runs PM loop
- calls planner, dispatcher, review engine, inbox service
- records PM actions
- maintains plan versions

### Mission Planner

- converts Goal into Missions
- creates Task Contract drafts
- detects missing requirements
- proposes replans

### Task Contract Service

- validates Task Contract completeness
- stores scope, tools, acceptance criteria
- enforces no Assignment without Task Contract

### Assignment Dispatcher

- selects assignee
- dispatches AI tasks to OpenClaw Gateway
- creates human assignments as Inbox items
- tracks assignment lifecycle

### Checkpoint Scheduler

- creates scheduled reviews
- detects stale assignments
- triggers PM observe/review

### Review Engine

- evaluates deliverables
- checks acceptance criteria
- runs quality gates
- creates revision requests

### Operational Visibility Service

- computes assignment dashboard state
- computes review backlog
- computes blocked and overdue work
- computes agent operational status
- summarizes load, availability, health, and permission boundaries
- recommends reassignment or rebalancing actions to PM

### Autonomy Control Service

- stores Autonomy Envelopes
- stores Standing Orders
- evaluates whether PM may self-initiate work
- enforces autonomy budgets and parallelism limits
- applies pause / hold / kill switches
- writes Autonomy Ledger entries
- determines whether PM should proceed, batch, brief, or interrupt

### Organization Intelligence Service

- computes organization health
- detects overload, review bottlenecks, and coordination drag
- identifies promotion candidates
- proposes Sub-PMs and reviewer pools
- manages responsibility boundaries
- creates delegation decisions
- writes OM ledger entries
- routes privileged authority expansion to Inbox

### Decision / Inbox Service

- creates human decision items
- records decisions
- applies decision effects idempotently
- sorts and filters Inbox

### Governance / Policy Service

- classifies risk
- evaluates action policy
- enforces approval gates
- writes audit

### Evidence Adapter

- links Goal objects to run/event/artifact evidence
- provides redacted summaries
- defers raw evidence to Advanced mode

### Agent Capability Registry

- knows human and AI capabilities
- tracks availability and current load
- supports new agent proposal

## Runtime Modes

### Mock Mode

No OpenClaw dependency.

Used for:

- design validation
- Vercel preview
- frontend iteration

### Local Live Mode

ClawOps backend connects to local OpenClaw Gateway.

Used for:

- real user local operation
- founder PM agent
- actual AI task dispatch

### Team Mode

Shared backend, multiple humans, persistent storage.

Used later.

## PM Loop Scheduling

PM loop can run on:

- user action
- assignment progress update
- checkpoint due
- inbox decision resolved
- run completed
- periodic timer

Initial implementation should be event-driven with manual trigger, not constantly autonomous.

## Execution Flow

```text
1. User creates Goal.
2. PM creates plan.
3. Human approves or edits plan.
4. PM creates Task Contracts.
5. PM dispatches Assignments.
6. Agents/humans submit progress and deliverables.
7. PM reviews.
8. PM continues, replans, or escalates to Inbox.
9. Human decisions unblock work.
10. PM completes Goal and writes report.
```

## AI Dispatch Flow

```text
Task Contract
  -> policy check
  -> assignee selection
  -> gateway dispatch
  -> run created
  -> progress/evidence collected
  -> deliverable submitted
  -> PM review
```

## Human Task Flow

```text
Task Contract
  -> participant selected
  -> Inbox item created
  -> human completes task or decides
  -> PM applies result
  -> next assignment or review
```

## Event Bus

Suggested domain events:

```text
goal.created
goal.plan_requested
pm.clarification_requested
pm.plan_created
plan.approved
mission.created
task_contract.created
assignment.created
assignment.progressed
assignment.submitted
assignment.blocked
review.completed
decision.requested
decision.resolved
replan.created
goal.completed
```

## Advanced Layer Integration

Advanced screens consume:

- runs
- events
- evidence
- agents
- approvals
- governance

Primary screens consume:

- goals
- missions
- assignments
- inbox items
- deliverables
- PM summaries

Primary screens may link to Advanced evidence but should not embed raw details.

## Failure Handling

### Gateway Down

PM cannot dispatch AI tasks.

Behavior:

- mark live execution unavailable
- keep Goal state
- create Inbox warning only if active work is blocked
- continue human tasks

### Agent Failure

Behavior:

- retry if allowed
- reassign if better agent exists
- escalate if retry count exceeded

### PM Failure

Behavior:

- stop autonomous loop
- preserve current state
- create Advanced diagnostic link
- ask human to resume or rollback plan

### Policy Failure

Behavior:

- fail closed
- do not execute action
- create policy error Decision if it blocks Goal

## Acceptance Criteria

- Components have clear ownership.
- PM loop can be triggered manually.
- Assignment dispatch is policy-gated.
- Human decisions are idempotent.
- Advanced layer remains available for evidence.
