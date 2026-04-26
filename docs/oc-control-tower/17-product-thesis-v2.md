# ClawOps Control Tower v2: Founder HQ for a Human × AI Organization

## §1. Product Thesis

ClawOps Control Tower v2 is not an inspector dashboard. It is the operating headquarters
for a solo founder whose organization is already half human, half AI. The old Control Tower
answered: "Are my agents healthy?" The new Control Tower answers: "Do I need to act, decide,
review, or intervene right now?" That is the only question a founder should face at 8:30 in
the morning. Everything else is vanity telemetry wearing enterprise cosplay.

The PM agent becomes the founder's chief of staff: it sees the agent fleet, project state,
evidence, calendar, git activity, approvals, failures, and human constraints; then it converts
that mess into a small number of founder-facing moves. The founder does not manage sub-agents,
read logs, compare confidence artifacts, or debug runtimes unless the PM layer fails. The
founder talks to the PM agent, and the PM agent routes work to dev, QA, research, writer, or
the human.

Existing Inspector and Operator views remain, but they move behind Advanced mode as a
recovery layer, not the product's face. The core product promise is: the founder can run a
mixed organization through one PM interface, while ClawOps preserves evidence, confidence
layering, and fail-closed behavior underneath. The new interface must feel less like Datadog
and more like Things 3 crossed with a Stripe dashboard: calm, sparse, decisive, and quietly
terrifying in how much it knows.

**Why:** The buyer is not paying for visibility; they are paying for compressed executive
attention.

---

## §2. The Four Founder Screens

```text
/home     — Morning brief. What changed. What needs me today.
/inbox    — Human-required items. Approve, decide, unblock, or escalate.
/work     — Live project state. Missions, tasks, who owns what, confidence.
/pm       — Chat surface. Talk to the PM agent. Redirect, reprioritize, ask.
```

These four screens are the entire product surface for a founder. No logs. No diffs.
No confidence artifacts unless the PM escalates them into `/inbox`.

The v1 Inspector/Operator screens (`/health`, `/agents`, `/runs`, `/approvals`) migrate to
`/advanced/*` and remain fully functional as a recovery and audit layer.

---

## §3. Screen Designs

### `/home` — Morning Brief

```text
┌─────────────────────────────────────────────┐
│  Good morning. Here is what needs you today.│
│                                             │
│  ● 2 approvals blocking dev work            │
│  ● 1 mission stalled >24h, PM wants input   │
│  ● 3 tasks completed since yesterday        │
│  ● 0 agent failures                         │
│                                             │
│  [Go to Inbox]   [View Work]   [Ask PM]     │
└─────────────────────────────────────────────┘
```

Data sources: OpenGoat task DB, OpenClaw session logs, approval queue.
Refresh: on load + 5 min polling.
No infinite scroll. No raw metrics. Compress to 5–7 lines max.

### `/inbox` — Human-Required Items

```text
┌───────────────────────────────────────────────────────┐
│ INBOX  (3 items)                                      │
│                                                       │
│ [!] APPROVAL   Deploy v0.4 to production              │
│     Risk: high · Evidence: 4 artifacts · 2h pending   │
│     [Approve]  [Reject]  [Ask PM]                     │
│                                                       │
│ [?] DECISION   Which DB migration path?               │
│     PM blocked. Needs founder call before proceeding. │
│     [Decide]   [Delegate back to PM]                  │
│                                                       │
│ [i] REVIEW     QA report: landing page A/B test       │
│     No action required. FYI only. [Dismiss]           │
└───────────────────────────────────────────────────────┘
```

Item types: `APPROVAL`, `DECISION`, `REVIEW`, `BLOCKED`, `ESCALATION`.
Sorted by urgency. Collapsible context panel per item.
Empty state: "Nothing needs you right now. The PM is handling it."

### `/work` — Live Project State

```text
┌──────────────────────────────────────────────────────────────┐
│ WORK                                          [+ New Mission]│
│                                                              │
│ ▼ Mission: Launch v1 landing page   [active]                 │
│   Owner: PM → dev agent                                      │
│   Progress: 6/9 tasks done  · Confidence: derived           │
│   ├─ ✓ Copywriting                                           │
│   ├─ ✓ Design mockup                                         │
│   ├─ ● Dev: in progress (dev agent)                          │
│   ├─ ○ QA                                                    │
│   └─ ○ Deploy                                                │
│                                                              │
│ ▼ Mission: Research competitor pricing   [stalled 18h]       │
│   Owner: PM → research agent                                 │
│   ⚠ Blocked: waiting on founder decision (see Inbox)        │
└──────────────────────────────────────────────────────────────┘
```

Tree structure: Missions → Tasks → Sub-tasks. Depth ≤ 3.
Click a task → side panel with evidence + agent log summary.
No raw event streams. PM-curated summaries only.

### `/pm` — PM Chat Surface

```text
┌──────────────────────────────────────────────────────────┐
│ PM                                                       │
│                                                          │
│  [PM]  Good morning. Dev finished the auth module.       │
│         QA starts today. ETA: tomorrow 3pm.              │
│         One approval is waiting on you in Inbox.         │
│                                                          │
│  [You] Pause QA. I want to review auth myself first.     │
│                                                          │
│  [PM]  Done. QA paused. I've added a review task to      │
│         your Inbox with the auth diff and test report.   │
│                                                          │
│  ────────────────────────────────────────────────────    │
│  > Message the PM...                              [Send] │
└──────────────────────────────────────────────────────────┘
```

This surface is for human steering: redirect missions, reprioritize, cancel work,
ask for status, or give new objectives.

In Phase B, this surface communicates with the `founder-pm` agent inside OpenClaw.
In Phase A and on the Vercel preview URL, responses are scripted mocks driven by
`lib/mock-pm-state.ts`.

The PM does not ask questions here unless it has exhausted all decision paths (§5 Axis 5).
Message history persists per session. Thread view, not a chat bubble feed.

---

## §4. PM Agent Behavior Model

The PM agent (`founder-pm`) operates on a continuous triage loop:

```
observe → classify → act | escalate | defer
```

### `observe()`

Inputs the PM reads every cycle:
- OpenGoat task board: all missions, tasks, assignments, statuses
- OpenClaw session log: recent agent activity, tool calls, completions, failures
- Approval queue: pending items with age
- Human last-read timestamp: which items the founder has seen
- Confidence layer: inferred/conflict edges that may need human judgment
- Calendar stubs / time constraints (Phase B)

### `classify()`

Each item gets one of:
- `auto`: PM decides and proceeds
- `human_required`: must enter `/inbox`
- `deferred`: not urgent, batched for next brief

### `triage()`

The PM is the primary decision maker for all `auto` items. It may call sub-agents,
run research, request QA, or proceed directly.

Use the human-only conditions defined in §5 Axis 5 as the only escalation rule.
If none of those 7 conditions match, the PM must decide or delegate.

### `act()`

```text
delegate(task, agent)         → assigns task to sub-agent via OpenClaw gateway
escalate(item, reason)        → creates Inbox item for human
defer(item, timestamp)        → schedules re-evaluation
report(summary)               → pushes morning brief update to /home
pause(mission_id)             → halts all tasks under mission
resume(mission_id)            → restores paused mission
create_task(spec)             → adds task to OpenGoat board
```

---

## §5. Decision Policy

The PM agent's decision authority is governed by five axes:

### Axis 1: Risk Tier

```text
low    → PM decides
medium → PM decides with evidence
high   → PM decides if confidence is exact; else human_required
critical → always human_required
```

### Axis 2: Confidence Layer

```text
exact     → PM may proceed
derived   → PM may proceed with audit trail
inferred  → PM flags; if high/critical risk → human_required
conflict  → always human_required
unknown   → always human_required
```

### Axis 3: Reversibility

```text
reversible   → PM decides
irreversible → human_required (regardless of risk tier)
```

### Axis 4: Scope

```text
single agent, single task   → PM decides
cross-agent, single mission → PM decides
cross-mission               → PM flags for human review
external side-effect        → always human_required
```

### Axis 5: Explicit Human-Only Conditions

The PM **must** escalate to `/inbox` when any of these 7 conditions are true:

1. The action involves an **irreversible external side-effect** (publish, send, deploy to
   production, delete data, charge payment).
2. **Confidence is `conflict` or `unknown`** on any artifact relevant to the decision.
3. Risk tier is **`critical`** on any task in the action path.
4. The PM has **attempted the same task ≥ 2 times** without success.
5. The action requires **credentials or secrets** the PM does not currently hold.
6. Any sub-agent **explicitly refuses** the task or returns an unhandled error.
7. The founder has set a **manual hold** flag on the mission or task.

If none of these 7 conditions are true, the PM must decide or delegate. It must not ask
the human as a shortcut for uncertainty.

---

## §6. Resident YAML (founder-pm SOUL fragment)

```yaml
# founder-pm SOUL.md — machine-readable block
# All agents in this roster are ClawOps-native; legacy OpenClaw agents (ceo, dev-1, etc.) are unrelated to this product.

schema_version: "1.0"
agent_id: founder-pm
role: chief_of_staff
heartbeat: false          # request-driven, not autonomous loop
memory: openclaw_session_jsonl

decision_policy:
  axes: [risk_tier, confidence, reversibility, scope, human_only_conditions]
  human_only_conditions: 7   # §5 Axis 5
  escalation_target: /inbox
  auto_threshold: medium_exact_reversible

agent_roster:
  # All agents in this roster are ClawOps-native; legacy OpenClaw agents (ceo, dev-1, etc.) are unrelated to this product.
  - id: clawops-research
    role: research
    capabilities: [web_search, document_analysis, competitive_intel, summarization]
    trust: medium
  - id: clawops-writer
    role: writer
    capabilities: [copywriting, documentation, content_drafting, editing]
    trust: medium
  - id: clawops-dev
    role: developer
    capabilities: [code_generation, refactoring, debugging, pr_creation]
    trust: high
  - id: clawops-qa
    role: qa
    capabilities: [test_generation, regression_testing, coverage_analysis, bug_reporting]
    trust: medium
  - id: clawops-ops
    role: ops
    capabilities: [deploy, infrastructure, monitoring, incident_response]
    trust: high
    requires_human_approval: [deploy_to_production, delete_resource, scale_up]
  - id: clawops-analyst
    role: analyst
    capabilities: [data_analysis, metrics_reporting, trend_detection, dashboard_build]
    trust: medium

tool_gating:
  default: deny
  allowed:
    - opengoat_read
    - opengoat_write_task
    - openclaw_delegate
    - openclaw_session_read
    - inbox_create
    - inbox_resolve

soul_path: ~/.openclaw/agents/founder-pm/SOUL.md
```

---

## §7. Hackathon Scope

### Phase A — Mock-first, Vercel-deployable

**Deploy target:** Vercel preview URL + local `pnpm dev`

**Build:**
- All 4 founder screens (`/home`, `/inbox`, `/work`, `/pm`) against mock data
- Migrate existing 4 inspector screens (`/health`, `/agents`, `/runs`, `/approvals`) to `/advanced/*`
- PM chat returns scripted responses from `lib/mock-pm-state.ts`
- Deploy to Vercel; all data is mock; no OpenClaw dependency

**Hackathon MVP: absolutely include**

```text
/home        morning brief (5–7 items, mock data)
/inbox       approval + decision items, approve/reject mutations
/work        mission tree, task statuses, stall detection
/pm          chat surface, scripted PM responses (mock-pm-state.ts)
/advanced/*  all 4 v1 inspector screens, unchanged functionality
```

**Hackathon MVP: implementation notes**

```text
- Route handlers at app/api/* serve mock JSON (same pattern as v1 scaffold)
- lib/mock-pm-state.ts: keyed response map, supports basic intent matching
- /inbox mutations update mock-db.ts (same pattern as approvals in v1)
- /work polls GET /api/missions and GET /api/tasks (mock)
- /home polls GET /api/home/brief (mock, computed from mock-db state)
- OPENCLAW_GATEWAY_URL env not set → all surfaces use mock handlers
```

**Skip in Phase A:** real OpenClaw connection, founder-pm agent, gateway proxy, live task DB.

---

### Phase B — OpenClaw integration, local-only

**Deploy target:** local `pnpm dev` with OpenClaw runtime running

**Introduce:**
- `founder-pm` agent in OpenClaw: new greenfield agent, SOUL.md at
  `~/.openclaw/agents/founder-pm/SOUL.md` (generated from §6 resident YAML)
- Next.js route handler proxy: when `OPENCLAW_GATEWAY_URL` is set, route handlers
  forward requests to the OpenClaw gateway instead of serving mock JSON
- `/inbox` and `/work` pull from real OpenGoat task DB and OpenClaw session data
- PM chat (`/pm`) routes to `founder-pm` agent via POST `/sessions/founder-pm/messages`

**Phase B notes:**
- `founder-pm` SOUL.md is generated from §6 YAML; heartbeat off; memory in session JSONL
- Gateway proxy in `app/api/pm/chat/route.ts`, `app/api/inbox/route.ts`, etc.
- Env-driven switch: `OPENCLAW_GATEWAY_URL` set → proxy; unset → mock fallback
- Fallback safety: if gateway unreachable, surface falls back to mock with "PM offline" banner
- `/advanced/*` screens unchanged; they already use real OpenClaw data when available

---

## §8. OpenClaw Integration

### Deployment Matrix

The product runs in two modes. The switch is a single environment variable.

```text
┌─────────────────────┬──────────────────────────┬────────────────────────────┐
│ Surface             │ Vercel preview (no env)  │ Local + OPENCLAW_GATEWAY   │
├─────────────────────┼──────────────────────────┼────────────────────────────┤
│ /home brief         │ mock (mock-db.ts)        │ live (OpenGoat + sessions) │
│ /inbox items        │ mock (mock-db.ts)        │ live (OpenGoat approvals)  │
│ /work missions      │ mock (mock-db.ts)        │ live (OpenGoat task DB)    │
│ /pm chat            │ mock (mock-pm-state.ts)  │ live (founder-pm agent)    │
└─────────────────────┴──────────────────────────┴────────────────────────────┘
```

**Why two modes:** The Vercel preview URL is a public demo for stakeholders who cannot spin
up a local OpenClaw runtime; the local mode is the real product for the founder running their
actual organization.

---

### Env Switch Contract

```text
OPENCLAW_GATEWAY_URL=http://localhost:4000   # if set → proxy to gateway
                                              # if unset → mock handlers
```

**Route handler pseudocode pattern:**

```typescript
// app/api/pm/chat/route.ts
export async function POST(req: Request) {
  const gatewayUrl = process.env.OPENCLAW_GATEWAY_URL;
  if (gatewayUrl) {
    const body = await req.json();
    const res = await fetch(`${gatewayUrl}/sessions/founder-pm/messages`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return Response.json(await res.json());
  }
  // fallback: mock
  return Response.json(getMockPmResponse(await req.json()));
}

// app/api/inbox/route.ts
export async function GET() {
  const gatewayUrl = process.env.OPENCLAW_GATEWAY_URL;
  if (gatewayUrl) {
    const res = await fetch(`${gatewayUrl}/tasks?role=human`);
    return Response.json(await res.json());
  }
  return Response.json(getMockInboxItems());
}

// app/api/work/route.ts
export async function GET() {
  const gatewayUrl = process.env.OPENCLAW_GATEWAY_URL;
  if (gatewayUrl) {
    const res = await fetch(`${gatewayUrl}/missions`);
    return Response.json(await res.json());
  }
  return Response.json(getMockMissions());
}

// app/api/home/brief/route.ts
export async function GET() {
  const gatewayUrl = process.env.OPENCLAW_GATEWAY_URL;
  if (gatewayUrl) {
    const res = await fetch(`${gatewayUrl}/home/brief`);
    return Response.json(await res.json());
  }
  return Response.json(getMockHomeBrief());
}
```

---

### `founder-pm` Agent Spec

`founder-pm` is a **greenfield agent** created specifically for ClawOps. It has no relation
to any legacy OpenClaw agent.

```text
Location:   ~/.openclaw/agents/founder-pm/SOUL.md
Generated:  from §6 resident YAML block
Heartbeat:  false (request-driven, not autonomous loop)
Memory:     OpenClaw session JSONL (persists per session)
Tool gating: decision_policy block in §6 YAML (default deny, explicit allowlist)
```

The agent is instantiated on first POST to `/sessions/founder-pm/messages`. It reads the
`decision_policy` block to gate tool calls. Memory accumulates in session JSONL and is
loaded on each request within the session. No cross-session memory in Phase B (v1).

---

### Sub-agent Fleet (Greenfield)

The following agents are **new, ClawOps-native agents**. They are not the existing OpenClaw
fleet (`ceo`, `dev-1`, etc.). The PM delegates work to them via OpenClaw gateway tasks.

```text
clawops-research  — web search, document analysis, competitive intel
clawops-writer    — copywriting, documentation, content drafts
clawops-dev       — code generation, refactoring, PR creation
clawops-qa        — test generation, regression, coverage, bug reports
clawops-ops       — deploy, infrastructure, monitoring
clawops-analyst   — data analysis, metrics, trend detection
```

Each sub-agent receives tasks from `founder-pm` via the OpenClaw gateway task queue.
Results are returned as task completions, which `founder-pm` reads on its next observe cycle.

---

### Gateway API Surface (Phase B Contract)

```text
ENDPOINT                                    METHOD  STATUS
─────────────────────────────────────────────────────────────────────────────
POST /sessions/founder-pm/messages          POST    existing (OpenClaw core)
GET  /sessions/founder-pm                   GET     existing
GET  /tasks?role=human                      GET     needs addition (filter param)
GET  /tasks?role=agent                      GET     needs addition
POST /tasks                                 POST    existing
PATCH /tasks/:id                            PATCH   existing
GET  /missions                              GET     needs addition (OpenGoat bridge)
POST /missions                              POST    needs addition
GET  /home/brief                            GET     needs addition (computed summary)
GET  /approvals                             GET     existing (/advanced/ already uses)
POST /approvals/:id/decide                  POST    existing
```

Endpoints marked "needs addition" require a thin bridge layer in the OpenClaw gateway that
reads from the OpenGoat SQLite DB and returns the result as JSON. This is a Phase B
implementation task for `clawops-ops` or a human dev.

---

### Fallback Safety

If `OPENCLAW_GATEWAY_URL` is set but the gateway is unreachable:

```text
1. Route handler catches fetch error (timeout or connection refused)
2. Falls back to mock data (same as Phase A)
3. Frontend receives a response header: X-PM-Mode: offline
4. /pm surface renders a small "PM offline — showing last known state" banner
5. /inbox and /work render mock data with a muted "Live connection unavailable" label
6. Never throws an unhandled error to the user; never shows a blank screen
```

Timeout threshold: 3 seconds. After timeout, fall back immediately. Do not retry on the
request path (retries are for background polling only).

---

## §9. UI Rules

The founder-facing product must be sparse by default and evidence-backed on demand. The
existing Inspector philosophy still applies, but it must not be visible until the user asks
for recovery or audit depth.

### Primary UI invariants

1. `/home` answers one question: "Do I need to act now?"
2. `/inbox` is the source of truth for PM-to-human work.
3. `/work` shows outcomes, owners, blockers, and next checkpoints. It does not show a
   Kanban of every microtask.
4. `/pm` is the steering wheel. It is not the database and not the audit ledger.
5. `/advanced/*` remains the recovery layer for health, agents, runs, evidence, and
   operator approvals.

### Founder surface rules

```text
Allowed:
- one top blocking move
- founder moves
- PM recommendation
- confidence label when a human decision is requested
- evidence refs on demand
- running-without-you summary
- mission state and next checkpoint

Forbidden:
- raw logs
- agent table
- KPI grid
- aggregate trust score
- per-agent activity feed
- generic notification badges
- direct sub-agent chat
```

### Decision UI rules

Every human decision card must include:

- required action
- why the human is needed
- PM recommendation
- options
- risk
- confidence
- evidence refs
- what happens if ignored
- durable action controls

High-risk actions cannot be approved if critical relationships are `inferred`, `conflict`,
or `unknown`. This inherits the v1 fail-closed rule from the Evidence Confidence UI spec.

### Advanced mode rule

Advanced mode must feel available, not inviting:

```text
Advanced Operator Mode
Raw evidence, runs, agent state, and approval internals.
Use when PM layer is wrong, blocked, or under audit.
```

The default navigation is only:

```text
Home
Inbox
Work
PM
```

When Advanced is off, Inspector links are hidden. When Advanced is on, `/advanced/health`,
`/advanced/agents`, `/advanced/runs`, and `/advanced/approvals` become visible.

The UI must obey these invariants:

1. The founder never sees a raw log unless they explicitly navigate to `/advanced/*`.
2. Every escalated item in `/inbox` has a one-sentence PM summary, a risk label, and an
   action button. No item requires reading an artifact to act on it.
3. `/work` shows progress, not activity. "6/9 tasks done" not "47 tool calls completed."
4. `/pm` thread is append-only; the founder cannot edit history.
5. Confidence labels (exact / derived / inferred / conflict / unknown) follow §16 rules.
   They appear on `/work` task cards and `/inbox` approval items only.
6. Dark mode default. Calm palette. No status-page red-wall aesthetic.
7. Mobile-readable. The `/home` and `/inbox` screens must be usable on a phone.

---

## §10. Migration from v1

### What moves to `/advanced/*`

```text
/health      → /advanced/health
/agents      → /advanced/agents
/runs        → /advanced/runs
/approvals   → /advanced/approvals
```

The existing route handler files, components, and hooks are **not deleted**. The only
change is the App Router path prefix. The v1 Inspector sidebar gains an "Advanced" label.

Old flat routes remain as redirects during the hackathon:

```text
/health      redirects to /advanced/health
/agents      redirects to /advanced/agents
/runs        redirects to /advanced/runs
/approvals   redirects to /advanced/approvals
```

This preserves links, demos, and recovery flows while making the founder HQ the default
product surface.

### What is new

```text
/home             new
/inbox            new
/work             new
/pm               new
lib/mock-pm-state.ts   new (Phase A)
app/api/pm/       new
app/api/inbox/    new
app/api/work/     new
app/api/home/     new
```

### Navigation restructure

```text
Before:   /health  /agents  /runs  /approvals
After:    /home  /inbox  /work  /pm  [Advanced ▾]
                                      /advanced/health
                                      /advanced/agents
                                      /advanced/runs
                                      /advanced/approvals
```

The Advanced toggle is always visible, but the Advanced navigation group is hidden until
the toggle is enabled or the user is already inside `/advanced/*`.

### PM summary adapter over existing mock APIs

The migration should be a reframing layer, not a backend rewrite. Phase A uses thin
frontend adapters:

```text
existing /health data      -> pmHealthSummary
existing /agents data      -> runningWithoutYou
existing /runs data        -> missionEvidenceRefs
existing /approvals data   -> inboxDecisionItems
```

The adapter output becomes `lib/mock-pm-state.ts`. This lets the demo look like Founder HQ
while preserving the v1 evidence substrate underneath.

### Route migration acceptance

```text
/home renders without OpenClaw
/inbox renders human tasks from mock state
/work renders missions and plan steps from mock state
/pm renders scripted PM conversation from mock state
/advanced/* renders existing Inspector views
old v1 paths redirect to advanced paths
pnpm build passes
```

---

## §11. Hackathon Scope

The hackathon proof is Phase A. It must prove PM-mediated execution, not real runtime
integration.

### Required screens

```text
/home
  - one top blocking founder move
  - PM brief
  - running work summary
  - Ask PM input
  - PM health pill
  - Advanced toggle

/inbox
  - human tasks grouped by require_decision, review, do
  - decision detail drawer
  - PM recommendation
  - confidence chip
  - evidence refs
  - approve / reject / ask PM

/work
  - 2-3 mission cards
  - outcome, owner, state, blocker, next checkpoint
  - mission detail with plan steps
  - human vs agent ownership
  - replan mock action

/pm
  - chat-like PM interaction
  - PM answer with context used
  - draft actions
  - create Inbox item / delegate mock actions
  - links back to Work or Inbox

/advanced/*
  - existing Inspector screens remain available
```

### Implementation notes

```text
New frontend files:
- src/app/home/page.tsx
- src/app/inbox/page.tsx
- src/app/work/page.tsx
- src/app/pm/page.tsx
- src/components/founder/*
- src/lib/mock-pm-state.ts
- src/hooks/useFounderHQ.ts

Use existing:
- Tailwind v4
- React 19
- TanStack Query v5
- Zod v4
- existing confidence badge / risk badge patterns
- existing advanced Inspector components
```

### Explicitly deferred

| Feature | Defer reason |
| --- | --- |
| Multi-human team roles | Adds assignment routing, permissions, accountability, and notification semantics before PM trust is proven. |
| Direct sub-agent chat | Makes PM optional and destroys the product model. |
| Agent marketplace / roster builder | Demo candy, not core thesis. |
| Full external sending automation | Needs stronger approval and identity gates. |
| Real backend runtime connection | Phase B only; Vercel stays mock fallback. |
| Analytics dashboard | Vanity risk. |
| Slack-style activity feed | Encourages notification addiction instead of decision discipline. |

### Acceptance Self-Check

```text
┌─────────────────────────────────────────────────────────────────────┐
│ CHECK                                           PHASE A  PHASE B    │
├─────────────────────────────────────────────────────────────────────┤
│ /home renders 5–7 brief items                     ✓        ✓       │
│ /inbox shows approval + decision items            ✓        ✓       │
│ /inbox approve/reject mutations work              ✓        ✓       │
│ /work shows mission tree                          ✓        ✓       │
│ /pm chat returns response                         ✓        ✓       │
│ /advanced/* all 4 v1 screens functional           ✓        ✓       │
│ No raw logs visible on founder screens            ✓        ✓       │
│ OPENCLAW_GATEWAY_URL unset → mock everywhere      ✓        ✓       │
│ OPENCLAW_GATEWAY_URL set → live data              —        ✓       │
│ founder-pm agent exists and responds              —        ✓       │
│ Gateway unreachable → mock fallback + banner      —        ✓       │
│ pnpm build passes                                 ✓        ✓       │
│ Vercel deploy works                               ✓        —       │
└─────────────────────────────────────────────────────────────────────┘
```

---

## §12. Open Questions

1. **Session continuity:** Does the founder's `/pm` session survive a browser refresh?
   (Phase B: OpenClaw session JSONL handles this; Phase A: localStorage stub.)

2. **Multi-founder:** Is there ever more than one human user? If yes, `/inbox` needs
   ownership + assignment. Defer to v3.

3. **founder-pm rate limits:** If the founder sends 50 messages in 10 minutes, does the
   agent queue or reject? Define in SOUL.md `rate_policy` block.

4. **Mission creation UX:** Does the founder create missions via `/pm` chat or a form in
   `/work`? Phase A: `/pm` chat only. Phase B: both.

5. **Sub-agent visibility:** Should the founder ever see which sub-agent is doing which
   task in `/work`? Current spec: yes, agent name shown on task card. Reconsider if it
   creates cognitive load.

---

## Chapter Outline — 17-product-thesis-v2.md

```text
§1   Product Thesis
§2   The Four Founder Screens
§3   Screen Designs
§4   PM Agent Behavior Model
§5   Decision Policy (5 axes, 7 human-only conditions)
§6   Resident YAML (founder-pm SOUL fragment)
§7   Hackathon Scope (Phase A + Phase B)
§8   OpenClaw Integration
     - Deployment matrix
     - Env switch contract
     - founder-pm agent spec
     - Sub-agent fleet (greenfield)
     - Gateway API surface
     - Fallback safety
§9   UI Rules
§10  Migration from v1
§11  Hackathon Scope (acceptance self-check)
§12  Open Questions
```
