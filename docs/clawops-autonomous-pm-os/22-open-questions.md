# 22 Open Questions

## Product Questions

1. Should `/home` remain the default for active users, or should `/goals/:active_goal_id` become the default?
2. Is ClawOps initially single-active-goal or multi-goal?
3. Should Goal plans require human approval before any AI work starts?
4. Should PM be allowed to create low-risk temporary agents automatically?
5. What is the minimum quality bar for "Goal completed" in the first public demo?
6. How much abstract vision should PM refine before asking the human to confirm direction?

## PM Behavior Questions

1. How many clarification questions can PM ask before creating a plan?
2. Should PM choose defaults when user does not answer within a deadline?
3. When PM confidence is low but action is low-risk, should it proceed or ask?
4. How aggressive should PM be about replanning?
5. Should PM batch FYI items into daily brief only?
6. Should PM create sub-requirements automatically for every abstract requirement, or only when planning is blocked?
7. What self-initiated PM behaviors should be enabled at autonomy Level 2.5?
8. Should PM be allowed to reassign low-risk work automatically after staleness thresholds?
9. When should PM switch into OM mode and propose organization changes?
10. Which promotion signals are reliable enough for Sub-PM proposals?

## Data Model Questions

1. Is `Task Contract` distinct from current `task`, or should current `task` become an execution instance under Task Contract?
2. Should `Mission` support nested Missions in MVP?
3. Should `Participant` be scoped per Goal, organization-wide, or both?
4. Should `Capability` be user-declared first, observed later, or both from day one?
5. Should `Decision` and `Approval` be one table with type, or separate tables?
6. Should `Requirement` be its own first-class table in MVP or embedded inside Goal plan JSON first?
7. Should `Review Contract` be required for every Task Contract from day one?

## UI Questions

1. How much of Goal Definition should be structured fields versus natural language?
2. Should AI delegation scope use presets?
3. Should `/agents` be visible in primary nav or only inside Goal setup?
4. Should mobile support Goal creation or only Inbox decisions?
5. Should Advanced mode be toggled globally or route-only?
6. Should Requirement Tree be visible by default or collapsed under Goal plan?
7. Should `/assignments` be a top-level route or a tab inside `/work`?
8. How much agent health should primary `/agents` show before pushing users to Advanced?
9. Should `/autonomy` be a top-level route or embedded inside each Goal command center?
10. How detailed should Autonomy Ledger be before it becomes noise?
11. Should `/org` be visible by default or only after multiple agents/Sub-PMs exist?

## Governance Questions

1. What exact actions are always human-only in MVP?
2. Is budget governance required in first implementation?
3. What risk tier names should ship: green/yellow/orange/red/black or low/medium/high/critical?
4. Can PM write files in workspace without approval?
5. What is the default for host shell execution?
6. What default autonomy level should a new Goal start with?
7. Which PM Initiatives are safe enough to allow by default?
8. Which Sub-PM authority expansions always require human approval?
9. Can PM/OM reduce an agent's authority without human approval?

## OpenClaw Integration Questions

1. Which Gateway endpoint should receive Task Contract dispatch?
2. How should run completion map back to Assignment submission?
3. Where should Goal state live in live mode: ClawOps backend, OpenGoat DB, or OpenClaw Gateway?
4. Can founder-pm run as a normal OpenClaw agent with tool gates?
5. What is the fallback when Gateway is down but human tasks continue?

## Recommended Defaults

For MVP:

- `/goals/new` is first screen when no active Goal.
- `/home` remains daily brief when active Goal exists.
- single-active-goal first, multiple Goals visible but only one focused.
- PM plan requires human approval before dispatching non-trivial AI work.
- PM can create low-risk Task Contracts automatically after plan approval.
- PM cannot create new AI agents without human approval in MVP.
- PM can generate Requirement hierarchy automatically, but high-impact inferred requirements require confirmation.
- Every submitted Assignment goes through review before done.
- `/assignments` is a primary operational view once multiple agents or humans are active.
- `/agents` shows operational status and capability roster; raw runtime details stay in Advanced.
- new Goals start at autonomy Level 1, with an easy upgrade to Level 2 after plan approval.
- Level 2.5 allows proactive low-risk initiatives, QA tasks, requirement refinement, and local replans.
- PM/OM may propose Sub-PMs automatically, but authority expansion is policy-gated.
- `/org` can remain hidden until there are multiple active participants, Sub-PM proposals, or org health warnings.
- `Decision` and `Approval` can share Inbox item model, but approval decisions need stricter policy records.
- Goal state lives in ClawOps backend/mock store first.
- Advanced mode remains route-based and hidden from primary nav unless enabled.
