# 02 OpenClaw Foundation

This document defines the OpenClaw assumptions the system is allowed to rely on. Where OpenClaw internals vary by version, the Inspector must record the observed version and treat local files as evidence, not as stable APIs.

## OpenClaw Runtime Concepts

### Gateway

Gateway is the live control plane. It exposes WebSocket/RPC methods for agents, sessions, chat, pairing, nodes, tools, approvals, health, and related state.

Control Tower must use Gateway as the primary live state source.

### Agent

An OpenClaw agent is a scoped runtime identity with:

- `agent_id`
- workspace
- agent directory
- sessions directory
- model configuration
- auth profiles
- skills
- tools
- optional heartbeat settings
- optional sandbox/tool policy

### Workspace

Typical workspace files:

- `AGENTS.md`
- `SOUL.md`
- `USER.md`
- `IDENTITY.md`
- `TOOLS.md`
- `HEARTBEAT.md`
- `MEMORY.md`
- `skills/`
- `memory/YYYY-MM-DD.md`

The workspace is not automatically a hard sandbox. It is usually the agent working directory. Absolute paths and tool permissions can still reach outside the workspace unless sandboxing or tool policy blocks them.

Agent Registry must display workspace isolation explicitly:

```text
Workspace path: present
Workspace isolation: not isolated unless sandbox proves it
Sandbox: on/off/unknown
Host path escape: possible/blocked/unknown
```

### Agent Directory

Agent state directory may include auth profiles, runtime state, model registry, and per-agent config.

Control Tower must not display secrets from auth profiles. It may display presence, profile names, provider kinds, timestamps, and hash metadata.

### Session Store

Expected local path:

```text
~/.openclaw/agents/<agentId>/sessions/sessions.json
~/.openclaw/agents/<agentId>/sessions/<sessionId>.jsonl
```

`sessions.json` is an index. `*.jsonl` contains transcript/message evidence.

### Logs

Expected Gateway logs may exist at:

```text
/tmp/openclaw/openclaw-YYYY-MM-DD.log
~/.openclaw/logs/*.log
~/.openclaw/logs/*.jsonl
```

Logs are evidence, not the primary UI data model.

### Diagnostics And OTel

OpenClaw diagnostics can export metrics/spans/logs through OpenTelemetry. Relevant metrics/spans include model usage, tokens, cost, run duration, context size, queue depth, queue wait, session state, stuck sessions, webhook/message processing, and attempts.

Control Tower stores canonical events in its own schema and exports or imports OTel when available.

Do not assume official diagnostics provide complete tool-level parent-child traces. OTel is a sensor layer; Control Tower still needs session evidence, Gateway evidence, workspace snapshots, and policy evidence.

### Cron

Cron jobs are explicit scheduled automations. They may create task records or run files, depending on OpenClaw version and mode.

Model cron as:

```text
CronJob
└─ CronRun
   └─ optional Task
      └─ optional Run
```

### Heartbeat

Heartbeat is a periodic agent turn. OpenClaw docs distinguish heartbeat from cron; heartbeat may not create task records.

Model heartbeat as:

```text
HeartbeatTick
└─ SessionEvent
   └─ optional Alert
```

Never model heartbeat as a task run unless there is explicit evidence.

### Standing Orders

Standing orders live in workspace files, typically `AGENTS.md` or referenced files. They define scope, triggers, approval gates, and escalation rules.

Control Tower must snapshot standing orders when a run starts if possible. If not possible, it must record the nearest workspace snapshot time and mark evidence confidence as partial.

### Exec Approval And Effective Policy

Exec approval behavior can involve more than one policy layer:

```text
OpenClaw config requested policy
host-local exec approvals state
node-local state if available
tool allow/deny rules
ask fallback
effective policy
```

Control Tower must capture this as `exec_policy_snapshot` when possible. The UI must not claim an exec action is allowed or blocked unless it knows which effective policy layer produced that conclusion.

## Source Priority

| Source | Role | Trust Level |
| --- | --- | --- |
| Gateway WS/RPC | live state and control | primary for current state |
| OTel | metrics/spans | primary for telemetry when enabled |
| sessions.json / JSONL | durable session evidence | evidence/recovery |
| openclaw.json | configured intent | config evidence |
| workspace files | agent instructions and memory | snapshot evidence |
| runs.sqlite | task/run index | auxiliary, verify against Gateway |
| cron files | schedule/run evidence | auxiliary |
| logs | diagnostic evidence | auxiliary |

## Version Handling

Every snapshot must store:

```text
openclaw_version
gateway_protocol_features
source_schema_version
observed_at
collector_version
```

Do not hard-code one OpenClaw version. OpenClaw release cadence is fast; schema and Gateway methods may change.

## Conflict Handling

Conflicts are expected. Examples:

- Agent exists on disk but not in `agents.list`.
- `runs.sqlite` says running but Gateway shows no active run.
- session index references a missing JSONL file.
- OTel spans exist without session JSONL correlation.
- workspace file hash changed during a run.

Conflict policy:

1. Preserve all source records.
2. Mark the derived object as `conflict`.
3. Prefer Gateway for current live state.
4. Prefer durable evidence for historical reconstruction.
5. Show source disagreement in UI.
6. Never silently merge stale directories into active registry.
