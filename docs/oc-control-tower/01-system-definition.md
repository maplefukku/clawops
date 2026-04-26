# 01 System Definition

## System Name

Internal name: OpenClaw Control Tower

P0 product name: `.openclaw Inspector`

External product name candidate: ClawOps

## System Boundary

The system reads and controls OpenClaw installations. It does not replace OpenClaw Gateway, agent runtimes, model providers, skills, channel adapters, or observability backends.

```text
In scope:
  - Read Gateway live state
  - Read `.openclaw` local evidence
  - Normalize agent, session, run, task, approval, policy, skill, and memory state
  - Correlate IDs across sources
  - Surface risk and governance state
  - Route approvals to humans
  - Pause or deny actions only through approved Gateway/policy interfaces

Out of scope for P0:
  - Replacing Gateway
  - Re-executing arbitrary runs
  - Autonomous PM task execution
  - Cross-company multi-tenant deployment
  - Full eBPF boundary tracing
```

## Layer Definition

```text
Layer 0: OpenClaw Runtime
  Gateway, agents, sessions, workspace, skills, tools, cron, heartbeat, logs, OTel

Layer 1: Inspector
  inventory, source adapters, normalization, correlation, evidence store, redaction

Layer 2: Governance Bus
  policy evaluation, approval routing, risk scoring, pause/deny/escalate, audit

Layer 3: Workbench
  Work Graph, handoffs, blockers, PM views, autonomy ledger

Layer 4: Control Tower
  executive brief, portfolio analytics, incident replay, policy simulation
```

## Object Hierarchy

```text
Organization
└─ Gateway
   └─ Agent
      ├─ IdentitySnapshot
      ├─ CapabilitySnapshot
      ├─ KnowledgeSnapshot
      ├─ Session
      ├─ Task
      │  └─ Run
      │     └─ Event
      └─ Approval
```

## Required Invariants

1. Every displayed claim must have an evidence reference.
2. Every displayed claim should be represented by a `claim` record when derived from raw evidence.
3. Every event must have a source.
4. Every privileged action must have a policy decision.
5. Every policy decision must include a policy version.
6. Every raw payload must have a redaction status.
7. Every agent must have an identity record, even if incomplete.
8. Every stale or unmanaged on-disk directory must be labeled as stale, never silently merged.
9. Heartbeat events are not task runs unless OpenClaw explicitly records a task.
10. Cron jobs and cron runs must be modeled separately.
11. Effective tools are session/runtime state, not just config.
12. Configured, effective, and observed capabilities must be distinguishable.
13. Every inferred or derived relationship must have a `correlation_edge`.
14. Superseded correlation edges must be retained.
15. Raw evidence access must require redaction and audit.
16. Unknown privileged actions fail closed.

## Core Capabilities

### Inventory

Create a consistent view of:

- configured agents
- on-disk agents
- workspaces
- session stores
- task stores
- cron jobs
- approvals
- skills
- memory stores
- logs
- OTel status
- Gateway health

### Correlation

Connect:

- `agent_id`
- `session_id`
- `session_key`
- `task_id`
- `run_id`
- `trace_id`
- `span_id`
- `approval_id`
- `artifact_id`
- `cron_job_id`
- `cron_run_id`

### Governance

Expose and enforce:

- risk tier
- policy decision
- approval requirement
- human approver
- blast radius
- reversibility
- kill switch availability
- audit trail

### Evidence

Evidence references include:

- Gateway response
- session JSONL row
- `sessions.json` entry
- OTel span
- OTel metric sample
- Gateway log row
- config snapshot
- workspace file hash
- skill file hash
- memory snapshot
- task database row
- cron run row

## Product Modes

### Local Inspector Mode

Runs on the same machine as `.openclaw`. Default for P0.

Characteristics:

- localhost only
- reads local files directly
- stores normalized state in local SQLite
- no multi-user RBAC by default
- raw payloads stay local
- mutating Gateway commands disabled

### Operator Mode

Explicit opt-in mode for P0b+.

Characteristics:

- Gateway mutations allowed only through supported methods
- approval decisions require idempotency key
- pause/deny/escalate commands require audit
- raw evidence requests require reason
- current mode must be visible in the UI

### Team Mode

Runs near one or more Gateways.

Characteristics:

- Postgres storage
- RBAC
- audit export
- redaction rules
- multiple Gateway connectors
- OTel collector integration

### Enterprise Mode

Future mode.

Characteristics:

- SSO
- multi-org separation
- long-retention evidence storage
- policy simulation
- incident workflow
- compliance export
