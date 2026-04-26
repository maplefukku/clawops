# 14 Migration Plan

## Goal

現行の ClawOps / Control Tower を、Run / Agent 中心から Goal / Autonomous PM 中心へ移行します。

既存の Inspector 資産は捨てません。Advanced / audit layer として残します。

## Current Assets

Docs:

- `docs/oc-control-tower/*`
- PM Orchestrator draft
- Founder HQ thesis
- Evidence / governance / confidence rules

Frontend:

- `/home`
- `/inbox`
- `/work`
- `/pm`
- `/advanced/health`
- `/advanced/agents`
- `/advanced/runs`
- `/advanced/approvals`
- mock PM state
- founder components
- advanced components

## Migration Strategy

```text
Do not rewrite everything.
Add Goal-first layer above existing advanced substrate.
```

## Phase 0: Design Alignment

Deliverables:

- Goal-first design docs
- object model
- PM loop
- UI route map
- API contract
- migration plan

Status:

```text
this directory
```

## Phase 1: Mock Goal OS

Use current Next.js app and mock data.

Tasks:

- add Goal / Constraint / Participant / Mission / TaskContract / Assignment types
- replace or extend mock PM state with Goal-first graph
- add `/goals/new`
- add `/goals/:goal_id`
- update `/home` to redirect to Goal Definition when no active Goal
- update `/work` to show Goal -> Mission -> Task Contract -> Assignment
- update `/inbox` to support Decision / Review / Blocked / Human Task, not only Approval
- keep `/advanced/*` unchanged

Acceptance:

- create mock Goal
- PM generates mock plan
- user approves plan
- work view updates
- inbox decision unblocks mission

## Phase 2: PM Planner Service

Still mock execution, but PM planning becomes structured.

Tasks:

- implement `POST /api/goals/:goal_id/clarify`
- implement `POST /api/goals/:goal_id/plan`
- produce structured Mission plan
- produce Task Contract drafts
- store plan versions
- support replan proposal

Acceptance:

- PM asks only necessary clarification questions
- plan version is persisted
- plan approval creates Missions and Task Contracts

## Phase 3: Assignment Lifecycle

Tasks:

- implement Assignment state transitions
- implement progress updates
- implement submission and PM review mocks
- create Deliverables
- create Checkpoints
- add quality gate stubs

Acceptance:

- assignment can move assigned -> in_progress -> submitted -> under_review -> done
- PM can request revision
- blocked assignment creates Inbox item

## Phase 4: Governance Integration

Tasks:

- map Goal constraints to policy gates
- enforce approval_required actions
- add idempotent Inbox decisions
- connect risk/confidence labels
- write audit records for decisions

Acceptance:

- production deploy creates approval item
- approving once unblocks deploy task
- duplicate approval does not duplicate action
- PM cannot self-approve

## Phase 5: OpenClaw Dispatch

Tasks:

- connect Assignment Dispatcher to OpenClaw Gateway
- dispatch Task Contract to selected agent
- map run completion to assignment submission
- link run evidence to assignment evidence
- handle gateway down

Acceptance:

- AI assignment creates real OpenClaw task/run
- run result updates assignment
- evidence link opens Advanced run/evidence

## Phase 6: PM Agent Runtime

Tasks:

- create `founder-pm` agent configuration
- implement PM observe/plan/assign/review/replan tools
- persist PM actions
- support manual PM loop trigger
- later add scheduled checkpoint triggers

Acceptance:

- `/pm` can steer active Goal
- PM can create Task Contracts and Inbox items through tools
- PM respects policy gates

## Phase 7: Team Mode

Tasks:

- multi-human participants
- RBAC
- shared storage
- notifications
- calendar availability
- external integrations

This is not required for initial product validation.

## Files Likely To Change First

Frontend:

```text
frontend/src/types/entities.ts
frontend/src/lib/mock-pm-state.ts
frontend/src/hooks/useFounderHQ.ts
frontend/src/app/home/page.tsx
frontend/src/app/inbox/page.tsx
frontend/src/app/work/page.tsx
frontend/src/app/pm/page.tsx
frontend/src/components/founder/*
```

New frontend routes:

```text
frontend/src/app/goals/new/page.tsx
frontend/src/app/goals/[id]/page.tsx
frontend/src/app/goals/[id]/plan/page.tsx
frontend/src/app/goals/[id]/deliverables/page.tsx
```

New API routes:

```text
frontend/src/app/api/goals/route.ts
frontend/src/app/api/goals/[id]/route.ts
frontend/src/app/api/goals/[id]/plan/route.ts
frontend/src/app/api/inbox/[id]/decide/route.ts
frontend/src/app/api/assignments/[id]/route.ts
```

## Migration Risks

### Risk: Goal model becomes fake wrapper

Mitigation:

- require every Mission, Task Contract, Assignment, Inbox item to have `goal_id`
- route primary UI around Goal

### Risk: PM chat becomes product center again

Mitigation:

- keep `/goals/new` as first screen
- PM chat only steers active work

### Risk: Too many Inbox items

Mitigation:

- PM asks only when human-only condition matches
- batch low-priority FYI

### Risk: Existing advanced pages break

Mitigation:

- keep existing advanced routes untouched until Goal layer is stable

### Risk: PM oversteps authority

Mitigation:

- enforce policy at API boundary
- never trust PM prompt alone
- write audit

## Cutover Definition

The product is considered migrated when:

- new users start from Goal Definition
- Goal is the root object for primary UI
- PM can create Mission plan and Task Contracts
- Inbox is human decision center
- Work view is Goal-first
- Advanced pages are secondary
