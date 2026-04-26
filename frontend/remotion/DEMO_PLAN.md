# ClawOps Demo Video Plan

## Storyboard

Theme: `From agent chaos to operational clarity.`

Target impression: ClawOps is not an AgentOps dashboard. It is the PM intelligence layer that turns OpenClaw agents into an accountable operating team.

| Scene | Time | Story | Primary copy | Intelligence layer |
| --- | ---: | --- | --- | --- |
| Opening | 0:00-0:12 | Product window appears with restraint and polish. | `ClawOps` / `Autonomous PM OS for OpenClaw agents` | Product category |
| Agent Chaos | 0:12-0:30 | Logs, tasks, blockers, approvals, and agent output fragment across the surface. | `Agents can move fast.` / `Teams need coordination.` | Problem framing |
| Product Reveal | 0:30-0:42 | Fragmented activity is absorbed into Founder HQ. | `From activity to execution.` | PM operating layer |
| Goal Input | 0:42-1:05 | Founder enters intent. Raw inputs become a Context Pack. | `Start with intent, not tickets.` / `Only the context that matters.` | Context engineering |
| PM Decomposition | 1:05-1:32 | Goal becomes Requirement, Mission, Task Contract, Assignment, Review Contract. | `Goals become executable work.` / `A PM loop, not a chat loop.` | PM Agent Runtime |
| Agent Delegation | 1:32-1:58 | Work flows to Research, Writer, Dev, QA, and Ops through a tool boundary. | `OpenClaw agents become a team.` / `Autonomy with boundaries.` | Tool boundary / approval gates |
| Work in Motion | 1:58-2:18 | Work board shows running, waiting, review, blocked, and accepted states. | `Progress is visible before it becomes a crisis.` | Monitoring loop |
| Human Approval | 2:18-2:38 | Inbox shows the one human decision blocking downstream work. | `Only the decisions that need a human.` | Guardrail trace |
| Evidence + PM Brief | 2:38-2:55 | Evidence rail and Memory Graph connect decision, proof, and downstream work. PM Brief summarizes next steps. | `Every decision keeps its evidence.` / `Every project improves the PM.` | Memory Graph + evaluation |
| Closing | 2:55-3:00 | Clean logo lockup and operating-team statement. | `ClawOps turns agents into an accountable operating team.` | Final thesis |

## Timing Table

| Scene | Start | End | Frames |
| --- | ---: | ---: | ---: |
| Opening | 0 | 360 | 360 |
| Agent Chaos | 360 | 900 | 540 |
| Product Reveal | 900 | 1260 | 360 |
| Goal Input | 1260 | 1950 | 690 |
| PM Decomposition | 1950 | 2760 | 810 |
| Agent Delegation | 2760 | 3540 | 780 |
| Work in Motion | 3540 | 4140 | 600 |
| Human Approval | 4140 | 4740 | 600 |
| Evidence + PM Brief | 4740 | 5250 | 510 |
| Closing | 5250 | 5400 | 150 |

Total: 5400 frames, 180 seconds, 30fps, 1920x1080.

## Motion Plan

- Opening: slow product-window scale from 0.965 to 1.0, opacity from 0 to 1, no bounce.
- Chaos: controlled card scatter with 8-24px travel, staggered opacity, subtle camera drift.
- Reveal: fragmented activity translates into window regions; masks reveal Founder HQ.
- Goal Input: frame-driven typewriter for `Launch paid beta in 7 days`; Context Pack slides in after typing.
- PM Decomposition: cards appear in hierarchy; connector lines draw with stroke dash offset; PM Runtime steps light one by one.
- Delegation: task cards flow horizontally through Tool Boundary Gate; allowed tasks pass, risky task routes to Inbox.
- Work Motion: status pills crossfade labels and colors; dependency lines highlight at low opacity.
- Human Approval: cursor path is deterministic; click ring is frame-driven; blocked tasks morph to running.
- Evidence + PM Brief: Evidence Rail slides from the right; Memory Graph draws multi-hop reasoning; PM Quality metrics appear for 2 seconds.
- Closing: camera returns to centered product window, then logo lockup holds.

All motion must use Remotion frame state (`useCurrentFrame`, `interpolate`, `Easing`, `spring` only where calm). Do not use CSS transitions, CSS animations, or Tailwind `animate-*`.

## File Ownership Map

| Owner | Files |
| --- | --- |
| Lead integration | `package.json`, `remotion.config.ts`, `remotion/index.ts`, `remotion/Root.tsx`, `remotion/ClawOpsDemoVideo.tsx`, `remotion/data/demoState.ts`, `remotion/styles.css`, `remotion/lib/*`, shared components, `remotion/scenes/ProductRevealScene.tsx` |
| Worker A | `remotion/scenes/OpeningScene.tsx`, `remotion/scenes/AgentChaosScene.tsx` |
| Worker B | `remotion/scenes/GoalInputScene.tsx`, `remotion/scenes/PlanningScene.tsx` |
| Worker C | `remotion/scenes/DelegationScene.tsx`, `remotion/scenes/WorkMotionScene.tsx` |
| Worker D | `remotion/scenes/InboxApprovalScene.tsx`, `remotion/scenes/EvidenceBriefScene.tsx` |
| Worker E | `remotion/scenes/ClosingScene.tsx` |
| Integration reviewer | All Remotion files after scene work completes, for timing, polish, text fit, and render verification |

Workers must not edit shared components or another worker's scene files.

## Design Tokens

| Token | Value | Use |
| --- | --- | --- |
| `bg` | `#fbfbfa` | Video background |
| `surface` | `#ffffff` | Product panels |
| `surface2` | `#f7f7f5` | Secondary bands |
| `border` | `#e5e5e5` | Hairlines |
| `borderStrong` | `#d4d4d4` | Active separators |
| `fg` | `#242424` | Primary text |
| `muted` | `#666666` | Secondary text |
| `subtle` | `#9a9a9a` | Metadata |
| `brand` | `#1f1f1f` | Logo / primary action |
| `success` | `#2f9e68` | Accepted / approved |
| `running` | `#4f46e5` | Running autonomous work |
| `warn` | `#b7791f` | Waiting / review |
| `danger` | `#c53030` | Blocked / approval required |
| `info` | `#2563eb` | Context / system |
| `radius` | `8px` | Cards and windows |
| `windowShadow` | `0 22px 60px rgba(0, 0, 0, 0.10)` | Main product window |

Typography: system sans with Geist-like metrics. Titles 20-42px, UI text 11-15px, mono labels 10-12px. Letter spacing stays `0`.

## PM Agent Intelligence Layer

The video must show five intelligence elements as UI state, not as a technical lecture:

- PM Agent Runtime: `understand goal`, `build context`, `plan work`, `delegate`, `monitor`, `review`, `escalate`, `replan`.
- Context Pack: `Goal brief`, `Current mission`, `Constraints`, `Approval gates`, `Recent decisions`, `Relevant evidence`, `Agent capability`.
- Memory Graph: relationships between Goal, Requirement, Mission, Assignment, Agent, Decision, Evidence, Blocker, and Human Approval.
- Tool Boundary: low-risk work passes; external send, production deploy, and credentials route to approval or blocked states.
- Evaluation Loop: `Escalation coverage`, `Task contract completeness`, `Human attention saved`, `Review gate coverage`, `Missed approval`.

Preferred short labels: `Build context`, `Select specialist`, `Check policy`, `Route to Inbox`, `Remember decision`, `Measure PM quality`.
