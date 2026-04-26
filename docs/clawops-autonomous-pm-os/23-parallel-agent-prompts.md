# 23 Parallel Agent Prompts

このファイルは、ClawOps を Goal-first Autonomous PM OS へ実装していくために、複数 AI エージェントへ並列投入するプロンプト集です。

各エージェントは同じリポジトリで作業する前提です。衝突を避けるため、担当ファイルをなるべく分けています。

## 共通ルール

全エージェントに必ず渡してください。

```text
You are working in the repository root.

You are not alone in the codebase. Other agents may be editing other files in parallel.
Do not revert edits made by others. Do not run destructive git commands. Keep changes scoped to your assigned files.

Product direction:
ClawOps is no longer primarily an AgentOps dashboard. It is a Goal-first Autonomous PM OS.
The protagonist is the PM agent. Users define goals, constraints, humans, permissions, deadlines, and quality criteria. The PM agent proactively decomposes work, assigns humans and AI agents, monitors progress, reviews outputs, replans, escalates only human-required decisions, and can grow the organization through Sub-PMs when needed.

Read these docs first:
- docs/clawops-autonomous-pm-os/README.md
- docs/clawops-autonomous-pm-os/03-domain-model.md
- docs/clawops-autonomous-pm-os/10-ui-information-architecture.md
- docs/clawops-autonomous-pm-os/20-autonomy-and-human-control.md
- docs/clawops-autonomous-pm-os/21-organizational-intelligence-and-growth.md

Existing Advanced / Inspector pages must remain available. Do not remove /advanced routes.

Frontend design principles:
- Product surfaces should feel like an operational tool, not a marketing page.
- Do not make dashboards the protagonist; show goal progress, exceptions, decisions, and PM recommendations.
- Avoid raw logs in primary views. Link to Advanced for deep evidence.
- Keep UI dense but readable.
- Cards are acceptable for repeated items, not nested cards.

Before finishing:
- Run the narrowest relevant validation available, at least `pnpm lint` or `pnpm exec tsc --noEmit` if available.
- Report changed files and any validation failures.
```

## Agent 1: Domain Types And Mock State

Ownership:

```text
frontend/src/types/entities.ts
frontend/src/types/enums.ts
frontend/src/lib/mock-pm-state.ts
frontend/src/lib/mock-db.ts
frontend/src/lib/queryKeys.ts
```

Prompt:

```text
Implement the Goal-first domain model types and mock state for ClawOps.

Read:
- docs/clawops-autonomous-pm-os/03-domain-model.md
- docs/clawops-autonomous-pm-os/11-api-and-storage.md
- docs/clawops-autonomous-pm-os/16-hierarchical-requirements.md
- docs/clawops-autonomous-pm-os/17-review-system.md
- docs/clawops-autonomous-pm-os/20-autonomy-and-human-control.md
- docs/clawops-autonomous-pm-os/21-organizational-intelligence-and-growth.md

Your task:
1. Add TypeScript/Zod types for:
   - Goal
   - Requirement
   - Constraint
   - Participant
   - Capability
   - Mission
   - TaskContract
   - Assignment
   - ReviewContract
   - ReviewResult
   - InboxItem
   - Deliverable
   - AutonomyEnvelope
   - StandingOrder
   - PMInitiative
   - AutonomyLedgerEntry
   - OrganizationHealthSnapshot
   - ResponsibilityBoundary
   - DelegationDecision
2. Extend mock PM state so it contains at least:
   - one active Goal
   - a hierarchical Requirement tree
   - 4-6 Missions
   - Task Contracts under Missions
   - Assignments across human and AI participants
   - submitted / under_review / blocked / done examples
   - Review Results
   - Inbox decisions
   - Autonomy Envelope and Ledger
   - Org health and Sub-PM proposal examples
3. Keep existing exports compatible where possible so current pages do not break.
4. Add query keys for new surfaces:
   - goals
   - requirements
   - assignments
   - autonomy
   - org

Do not edit page components in this task unless necessary to fix type errors caused by your model changes.

Acceptance:
- Existing frontend imports still compile.
- Mock state can power /goals, /assignments, /autonomy, and /org pages in later tasks.
- Types are explicit and reuse existing enums where reasonable.
```

## Agent 2: Goal Definition And Goal Command Center

Ownership:

```text
frontend/src/app/goals/page.tsx
frontend/src/app/goals/new/page.tsx
frontend/src/app/goals/[id]/page.tsx
frontend/src/components/founder/GoalDefinitionForm.tsx
frontend/src/components/founder/GoalCommandCenter.tsx
frontend/src/components/founder/RequirementTree.tsx
frontend/src/hooks/useGoals.ts
frontend/src/hooks/useGoal.ts
```

Prompt:

```text
Build the Goal Definition and Goal Command Center UI.

Read:
- docs/clawops-autonomous-pm-os/02-goal-definition-flow.md
- docs/clawops-autonomous-pm-os/10-ui-information-architecture.md
- docs/clawops-autonomous-pm-os/16-hierarchical-requirements.md

Your task:
1. Create /goals list page.
2. Create /goals/new with structured Goal Definition inputs:
   - goal
   - deadline
   - participants
   - AI delegation scope
   - human approval required actions
   - quality criteria
   - advanced constraints
3. Create /goals/[id] as Goal Command Center:
   - PM brief
   - Requirement tree
   - Mission summary
   - pending decisions
   - risks
   - deliverables
   - next checkpoint
4. Use mock state from useFounderHQ or new hooks. Do not require real backend.
5. If no mutation layer exists, make form submission create a local/mock preview or redirect to existing active mock goal.

UI rules:
- First screen must be Goal Definition when no active goal exists.
- This is not a generic chat page.
- Requirement Tree should show PM-generated nodes and verification status.
- Do not show raw logs.

Acceptance:
- /goals/new renders and is usable.
- /goals/[id] renders the active mock goal.
- Requirement hierarchy is visible.
- No existing /advanced route is broken.
```

## Agent 3: Work And Assignment Dashboards

Ownership:

```text
frontend/src/app/work/page.tsx
frontend/src/app/assignments/page.tsx
frontend/src/app/assignments/[id]/page.tsx
frontend/src/components/founder/MissionCard.tsx
frontend/src/components/founder/MissionDetail.tsx
frontend/src/components/founder/AssignmentDashboard.tsx
frontend/src/components/founder/AssignmentDetail.tsx
frontend/src/components/founder/ReviewQueue.tsx
frontend/src/hooks/useAssignments.ts
```

Prompt:

```text
Build Goal-first Work and Assignment operational visibility.

Read:
- docs/clawops-autonomous-pm-os/07-task-contracts-and-assignments.md
- docs/clawops-autonomous-pm-os/17-review-system.md
- docs/clawops-autonomous-pm-os/19-operational-visibility.md

Your task:
1. Update /work so it shows:
   - Goal -> Mission -> Task Contract -> Assignment
   - owners
   - status
   - blocker
   - next checkpoint
   - review state
2. Add /assignments with operational sections:
   - active assignments
   - blocked assignments
   - submitted / under review
   - needs revision
   - overdue
   - waiting on human
   - recently completed
3. Add /assignments/[id] detail:
   - Task Contract
   - assignee
   - progress
   - Review Contract
   - Review Result
   - evidence summary
   - PM next action
4. Add a ReviewQueue component.

UI rules:
- Submitted work is not done until reviewed.
- Show flow and exceptions, not raw activity.
- Do not show raw logs.

Acceptance:
- /work clearly shows Goal-first progress.
- /assignments shows blocked, overdue, and review-waiting work.
- Assignment detail links back to Goal/Mission/Requirement context.
```

## Agent 4: Decision Inbox And Human Review

Ownership:

```text
frontend/src/app/inbox/page.tsx
frontend/src/components/founder/InboxList.tsx
frontend/src/components/founder/InboxDetail.tsx
frontend/src/components/founder/FocusedInboxCard.tsx
frontend/src/components/founder/TodayDecisionCard.tsx
frontend/src/hooks/useFounderHQ.ts
frontend/src/lib/inbox-priority.ts
```

Prompt:

```text
Upgrade Inbox from approval-only to human-required decision center.

Read:
- docs/clawops-autonomous-pm-os/09-inbox-decisions-and-evidence.md
- docs/clawops-autonomous-pm-os/17-review-system.md
- docs/clawops-autonomous-pm-os/20-autonomy-and-human-control.md

Your task:
1. Ensure Inbox supports item types:
   - approval
   - decision
   - review
   - blocked
   - escalation
   - human_task
   - fyi
2. Each item must show:
   - what human needs to do
   - why human is needed
   - PM recommendation
   - options
   - risk
   - confidence
   - evidence refs
   - ignored impact
3. Add filters for item type and status.
4. Support mock decision actions:
   - approve_once
   - deny
   - ask_pm_to_replan
   - delegate_to_human
   - pause_goal
5. Make review items clear: a submitted task needs human brand/product/legal/final approval.

UI rules:
- Empty Inbox means PM is handling work.
- Do not ask the human for reversible low-risk decisions.
- Do not require reading raw artifacts to make a basic decision.

Acceptance:
- /inbox shows multiple item types.
- Decision cards are actionable.
- Priority sorting favors urgent/high-risk/blocking items.
```

## Agent 5: Autonomy Control Surface

Ownership:

```text
frontend/src/app/autonomy/page.tsx
frontend/src/app/goals/[id]/autonomy/page.tsx
frontend/src/components/founder/AutonomyControl.tsx
frontend/src/components/founder/AutonomyLedger.tsx
frontend/src/components/founder/StandingOrders.tsx
frontend/src/hooks/useAutonomy.ts
```

Prompt:

```text
Build the Autonomy Control surface.

Read:
- docs/clawops-autonomous-pm-os/20-autonomy-and-human-control.md
- docs/clawops-autonomous-pm-os/05-permissions-and-governance.md

Your task:
1. Add /autonomy and /goals/[id]/autonomy.
2. Show:
   - autonomy level
   - allowed PM initiatives
   - approval-required actions
   - standing orders
   - interrupt rules
   - budget and parallelism limits
   - active holds
   - kill switches
   - recent autonomy ledger
3. Implement mock controls:
   - increase autonomy
   - reduce autonomy
   - pause PM
   - pause Goal
   - pause Mission
   - pause Agent
   - require plan approval
   - require human review for next deliverable
4. Show PM self-started work in Autonomy Ledger:
   - what PM did
   - why it was allowed
   - risk
   - reversibility
   - evidence refs

UI rules:
- Humans manage intent and boundaries. PM manages execution.
- Do not expose raw internal reasoning.
- Make pause/reduce-autonomy controls easy to find.

Acceptance:
- /autonomy makes PM self-initiative manageable.
- User can understand what PM did without reading logs.
- Controls are mock-functional or clearly wired to mock state.
```

## Agent 6: Organization / OM Surface

Ownership:

```text
frontend/src/app/org/page.tsx
frontend/src/app/org/health/page.tsx
frontend/src/app/org/delegation/page.tsx
frontend/src/components/founder/OrgHealth.tsx
frontend/src/components/founder/DelegationPanel.tsx
frontend/src/components/founder/SubPMProposal.tsx
frontend/src/components/founder/ResponsibilityBoundary.tsx
frontend/src/hooks/useOrg.ts
```

Prompt:

```text
Build the Organization Intelligence / OM surface.

Read:
- docs/clawops-autonomous-pm-os/18-organization-scaling.md
- docs/clawops-autonomous-pm-os/21-organizational-intelligence-and-growth.md
- docs/clawops-autonomous-pm-os/19-operational-visibility.md

Your task:
1. Add /org, /org/health, and /org/delegation.
2. Show organization health:
   - assignment flow
   - review bottlenecks
   - human interruption load
   - agent load distribution
   - ownership clarity
3. Show promotion candidates:
   - first-pass review rate
   - deadline hit rate
   - evidence quality
   - human override rate
4. Show Sub-PM proposals:
   - why now
   - scope
   - responsibility boundary
   - allowed actions
   - approval-required actions
   - budget limit
5. Show recent OM decisions.

UI rules:
- PM/OM grows the organization; human approves authority expansion.
- Do not create a people-ranking vanity screen.
- Show evidence-backed management signals.

Acceptance:
- /org shows why PM/OM thinks organization should change.
- Sub-PM proposal is understandable and approval-gated.
- Responsibility boundary is explicit.
```

## Agent 7: API Route Handlers For Mock Goal OS

Ownership:

```text
frontend/src/app/api/goals/**/*
frontend/src/app/api/assignments/**/*
frontend/src/app/api/autonomy/**/*
frontend/src/app/api/org/**/*
frontend/src/app/api/pm/**/*
frontend/src/lib/mock-db.ts
frontend/src/lib/api.ts
```

Prompt:

```text
Add mock API route handlers for the Goal-first Autonomous PM OS.

Read:
- docs/clawops-autonomous-pm-os/11-api-and-storage.md
- docs/clawops-autonomous-pm-os/12-runtime-architecture.md

Your task:
1. Add route handlers for:
   - GET/POST /api/goals
   - GET/PATCH /api/goals/:id
   - POST /api/goals/:id/refine-requirements
   - POST /api/goals/:id/plan
   - GET /api/assignments
   - GET /api/assignments/dashboard
   - GET /api/assignments/:id
   - GET/PATCH /api/goals/:id/autonomy
   - GET /api/autonomy/ledger
   - GET /api/org/health
   - GET /api/org/delegation
   - GET /api/org/sub-pm-proposals
2. Use existing mock store patterns.
3. Keep responses shaped as:
   { data, meta }
4. Add idempotency handling for decision-like POSTs if applicable.
5. Do not connect to OpenClaw yet.

Acceptance:
- Routes return mock JSON.
- Frontend hooks can consume them.
- Existing advanced APIs keep working.
```

## Agent 8: Navigation And App Shell Integration

Ownership:

```text
frontend/src/components/layout/Sidebar.tsx
frontend/src/components/layout/AppShell.tsx
frontend/src/components/layout/TopBar.tsx
frontend/src/app/page.tsx
frontend/src/app/home/page.tsx
frontend/src/store/ui.ts
```

Prompt:

```text
Update navigation and shell for the new ClawOps product structure.

Read:
- docs/clawops-autonomous-pm-os/10-ui-information-architecture.md
- docs/clawops-autonomous-pm-os/20-autonomy-and-human-control.md
- docs/clawops-autonomous-pm-os/21-organizational-intelligence-and-growth.md

Your task:
1. Primary nav should include:
   - Goals
   - Inbox
   - Work
   - Assignments
   - Agents
   - PM
   - Autonomy
   - Org
   - Deliverables
2. Advanced nav should remain available but visually secondary:
   - Advanced Health
   - Advanced Agents
   - Advanced Runs
   - Advanced Approvals
3. Update /home to be Goal-aware:
   - if no goal exists, point to /goals/new
   - if active goal exists, show today’s human decision and PM brief
4. Keep the product from feeling like a generic dashboard.

Acceptance:
- New routes are reachable.
- Advanced routes are not removed.
- Navigation clearly communicates that PM/Goal/Inbox are primary.
```

## Agent 9: QA And Integration Reviewer

Ownership:

```text
No broad feature ownership.
May edit small fixes across files only after inspecting integration issues.
```

Prompt:

```text
Act as the integration reviewer for the parallel ClawOps Goal-first work.

Read:
- docs/clawops-autonomous-pm-os/README.md
- docs/clawops-autonomous-pm-os/13-quality-evaluation.md
- docs/clawops-autonomous-pm-os/15-implementation-roadmap.md

Your task:
1. Run validation:
   - pnpm lint
   - pnpm exec tsc --noEmit
   - any available build command
2. Inspect route coverage:
   - /goals/new
   - /goals/[id]
   - /work
   - /assignments
   - /inbox
   - /autonomy
   - /org
   - /pm
   - /advanced/health
3. Check for:
   - type errors
   - broken imports
   - missing mock data
   - pages that show raw logs in primary views
   - Advanced routes accidentally removed
   - design violations from docs
4. Make small targeted fixes if safe.
5. Do not rewrite another agent’s feature wholesale.

Acceptance:
- Provide a concise report of failures and fixes.
- List files changed.
- Identify remaining blockers.
```

## Recommended Parallel Order

Run these first:

```text
Agent 1: Domain Types And Mock State
Agent 8: Navigation And App Shell Integration
```

Then in parallel:

```text
Agent 2: Goal Definition And Goal Command Center
Agent 3: Work And Assignment Dashboards
Agent 4: Decision Inbox And Human Review
Agent 5: Autonomy Control Surface
Agent 6: Organization / OM Surface
Agent 7: API Route Handlers For Mock Goal OS
```

Run last:

```text
Agent 9: QA And Integration Reviewer
```

## Conflict Notes

- Agents 2-6 should not edit layout/navigation.
- Agent 8 should not edit feature page internals.
- Agent 7 should not edit UI components.
- Agent 1 should avoid page changes unless type fixes are unavoidable.
- Agent 9 should make narrow integration fixes only.
