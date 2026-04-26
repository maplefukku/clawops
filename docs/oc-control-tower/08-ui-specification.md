# 08 UI Specification

## UI Principles

1. Show exceptions first.
2. Show evidence behind every claim.
3. Hide raw logs by default.
4. Use progressive disclosure.
5. Keep governance visible across all screens.
6. Do not let cards become the data model.
7. Distinguish configured capability from effective capability.
8. Distinguish exact vs inferred correlation.

## Navigation

P0:

```text
/health
/agents
/runs/:id
/approvals
/governance
/evidence
```

P0 home route is `/health`. The first screen must show how much of reality the Inspector can currently see.

P1:

```text
/work
/autonomy
/diffs
```

P3:

```text
/overview
/incidents/:id
/portfolio
```

## Global UI Elements

Every page header shows:

```text
Gateway status
OpenClaw version
last sync time
current mode: Inspector | Operator
mutations enabled/disabled
unresolved conflicts count
pending approvals count
high-risk events count
redaction mode
data freshness summary
```

Data freshness:

```text
Live state: 10s ago
File evidence: 8m ago
OTel: unavailable
Correlation: partial
```

Every agent/run/task card shows:

```text
risk tier
evidence count
correlation confidence
policy status
raw access status
```

## /health

Purpose: confirm the Inspector sees reality.

Sections:

- Gateway status
- version and protocol features
- auth/bind/exposure
- OTel status
- configured agents count
- on-disk agents count
- stale dirs count
- session indexes count
- task DB status
- cron status
- approval status
- logs status
- warnings

Trust Checklist:

```text
Gateway reachable
Gateway protocol discovered
OpenClaw version captured
Configured agents loaded
Disk agents loaded
Stale dirs classified
Session indexes parsed
Session JSONL parsed
Task store parsed
Approvals loaded
OTel available
Redaction active
Raw access audit active
```

Do not collapse this into a single trust score. The checklist is more useful than a number.

Acceptance:

- operator can see if the system is safe to trust
- conflicts are explicit
- no secrets are displayed

## /agents

Purpose: inventory and risk view.

Table columns:

```text
agent_id
display_name
status
role
owner
workspace
agent_dir
model
sessions
last_activity
configured_tools
effective_tools
observed_tools
skills
sandbox
workspace_isolation
host_path_escape
heartbeat
risk
stale/conflict
```

Views:

```text
/agents?view=inventory
/agents?view=risk
/agents?view=conflicts
```

Conflict view is a P0 priority.

Example conflict:

```text
Conflict: disk_only_stale
agent_id: old-research-agent
agent_dir: ~/.openclaw/agents/old-research-agent
reason: exists on disk but not in Gateway agents.list
last_activity: 2026-03-12
recommendation: archive / ignore / re-register
```

Workspace and sandbox warning:

```text
Workspace: /path/to/workspace
Workspace isolation: Not isolated
Sandbox: Off
Host path escape: Possible
Risk: Orange
```

Agent detail panels:

- Identity
- Capability
- Knowledge
- Sessions
- Tasks/Runs
- Skills
- Workspace files
- Governance
- Evidence

Required interactions:

- filter stale agents
- filter high-risk agents
- open latest run
- open workspace snapshot
- compare configured vs effective tools
- compare configured vs effective vs observed tools

## /runs/:id

Purpose: reconstruct one run.

Layout:

```text
Summary
Why This Happened
Causality
Timeline
Policy Decisions
Tool / Model Calls
Resources Touched
Side Effects
Artifacts
Snapshots
Conflicts
Evidence
```

Run screen sections:

```text
1. What happened?
2. Why did it happen?
3. What did it touch?
4. What governed it?
5. What is uncertain?
6. Raw evidence
```

Why This Happened:

```text
Trigger:
Standing order:
User request:
PM contract:
Memory reference:
Policy context:
```

Summary fields:

```text
run_id
agent_id
task_id
session_id
trigger
status
duration
cost
risk
policy outcome
correlation confidence
```

Timeline event row:

```text
time
event_type
summary
status
risk
policy
evidence
```

Raw transcript:

- not shown by default
- requires admin/elevated local operator action
- opens with redaction
- audit event is written

## /approvals

Purpose: central human decision queue.

Filters:

- risk tier
- agent
- action type
- requested by
- age
- reversible
- external side effect

Approval card:

```text
action
agent
why
policy
risk
blast radius
evidence
decision buttons
```

Approval comparison panel:

```text
before / after
allowed / requested
configured capability / effective capability
draft / final action
expected side effect / actual side effect
```

Red actions cannot be approved when their critical relationships are `inferred`, `conflict`, or `unknown`.

No bulk approve.

## /governance

Purpose: visible and actionable policy posture.

Sections:

- Permission Matrix
- Skill Risk
- Sandbox Status
- Gateway Exposure
- Approval Policy
- Kill Switches
- Audit Trail
- Policy Conflicts

Permission matrix rows:

```text
agent
read
write
exec_sandbox
exec_host
external_send
deploy
skill_install
permission_change
```

## /evidence

Purpose: source records and export.

Sections:

- source records
- raw refs
- redacted payloads
- snapshots
- integrity hashes
- unresolved events
- export bundle

Evidence bundle contains:

```text
manifest.json
normalized_events.jsonl
source_records.jsonl
snapshots/
artifacts/
redaction_report.json
integrity_hashes.txt
```

Evidence confidence display:

```text
exact: normal display
derived: dotted underline + tooltip
inferred: warning icon + "inferred relation"
conflict: red conflict badge + source comparison
unknown: gray unknown badge + cannot approve privileged action
```

## /work

P1 only.

Purpose: PM work graph.

Graph node types:

- objective
- task
- run
- event
- approval
- artifact
- blocker
- agent

Graph edge types:

- owns
- delegates
- runs
- produces
- blocks
- requires_approval
- verifies
- escalates

## /overview

P3 only.

Purpose: executive lens.

Shows:

- outcomes
- risk posture
- cost
- blocked work
- human decisions needed
- major incidents
- autonomy rate

Does not show:

- raw transcripts
- low-level tool logs
- span trees by default
