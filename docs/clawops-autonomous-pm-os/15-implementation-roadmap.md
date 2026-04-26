# 15 Implementation Roadmap

## Milestone 1: Goal Definition MVP

Scope:

- Goal Definition form
- participants input
- AI delegation scope
- approval gates
- quality criteria
- mock save

Routes:

```text
/goals/new
/goals/:goal_id
```

Acceptance:

- user can create a Goal
- Goal is visible in command center
- no chat required for first input

## Milestone 2: Structured PM Plan

Scope:

- mock PM plan generation
- clarification questions
- hierarchical Requirement generation
- Mission plan preview
- plan approval
- plan version record

Acceptance:

- PM can refine abstract goals into Requirement tree
- PM creates Mission tree
- user can approve or request changes
- approved plan populates `/work`

## Milestone 3: Goal-First Work View

Scope:

- Mission tree
- Task Contract rows
- Assignment owners
- checkpoint display
- blocker display

Acceptance:

- `/work` shows progress by Goal
- no raw run feed in primary view
- task detail has evidence summary

## Milestone 4: Decision Inbox

Scope:

- broaden Inbox item types
- decision actions
- idempotent decision handler
- PM recommendation
- evidence summary panel

Acceptance:

- approval item can be approved/denied
- product decision can be resolved
- blocked item can ask PM to replan

## Milestone 5: Assignment Lifecycle

Scope:

- task contract creation
- assignment transitions
- progress update
- submission
- Review Contract
- PM review result
- revision request
- deliverable record

Acceptance:

- assignment can complete through full lifecycle
- PM can request revision
- submitted assignment enters review before done
- deliverable appears under Goal

## Milestone 6: Governance Gates

Scope:

- policy classification for key actions
- approval_required enforcement
- audit log
- confidence gates

Acceptance:

- production deploy is blocked until human approval
- external send is blocked until human approval
- conflict/unknown confidence blocks high-risk approval

## Milestone 6.5: Operational Visibility

Scope:

- Assignment dashboard
- review queue
- blocked / overdue filters
- agent status view
- agent load and availability
- agent permission boundary summary

Acceptance:

- user can see all active assignments by Goal, Mission, and assignee
- user can see blocked and review-waiting work
- user can see agent availability, load, and health
- PM can use the view to suggest reassignment or rebalancing

## Milestone 6.75: Autonomy Control

Scope:

- Autonomy Envelope
- Standing Orders
- allowed PM Initiatives
- interrupt rules
- kill switches
- Autonomy Ledger

Acceptance:

- human can set autonomy level per Goal
- PM can start allowed low-risk initiatives without asking
- PM records self-started work in Autonomy Ledger
- human can pause PM, Goal, Mission, Assignment, or Agent
- privileged actions still require approval

## Milestone 6.9: Organizational Intelligence

Scope:

- organization health snapshot
- human interruption load
- review bottleneck detection
- promotion candidates
- Sub-PM proposals
- responsibility boundaries
- OM ledger

Acceptance:

- PM/OM can detect overload and coordination bottlenecks
- PM/OM can propose Sub-PM creation for a Mission group
- human can approve or reject authority expansion
- responsibility boundary is explicit and policy-gated
- org view shows health without raw logs

## Milestone 7: OpenClaw Execution

Scope:

- dispatch AI Assignment to OpenClaw Gateway
- read run result
- link evidence
- handle gateway down

Acceptance:

- real AI agent can complete a Task Contract
- Assignment status updates from run result
- Advanced run link works

## Milestone 8: PM Runtime

Scope:

- founder-pm agent
- PM tools
- observe loop
- manual trigger
- checkpoint trigger

Acceptance:

- PM can operate an active Goal with structured tools
- PM creates Inbox items when needed
- PM obeys policy gates

## Milestone 9: Completion Reports

Scope:

- quality gate results
- deliverable acceptance
- decision log summary
- completion report

Acceptance:

- completed Goal has final report
- report links deliverables and evidence

## Suggested Build Order In Code

1. Add Goal-first TypeScript types.
2. Create mock Goal graph.
3. Build `/goals/new`.
4. Build `/goals/:id`.
5. Convert `/work` to Goal graph.
6. Convert `/inbox` to Decision Inbox.
7. Add API route handlers for mock state.
8. Add policy/idempotency checks.
9. Connect OpenClaw dispatch.

## First Pull Request Scope

Smallest meaningful PR:

- add Goal types
- add mock data
- add `/goals/new`
- add `/goals/:id`
- update sidebar navigation
- keep existing `/home`, `/work`, `/inbox`, `/pm`

Do not connect OpenClaw in first PR.

## Second Pull Request Scope

- convert `/work` to Goal-first Mission tree
- convert `/inbox` to multi-type Decision Inbox
- add mock decision mutation

## Third Pull Request Scope

- add Task Contract lifecycle
- add Assignment lifecycle
- add PM review mocks
- add Deliverables panel

## Fourth Pull Request Scope

- policy gates
- idempotency
- audit
- approval-required actions

## Definition Of Done For MVP

- User can define Goal.
- PM can generate and approve plan.
- Work view shows active Missions and Assignments.
- Inbox contains human-required decisions.
- PM chat can steer active Goal.
- Advanced views still work.
- No privileged action bypasses human approval.
