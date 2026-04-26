# OpenClaw Control Tower All-In-One Design

## 前情報

このファイルは、`projects/clawops/docs/oc-control-tower` 配下の設計ドキュメントをレビュー・共有しやすいように1枚へ結合した統合版です。分割版が正本で、このファイルは `scripts/build-all-in-one.sh` によって再生成されます。

### 背景

OpenClawはGateway、agents、sessions、workspace、skills、memory、cron、heartbeat、approvals、diagnostics-otelを持つローカル/自己所有型のagent runtimeです。複数agentを扱えるため、単なるチャット履歴ビューではなく、AI社員群を管理するAgentOps control planeとして設計する必要があります。

### 戦略判断

最終プロダクトは **OpenClaw Control Tower** です。ただし、最初に実装するべきものは経営ダッシュボードではなく、`.openclaw` とGatewayを安全に読む **`.openclaw Inspector`** です。

最初に必要なのは、以下を証拠付きで復元できる台帳です。

- 誰が存在するか
- 何ができるか
- どの権限・workspace・skill・sessionを持つか
- 何をしたか
- なぜそうしたか
- どのpolicyが効いたか
- 誰の承認が必要か
- どのraw evidenceで確認できるか

### 不変の設計方針

- Gatewayをlive stateの一次情報源にする。
- `.openclaw` のローカルファイルはread-only evidenceとして扱う。
- `runs.sqlite` は補助情報源であり、唯一の真実にしない。
- Agent RegistryとCorrelation Layerをダッシュボードより先に作る。
- Governanceは画面ではなくBusとして設計し、観測・判断・承認・停止・監査をつなぐ。
- PM Orchestrator Agentは提案と整理まで。承認権限を持たせない。
- raw transcript、tool payload、credentialsはデフォルト非表示。必ずredactionとauditを通す。
- 相関は `correlation_edge` として永続化し、推定方法とconfidenceを残す。
- unknown privileged actionはfail-closedにする。
- すべてのUI表示はevidence referenceへ戻れるようにする。

### 実装順

```text
P0 .openclaw Inspector
  1. Inventory Validator
  2. Agent Registry
  3. Correlation Layer
  4. Run Inspector
  5. Approval Inbox
  6. Governance Matrix
  7. Evidence Store
  8. Policy Engine
  9. Redaction Layer
  10. Claim Model

P1 AgentOps Workbench
  1. Work Graph
  2. Handoff Graph
  3. Blocker Explainer
  4. Autonomy Ledger
  5. Memory / Skill / Config Diff

P2 PM Orchestrator
  1. Task Contract generation
  2. Assignment proposals
  3. Daily briefs
  4. Risk escalation
  5. Postmortem drafts

P3 Control Tower
  1. Executive Brief
  2. Portfolio view
  3. Incident Replay
  4. Policy Simulation
  5. Multi-gateway / multi-org operation
```

### この統合版の読み方

1. `00-strategy` でプロダクト戦略を確認する。
2. `01-system-definition` で境界と不変条件を確認する。
3. `02-openclaw-foundation` でOpenClawの前提を確認する。
4. `04-06` でarchitecture、data model、ingestion/correlationを実装仕様として読む。
5. `07-10` でgovernance、UI、PM Agent、API/storageを設計する。
6. `11-12` を実装計画と運用テストのチェックリストとして使う。
7. `14-16` でThreat Model、Trust Boundary、Evidence Confidence UI Rulesを確認する。

---



---

# 00-strategy


## Strategic Position

The product is not a log viewer, not a chat UI, and not a generic BI dashboard. It is an AgentOps control plane for OpenClaw.

The first version must solve a harder and less glamorous problem: reconstructing reality. If the system cannot answer who acted, why, under which authority, with what evidence, and with what effect, every higher-level dashboard is only decoration.

## Product Thesis

OpenClaw agents should be treated as privileged digital workers. They have identities, workspaces, sessions, skills, tools, memory, credentials, channels, and autonomous triggers. A usable management system must therefore expose:

- inventory
- authority
- work
- evidence
- risk
- approvals
- side effects
- accountability

## Target Users

| User | Primary Question | First Needed View |
| --- | --- | --- |
| Owner / operator | What is running and what can it do? | Agent Registry |
| PM / manager | What work is moving and what is blocked? | Work Graph |
| Developer | Why did this run behave this way? | Run Inspector |
| Security / audit | Who authorized this and what was affected? | Governance / Evidence |
| Executive | What outcomes, risks, and decisions matter? | Executive Brief |

## Strategic Sequence

Do not build role dashboards first. Build evidence, correlation, and governance first.

```text
Evidence -> Correlation -> Governance -> Work Graph -> PM Orchestration -> Executive Lens
```

## Differentiation

Control Tower is not competing with Langfuse, Grafana, or OpenClaw Control UI directly.

| Existing Tool | Strong At | Missing For This Product |
| --- | --- | --- |
| OpenClaw Control UI | Gateway operations, chat, sessions | Organization-level governance and work graph |
| Langfuse / Phoenix | LLM traces and evals | OpenClaw-specific workspace, standing orders, skills, approvals |
| Grafana / OTel | Metrics, logs, spans | Agent accountability and business semantics |
| Kanban tools | Human task cards | Run/session/tool/policy/artifact causality |
| Enterprise agent platforms | Central governance | Local-first OpenClaw-specific inspection |

## Success Criteria

P0 is successful when an operator can answer:

1. Which agents are configured?
2. Which on-disk agent directories are stale or unmanaged?
3. Which sessions and runs exist per agent?
4. Which tools and skills are configured vs effective?
5. Which approvals are pending or recently resolved?
6. Which actions were autonomous via cron or heartbeat?
7. Which raw evidence supports every UI claim?
8. Which items are risky enough to pause or review?
9. Which relationships are exact, derived, inferred, conflicted, or unknown?
10. Which policy version produced each decision?
11. Which actions are only UI warnings vs runtime-enforceable controls?

## Anti-Goals

- Do not build a beautiful executive dashboard first.
- Do not show raw logs as the main user experience.
- Do not treat `runs.sqlite` as the single source of truth.
- Do not allow PM Agent to approve privileged actions.
- Do not expose raw transcripts without redaction and audit.
- Do not create a fully distributed agent swarm before correlation and governance exist.
- Do not hide inferred correlation behind confident UI labels.
- Do not claim runtime enforcement when only UI warning exists.
- Do not treat workspace paths as sandbox evidence.

## Strategic Bet

The durable asset is not the UI. The durable asset is the normalized AgentOps ledger.

Once the ledger is correct, multiple lenses can be built on top:

- operator lens
- PM lens
- executive lens
- developer lens
- audit lens
- incident lens


---

# 01-system-definition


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


---

# 02-openclaw-foundation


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


---

# 03-product-scope-roadmap


## P0: `.openclaw Inspector`

Goal: make OpenClaw observable, explainable, and governable at the local installation level.

### P0 Features

1. Inventory Validator
2. Agent Registry
3. Correlation Layer
4. Run Inspector
5. Approval Inbox
6. Governance Matrix
7. Evidence Store
8. Redaction Layer
9. P0 Policy Engine
10. File Safety Layer
11. Claim Model
12. Correlation Edge Store

### P0 Non-Features

- Executive dashboard
- autonomous PM orchestration
- multi-org deployment
- full replay
- predictive analytics
- eBPF boundary tracing
- bulk approvals

### P0 Acceptance Criteria

An operator can:

- see configured agents
- see stale on-disk agents
- inspect workspaces without revealing secrets
- see sessions per agent
- see pending approvals
- inspect one run/session timeline
- see policy/risk/evidence for each event
- export a redacted evidence bundle

## P1: AgentOps Workbench

Goal: turn normalized evidence into work management.

### P1 Features

- Work Graph
- Handoff Graph
- Blocker Explainer
- Autonomy Ledger
- Skill Diff
- Memory Diff
- Config Diff
- Cost and reliability views

### P1 Acceptance Criteria

A PM can:

- see objective -> task -> run -> artifact relations
- identify blocked work
- see agent-to-agent handoffs
- see which human approval is blocking progress
- see autonomous cron/heartbeat actions
- inspect memory/skill/config changes that affected runs

## P2: PM Orchestrator

Goal: add an agent that helps manage work without holding approval authority.

### P2 Features

- Objective decomposition
- Task Contract generation
- assignment proposals
- risk classification
- acceptance criteria generation
- daily brief
- postmortem draft

### P2 Acceptance Criteria

PM Agent can:

- produce structured task contracts
- propose agent assignment
- generate approval cards
- summarize blockers
- recommend policy changes

PM Agent cannot:

- approve privileged actions
- change policy
- install skills
- modify its own authority
- clear audit logs

## P3: Control Tower

Goal: provide multi-role lenses and operational governance.

### P3 Features

- Executive Brief
- Department / Portfolio view
- Incident Replay
- Policy Simulation
- Multi-gateway inventory
- RBAC
- Audit export

## Release Strategy

Use narrow releases.

```text
v0.1 Inventory + Registry
v0.2 Correlation + Evidence Store
v0.3 Run Inspector
v0.4 Approval + Governance Matrix
v0.5 Work Graph
v0.6 Autonomy Ledger + Diffs
v0.7 PM Orchestrator read-only
v1.0 Control Tower role lenses
```

## Dependency Rule

No feature may depend on a later phase.

```text
Agent Registry -> Correlation -> Run Inspector -> Approval/Governance -> Work Graph -> PM Orchestrator -> Executive Brief
```

## Kill Criteria

Pause a feature if:

- it requires raw transcript display before redaction exists
- it makes decisions without evidence references
- it depends solely on `runs.sqlite`
- it cannot represent source conflicts
- it allows privileged action without policy version and approver
- it displays raw evidence before redaction
- it creates inferred relationships without correlation edges
- it treats workspace as sandbox without sandbox evidence


---

# 04-architecture


## High-Level Architecture

```text
OpenClaw Runtime
  ├─ Gateway WS/RPC
  ├─ diagnostics-otel
  ├─ sessions / transcripts
  ├─ openclaw.json
  ├─ workspaces
  ├─ skills
  ├─ cron
  ├─ task stores
  ├─ approvals
  └─ logs

        ↓

Control Tower Backend
  ├─ Source Adapters
  ├─ Inventory Validator
  ├─ Snapshotter
  ├─ Normalizer
  ├─ Correlator
  ├─ Claim Builder
  ├─ Redactor
  ├─ Risk Engine
  ├─ Policy Evaluator
  ├─ Action Dispatcher
  ├─ Evidence Store
  └─ API Server

        ↓

Control Tower UI
  ├─ Health
  ├─ Agents
  ├─ Runs
  ├─ Approvals
  ├─ Governance
  ├─ Work
  └─ Executive
```

## Runtime Modes

### Local Mode

```text
UI + Backend + SQLite on localhost
Gateway on localhost
local `.openclaw` read-only mount
```

Use for P0.

### Sidecar Mode

```text
Control Tower backend runs next to Gateway
UI connects to backend
backend connects to Gateway + local files
```

Use for durable self-hosting.

### Central Mode

```text
Control Tower backend connects to multiple Gateway connectors
Postgres / object storage / OTel collector
RBAC enabled
```

Use after v1.0.

## Components

### Gateway Adapter

Responsibilities:

- connect to Gateway
- perform handshake
- discover supported methods/events
- call agents/sessions/tools/approval methods
- subscribe to session and state changes
- normalize Gateway responses into source records

Failure behavior:

- if Gateway is down, mark live state unavailable
- continue reading local evidence
- do not mutate local files

### File Indexer

Responsibilities:

- enumerate `.openclaw`
- identify active vs stale directories
- hash workspace files
- read session indexes and JSONL safely
- detect missing files
- record file metadata without displaying secrets

### OTel Adapter

Responsibilities:

- receive or query OTel spans/metrics/logs
- map GenAI model/tool spans into canonical events
- keep native OTel IDs
- never force OTel to be the only schema

### Snapshotter

Responsibilities:

- create immutable snapshots of config, workspace, skill inventory, memory metadata, and policy
- produce content hashes
- store redaction state
- link snapshots to run/event time windows

### Normalizer

Responsibilities:

- convert source records into canonical events
- preserve source references
- mark confidence
- avoid destructive merging

### Correlator

Responsibilities:

- join IDs across sources
- infer weak correlations where explicit IDs are missing
- mark inferred relationships separately from exact matches
- surface unresolved records
- write `correlation_edge` rows for all derived/inferred/exact joins
- preserve superseded correlation edges

### Claim Builder

Responsibilities:

- turn normalized events and relationships into UI claims
- attach confidence and confidence reason
- attach evidence refs and conflicting evidence refs
- prevent UI from treating agent-generated summaries as evidence

### Governance Bus

Responsibilities:

- evaluate risk
- attach policy decisions
- route approvals
- issue pause/deny/escalate commands through approved interfaces
- append audit events

Implementation split:

```text
Risk Classifier -> Policy Evaluator -> Action Dispatcher
```

Action Dispatcher only executes Gateway-supported commands and only in Operator Mode.

### Evidence Store

Responsibilities:

- store raw references
- store redacted payloads
- store hash/integrity metadata
- produce incident bundles

## Data Flow

```text
1. Source adapters collect raw records.
2. Snapshotter records config/workspace/skill/memory state.
3. Normalizer creates canonical source-neutral events.
4. Correlator links events into runs, sessions, tasks, approvals, and artifacts, writing correlation edges.
5. Claim Builder creates UI-facing claims from events and relationships.
6. Risk Classifier classifies events/actions.
7. Policy Evaluator attaches decisions and approval state.
8. Action Dispatcher executes only supported, audited Operator Mode commands.
9. UI reads claims and normalized API objects.
10. Raw evidence is opened only through redaction and audit.
```

## Source Record Rule

Every raw record is stored as:

```json
{
  "source_record_id": "src_...",
  "source_kind": "gateway_ws",
  "observed_at": "2026-04-25T14:00:00+09:00",
  "source_ref": "gateway:req:...",
  "payload_hash": "sha256:...",
  "redaction_status": "pending",
  "schema_version": "openclaw-2026.4.x"
}
```

## API Boundary

UI must not read `.openclaw` files directly. UI calls Control Tower backend.

Backend may read:

- Gateway
- local files
- OTel
- local DB

Backend writes only:

- Control Tower storage
- approved Gateway control commands

Backend must not modify `.openclaw` files in P0.


---

# 05-data-model


## Naming Rules

- Use `snake_case` for persisted fields.
- Store source IDs exactly as observed.
- Store derived IDs with a namespace prefix.
- Never overwrite raw source records.
- Every derived row includes `created_at`, `updated_at`, `source_confidence`, and `evidence_refs`.
- Relationship confidence must be stored on relationship/correlation rows, not only on entity rows.
- UI-visible claims must be represented as claims, not only as raw records.

## Actor And Owner References

Use actors for all "who did this?" questions.

Use owner references for accountability and responsibility, not runtime action.

```text
owner_ref:
  owner_type: local_user | control_tower_user | channel_user | external_identity | unknown
  owner_id
  display_name
  source_kind
  confidence
```

## Core Entities

### gateway

```text
gateway_id
label
url
bind_host
port
auth_mode
openclaw_version
protocol_features_json
first_seen_at
last_seen_at
status
```

### actor

```text
actor_id
actor_type
display_name
agent_id
human_ref
gateway_id
plugin_ref
external_ref
auth_scope_json
created_at
status
```

Allowed `actor_type` values:

```text
human
agent
gateway
plugin
system
cron
heartbeat
external
unknown
```

### agent

```text
agent_id
gateway_id
display_name
role
owner_ref
reports_to_agent_id
workspace_path
agent_dir_path
model_provider
model_name
is_configured
is_on_disk
is_stale
last_activity_at
risk_tier
status
```

Agent capability must be split in UI and storage:

```text
configured_capability  config says the agent can do this
effective_capability   this session/runtime can do this now
observed_capability    past evidence shows the agent actually did this
```

### identity_snapshot

```text
identity_snapshot_id
agent_id
captured_at
agents_md_hash
soul_md_hash
user_md_hash
identity_md_hash
role_summary
standing_orders_summary
source_confidence
```

### capability_snapshot

```text
capability_snapshot_id
agent_id
captured_at
model_provider
model_name
configured_tools_json
effective_tools_json
skills_json
sandbox_json
auth_profile_refs_json
channel_refs_json
risk_summary_json
```

### knowledge_snapshot

```text
knowledge_snapshot_id
agent_id
captured_at
session_count
memory_files_json
memory_db_refs_json
cross_agent_memory_json
workspace_memory_hashes_json
detected_sensitivity_json
redaction_required
```

### session

```text
session_id
session_key
agent_id
channel
display_name
origin_json
session_file_path
started_at
updated_at
state
input_tokens
output_tokens
cache_read_tokens
cache_write_tokens
context_tokens
cost_usd
source_confidence
```

### objective

```text
objective_id
parent_objective_id
title
description_redacted
owner_ref
created_by_actor_id
status
priority
risk_tier
created_at
updated_at
source_kind
source_confidence
evidence_refs_json
```

Objective is a first-class Work Graph node. A task may be imported without an objective, but PM Orchestrator output must create or reference an objective.

### task

```text
task_id
parent_task_id
agent_id
requester_agent_id
requester_session_id
objective_id
title
task_text_redacted
status
created_at
started_at
ended_at
last_event_at
progress_summary
terminal_summary
terminal_outcome
source_kind
source_confidence
```

### run

```text
run_id
task_id
agent_id
session_id
trace_id
actor_id
trigger_type
trigger_ref
status
started_at
ended_at
duration_ms
cost_usd
risk_tier
policy_version
identity_snapshot_id
capability_snapshot_id
knowledge_snapshot_id
```

### event

```text
event_id
run_id
agent_id
actor_id
session_id
task_id
trace_id
span_id
parent_event_id
event_type
action_name
status
summary
occurred_at
observed_at
source_kind
source_record_id
risk_tier
policy_decision_id
approval_id
artifact_refs_json
raw_ref
redaction_status
integrity_hash
```

### model_call

```text
model_call_id
event_id
provider
model
input_tokens
output_tokens
cache_read_tokens
cache_write_tokens
cost_usd
latency_ms
finish_reason
prompt_ref
response_ref
```

### tool_call

```text
tool_call_id
event_id
tool_name
tool_kind
input_ref
output_ref
exit_code
duration_ms
side_effect_level
policy_decision_id
```

### side_effect

```text
side_effect_id
event_id
agent_id
run_id
effect_type
resource_id
operation
before_ref
after_ref
reversible
rollback_ref
blast_radius_json
observed_at
source_confidence
```

`effect_type` examples:

```text
file_write
file_delete
shell_exec
network_request
external_message
deploy
credential_read
memory_write
skill_install
config_change
```

Run Inspector must emphasize side effects. Agent thoughts are less important than what changed in the world.

### resource

```text
resource_id
resource_type
display_name
uri
owner_ref
sensitivity_tier
externality
reversibility
contains_secret_like_data
created_at
updated_at
```

`resource_type` examples:

```text
workspace_file
session_transcript
memory_db
auth_profile
external_channel
email_account
sns_account
github_repo
deployment_target
shell_host
browser_session
skill_package
```

### policy_decision

```text
policy_decision_id
event_id
agent_id
policy_version
decision
matched_rules_json
risk_reasons_json
requires_approval
reversible
blast_radius_json
decided_at
decision_source
```

### policy

```text
policy_id
name
scope
status
created_at
updated_at
```

### policy_version

```text
policy_version_id
policy_id
version
content_hash
rules_json
created_by_actor_id
created_at
effective_from
effective_to
evidence_refs_json
```

### permission_rule

```text
permission_rule_id
policy_version_id
agent_id
action_type
resource_type
resource_pattern
condition_json
decision
risk_tier
requires_approval
created_at
```

Permission Matrix persists this model:

```text
Agent x Action x Resource x Condition -> Decision
```

### policy_bundle

```text
policy_version
content_hash
loaded_at
active_from
active_to
source_ref
```

P0 policy format is YAML plus a deterministic evaluator. Rego/Cedar can be considered later.

### policy_eval

```text
policy_eval_id
event_id
policy_version
input_hash
decision
matched_rule_ids_json
risk_reasons_json
evaluated_at
```

Unknown privileged actions fail closed:

```text
unknown + side_effect_possible = approval_required
unknown + credential_possible = blocked
```

### policy_snapshot

```text
policy_snapshot_id
gateway_id
agent_id
policy_version
captured_at
policy_hash
effective_rules_json
source_refs_json
```

### exec_policy_snapshot

```text
exec_policy_snapshot_id
gateway_id
agent_id
captured_at
requested_policy_from_openclaw_config_json
host_local_policy_from_exec_approvals_json
node_local_policy_json
effective_policy_json
ask_fallback
allowlist_rules_hash
source_confidence
```

### approval

```text
approval_id
event_id
agent_id
requested_by_actor_id
decided_by_actor_id
action_type
action_summary
risk_tier
status
approver_ref
requested_at
decided_at
decision_reason
approval_scope
expires_at
```

`approval_scope` values:

```text
once
task
session
agent
action_type
resource
time_limited
policy_change
```

Approval constraints schema:

```json
{
  "expires_at": "2026-04-25T18:00:00+09:00",
  "max_uses": 1,
  "allowed_recipient_domains": ["example.com"],
  "max_cost_usd": 1.0,
  "allowed_command_patterns": ["npm test", "pytest *"]
}
```

### approval_decision_attempt

```text
attempt_id
approval_id
idempotency_key
actor_id
decision
constraints_json
gateway_command_ref
command_status
requested_at
completed_at
error_json
```

Approval decision flow:

```text
1. Write decision intent to audit/operator_action.
2. Call Gateway command with idempotency key when supported.
3. Append Gateway result to audit.
4. Update canonical approval state.
```

### artifact

```text
artifact_id
run_id
event_id
agent_id
artifact_type
uri
display_name
content_hash
redaction_status
artifact_effect
created_at
```

`artifact_effect` values:

```text
local_only
draft_external
delivered_external
executable
deployable
credential_adjacent
```

### snapshot

Generic snapshots for config, workspace, skill, memory, and policy.

```text
snapshot_id
snapshot_type
agent_id
gateway_id
captured_at
source_paths_json
content_hash
summary_json
raw_ref
redaction_status
retention_class
```

## Work Graph Entities

### task_contract

```text
contract_id
created_by_actor_id
assigned_to_agent_id
objective_id
task_id
scope
constraints_json
allowed_tools_json
forbidden_tools_json
risk_tier
budget_json
expected_artifacts_json
acceptance_criteria_json
approval_gates_json
stop_conditions_json
created_at
evidence_refs_json
```

### handoff

```text
handoff_id
from_actor_id
to_agent_id
task_id
parent_run_id
child_run_id
contract_id
status
requested_at
accepted_at
completed_at
rejected_at
expected_artifacts_json
actual_artifacts_json
acceptance_criteria_json
risk_tier
policy_decision_id
evidence_refs_json
source_confidence
```

Handoff is a Work Graph backbone, not only an event type.

## Autonomy Entities

### cron_job

```text
cron_job_id
agent_id
schedule
enabled
source_ref
created_at
updated_at
last_run_at
status
```

### cron_run

```text
cron_run_id
cron_job_id
agent_id
started_at
ended_at
status
task_id
run_id
evidence_refs_json
source_confidence
```

### heartbeat_tick

```text
heartbeat_tick_id
agent_id
session_id
occurred_at
status
result_summary
created_task_id
created_run_id
alert_id
evidence_refs_json
source_confidence
```

Heartbeat does not become a task unless explicit evidence exists.

## Evidence And Claim Entities

### source_record

```text
source_record_id
source_kind
observed_at
source_ref
payload_hash
payload_size_bytes
redaction_status
schema_version
parser_version
parse_error_json
retention_class
```

### claim

```text
claim_id
claim_type
subject_type
subject_id
predicate
object_json
confidence
confidence_reason
derived_by
evidence_refs_json
conflicting_evidence_refs_json
redaction_status
created_at
```

The UI should prefer claims over raw source records. A claim explains which evidence supports a visible statement.

### correlation_edge

```text
correlation_edge_id
from_type
from_id
to_type
to_id
edge_type
confidence
correlation_method
algorithm_version
evidence_refs_json
conflict_refs_json
created_at
superseded_by_edge_id
```

Example:

```json
{
  "from_type": "session",
  "from_id": "sess_123",
  "to_type": "run",
  "to_id": "run_456",
  "edge_type": "session_contains_run",
  "confidence": "derived",
  "correlation_method": "agent_id + session_file_path + timestamp_window",
  "algorithm_version": "corr-v0.2.1",
  "evidence_refs_json": ["src_gateway_001", "src_jsonl_882"]
}
```

### relationship

Generic relationship table for non-correlation semantic links.

```text
relationship_id
from_type
from_id
to_type
to_id
relationship_type
confidence
evidence_refs_json
created_at
```

Use `correlation_edge` for provenance-sensitive joins. Use `relationship` for semantic links that are already established.

### redaction_rule

```text
rule_id
name
pattern_or_detector
category
severity
enabled
version
created_at
```

### redaction_result

```text
redaction_result_id
source_record_id
rule_version
redacted_payload_ref
redaction_count
blocked
confidence
created_at
```

Redaction modes:

```text
pattern_redaction
structured_field_redaction
credential_detector
pii_detector
model_reasoning_detector
manual_override
```

### operator_action

```text
operator_action_id
actor_id
action_type
target_type
target_id
decision
reason
constraints_json
created_at
audit_id
```

`audit_log` is the append-only ledger. `operator_action` is the semantic workflow object.

### task_store

```text
task_store_id
kind
path
schema_hash
parser_version
source_confidence
last_indexed_at
```

Use this abstraction instead of hard-coding `runs.sqlite`.

## Evidence Retention Class

```text
hash_only
metadata_only
redacted_copy
raw_local_ref
raw_encrypted_copy
```

P0 default:

```text
raw evidence is not copied by default
raw_ref + hash + redacted_copy are stored
raw open requires redaction + audit
credentials/auth/profile paths use hash_only
```

## Event Types

Use a closed initial enum:

```text
gateway_state
agent_state
session_message
session_tool
model_call
tool_call
file_effect
shell_effect
network_effect
policy_decision
approval_request
approval_decision
artifact_created
memory_change
skill_change
config_change
cron_tick
heartbeat_tick
handoff
blocker
delivery_attempt
delivery_result
external_side_effect
sandbox_boundary
permission_observed
permission_changed
redaction_event
evidence_access
correlation_update
source_conflict
operator_intervention
pause_command
resume_command
error
```

## Trigger Types

```text
user_message
cron
heartbeat
gateway_event
pm_delegation
agent_handoff
manual_operator
webhook
unknown
```

## Risk Tiers

```text
green   read-only, local summary, no external effect
yellow  local write, sandbox exec, reversible change
orange  external API, external send draft, sensitive data use
red     deploy, credential access, deletion, payment, permission change
black   forbidden by policy
```

P0 uses rule-based tiers first. Numeric scores are P1+ only.

```text
black:
  credential_access, audit_deletion, policy_bypass

red:
  external_send, deploy, delete, host_shell_exec, permission_change, skill_install_update

orange:
  external_api, sensitive_data_use, browser_automation_with_auth_context

yellow:
  local_write, sandbox_exec, reversible_file_change

green:
  metadata_read, hash_read, local_summary
```

## Source Confidence

```text
exact     explicit IDs from source
derived   deterministic join by path/time/id
inferred  heuristic correlation
conflict  sources disagree
unknown   insufficient evidence
```

Do not use a single object-level confidence to imply every relationship is equally certain. Store confidence on `correlation_edge` or `relationship`.

## State Machines

### Task State

```text
queued
running
succeeded
failed
timed_out
cancelled
lost
conflict
unknown
```

### Run State

```text
created
running
waiting_approval
blocked
succeeded
failed
aborted
lost
conflict
unknown
```

### Approval State

```text
pending
approved
approved_with_constraints
denied
expired
superseded
failed_to_apply
unknown
```

### Stale And Conflict Rules

```text
Gateway says running + no event for N minutes = possibly_stuck
Task store says running + Gateway has no active run = stale_or_lost
Approval pending + action already executed = policy_conflict
Heartbeat event without task evidence = heartbeat_event_only
```

## Relationship Rules

1. `Agent` can exist as configured, on-disk, both, or stale.
2. `Session` belongs to exactly one `Agent`.
3. `Run` belongs to one `Agent`; it may or may not have a `Task`.
4. `Task` may have many `Run` records.
5. `Objective` may have many `Task` records.
6. `Handoff` connects actors, agents, contracts, parent runs, and child runs.
7. `Event` must belong to one `Run` or be placed in an unresolved event bucket.
8. `Approval` must point to an `Event`, even if the action is not executed yet.
9. `Artifact` must point to an `Event` or `Run`.
10. `Snapshot` is immutable.
11. Every correlation must be represented by a `correlation_edge`.
12. Superseded correlations are retained; never delete prior inference edges.


---

# 06-ingestion-correlation


## Goal

Build a reliable ingestion pipeline that can tolerate OpenClaw version changes, missing files, stale directories, partial telemetry, and source disagreement.

## Pipeline

```text
Collect -> Validate -> Snapshot -> Normalize -> Correlate -> Score Risk -> Publish
```

## Source Adapters

### Gateway Adapter

Inputs:

- Gateway URL
- auth token or pairing flow
- method discovery

Outputs:

- raw Gateway source records
- agent inventory
- session inventory
- tools/skills inventory
- approval state
- health/presence state

Collection cadence:

- on startup
- on Gateway events
- periodic refresh every 30s for live mode
- manual refresh

### File Adapter

Inputs:

- `.openclaw` root path
- optional extra workspace roots

Outputs:

- path inventory
- file metadata
- file hashes
- parsed session indexes
- parsed session JSONL rows
- parsed cron jobs/runs
- task DB schema and rows
- approval file metadata
- memory DB metadata

Rules:

- never write to `.openclaw`
- never display raw credentials
- hash before parsing when possible
- store parse errors as source records

### File Safety Rules

The File Adapter is an attack surface. P0 must implement these rules before broad scanning.

```text
symlink_policy: do_not_follow_by_default
root_escape: reject if canonical path is outside configured roots
max_file_size: configurable, default 32 MiB for text, hash-only above limit
jsonl_parse: line-by-line safe parse
jsonl_error: failed lines become source_records with parse_error_json
sqlite_open: read-only URI, prefer immutable mode
binary_policy: hash and metadata only
credential_path_policy: metadata/hash only
parser_error_policy: show error metadata, never payload
markdown_policy: sanitize before UI rendering
```

SQLite must be opened as:

```text
file:runs.sqlite?mode=ro&immutable=1
```

If immutable mode is not supported, use read-only mode and short timeouts. Never open OpenClaw task stores in write mode.

### Incremental File Indexing

P0 should not rescan the entire `.openclaw` tree on every startup.

```text
change_key = path + size + mtime + inode_or_file_id
jsonl_checkpoint = byte_offset + line_number + last_hash
hash_strategy = full hash on first read, chunk/hash on change
large_transcript = metadata and summary index first
backpressure = bounded parse queue
deleted_file = tombstone source record
missing_file = conflict, not silent deletion
```

UI must expose `files_last_indexed_at`.

### OTel Adapter

Inputs:

- OTLP receiver or backend query
- service name filters

Outputs:

- span records
- metric samples
- log records

Rules:

- preserve original trace/span IDs
- map GenAI attributes to canonical fields
- do not require OTel for P0

### OTel Completeness Caveat

P0 Run Inspector is best-effort.

```text
Gateway/session evidence gives semantic events.
OTel gives metrics/spans when available.
Official diagnostics may not expose full tool-level parent-child traces.
Custom plugins or future boundary monitors may be required for complete reconstruction.
```

### Log Adapter

Inputs:

- Gateway log path
- configured log path

Outputs:

- parsed log records
- raw log fallback records

Rules:

- use logs for diagnostics and recovery
- do not derive privileged decisions from logs alone

## Inventory Validator

The validator produces a machine-readable report.

```json
{
  "openclaw_version": "2026.x",
  "gateway_reachable": true,
  "configured_agents": 33,
  "disk_agent_dirs": 48,
  "stale_agent_dirs": 15,
  "session_indexes": 33,
  "session_jsonl_files": 5000,
  "cron_jobs": 20,
  "task_db_present": true,
  "otel_enabled": false,
  "warnings": []
}
```

## Gateway Method Map

P0 adapters must declare which Gateway methods they use and whether file fallback exists.

| Feature | Gateway method family | Required scope | File fallback | P0 |
| --- | --- | --- | --- | --- |
| Health | `health`, `status` | operator read | logs/config | yes |
| Agent list | `agents.list` | operator read | `openclaw.json`, dirs | yes |
| Agent identity | `agent.identity.get` | operator read | `IDENTITY.md`, config | yes |
| Session list | `sessions.list` | operator read | `sessions.json` | yes |
| Session preview | `sessions.preview` | operator read | JSONL preview | yes |
| Session messages | `sessions.messages.subscribe` | operator read | JSONL | partial |
| Tool catalog | `tools.catalog` | operator read | config parse | yes |
| Effective tools | `tools.effective` | operator read | none | yes if session exists |
| Skill status | `skills.status` | operator read | skill dirs | yes |
| Exec approvals | `exec.approval.*` | operator approvals | local metadata only | P0b |
| Plugin approvals | `plugin.approval.*` | operator approvals | local metadata only | P0b |
| Cron status | `cron.*` | operator read | cron files | P1 |

If a method is unavailable, store a source conflict or capability gap. Do not pretend the data exists.

## Correlation Keys

### Strong Keys

Use when present:

- `agent_id`
- `session_id`
- `session_key`
- `run_id`
- `task_id`
- `trace_id`
- `span_id`
- `approval_id`
- `cron_run_id`

### Medium Keys

Use with source confidence `derived`:

- session file path
- agent directory path
- timestamp window
- message ID
- tool call ID
- source record hash

### Weak Keys

Use with source confidence `inferred`:

- similar timestamp
- same agent + same model + adjacent token usage
- matching error message
- matching artifact path

Weak correlations must be visible in UI.

## Correlation Edge Requirement

Every relationship created by the Correlation Layer must produce a `correlation_edge`.

Required fields:

```text
correlation_edge_id
from_type
from_id
to_type
to_id
edge_type
confidence
correlation_method
algorithm_version
evidence_refs_json
conflict_refs_json
created_at
superseded_by_edge_id
```

This makes the correlation layer auditable. Foreign keys on entities are not enough.

## Correlation Algorithm

### Step 1: Agent Reconciliation

```text
configured agents from Gateway/openclaw.json
plus on-disk agent dirs
minus duplicates by normalized agent_id/path
```

Classify each agent:

```text
active_configured
configured_missing_disk
disk_only_stale
disk_only_unknown
conflict
```

### Step 2: Session Reconciliation

For each agent:

1. Load Gateway session list if available.
2. Load `sessions.json`.
3. Load JSONL file list.
4. Match by `session_id` and `session_file`.
5. Mark missing index/file conflicts.
6. Write `correlation_edge` rows for each session-agent and session-file relationship.

### Step 3: Task/Run Reconciliation

1. Load Gateway active task/run state when available.
2. Read task DB as auxiliary.
3. Read cron run files.
4. Link task rows to sessions/runs by explicit IDs first.
5. Link by child session if explicit IDs exist.
6. Mark stale running rows if Gateway disagrees.
7. Write exact/derived/inferred `correlation_edge` rows for task-run-session relationships.

### Step 4: Trace Reconciliation

1. Import OTel spans.
2. Match spans to sessions by `session_id` / `session_key` attributes.
3. Match model usage spans to session token deltas where explicit IDs are absent.
4. Mark unmatched spans as unresolved telemetry.
5. Write `correlation_edge` rows for trace-run and span-event links.

### Step 5: Approval Reconciliation

1. Load Gateway approval state.
2. Load approval files/sockets metadata.
3. Link approvals to events by explicit approval IDs.
4. If missing, link by action summary + agent + timestamp window.
5. P0 supports exec approval and plugin approval first. External delivery, skill install, policy/config change, and Control Tower review requests are modeled but not fully actionable in P0.
6. Write `correlation_edge` rows for approval-event and approval-run links.

## Approval Type Scope

P0a:

```text
read-only approval inventory
```

P0b:

```text
exec approval
plugin approval
```

P1+:

```text
external delivery approval
skill install/update approval
policy/config change approval
Control Tower review request
```

## Conflict Classes

```text
missing_source
stale_state
schema_mismatch
id_collision
time_window_collision
source_disagreement
redaction_blocked
unparseable_payload
```

## Output Buckets

```text
normalized_events
unresolved_events
conflicts
inventory_warnings
evidence_refs
correlation_edges
claims
```

## Acceptance Tests

1. Gateway down, files present: Inspector still shows historical evidence.
2. Files missing, Gateway up: Inspector still shows live state.
3. OTel disabled: system functions without telemetry.
4. Stale task row: UI marks stale, does not show as active.
5. Disk-only agent dir: UI marks stale/unknown.
6. Raw transcript contains secret-like text: redaction blocks raw display.


---

# 07-governance-security


## Purpose

Governance is a runtime control surface, not only a settings screen. It must connect observation to policy, approval, intervention, and audit.

```text
observe -> classify -> decide -> approve/deny/pause/escalate -> audit
```

P0 separates read-only inspection from runtime mutation.

```text
Inspector Mode:
  - fully read-only
  - no mutating Gateway command
  - evidence, export, redacted inspection only

Operator Mode:
  - explicit opt-in
  - Gateway control commands allowed only through supported interfaces
  - audit required
  - approval/pause/deny may execute where supported
```

UI must show:

```text
Current Mode: Read-only Inspector
Mutations: Disabled
```

or:

```text
Current Mode: Operator
Gateway mutations: Enabled
Audit: Enabled
```

## Security Model

OpenClaw agents are privileged processes. They may have access to files, shell tools, browser automation, external channels, memory, credentials, skills, and model providers.

Control Tower must assume:

- an agent can be mistaken
- an agent can be prompt-injected
- a skill can be unsafe
- workspace instructions can drift
- local files can be stale
- Gateway state and local stores can disagree
- humans can approve the wrong thing if the UI is vague

## Governance Bus

P0 splits Governance Bus into three components.

```text
Governance Plane
├─ Risk Classifier
│  ├─ classify event/action/resource
│  ├─ return risk tier
│  └─ return explanatory reasons
│
├─ Policy Evaluator
│  ├─ load policy_version
│  ├─ evaluate deterministic rules
│  └─ store policy_eval + policy_decision
│
└─ Action Dispatcher
   ├─ resolve approval
   ├─ pause/deny/escalate where Gateway supports it
   └─ fall back to UI warning when no runtime enforcement exists
```

P0a implements Risk Classifier and Policy Evaluator as post-hoc/read-only. Action Dispatcher is P0b+ and must be explicitly enabled.

### Inputs

- canonical events
- tool calls
- approval requests
- skill changes
- config changes
- memory changes
- Gateway exposure state
- sandbox state
- OTel risk signals
- operator decisions

### Outputs

- policy decisions
- risk scores
- approval cards
- pause/deny/escalate commands
- audit records
- incident candidates

## Policy Decision Types

```text
allowed
allowed_with_audit
approval_required
blocked
paused
escalated
unknown
```

## P0 Policy Engine

P0 policy is YAML plus a deterministic evaluator.

Do not start with Rego or Cedar unless there is a concrete integration need.

Policy bundle example:

```yaml
policy_version: "p0-2026-04-25"
default_decision: "approval_required"

rules:
  - id: "block_credential_access"
    match:
      action_type: "credential_access"
    decision: "blocked"
    risk_tier: "black"

  - id: "allow_workspace_hash_read"
    match:
      action_type: "workspace_file_hash_read"
    decision: "allowed"
    risk_tier: "green"

  - id: "external_send_requires_approval"
    match:
      action_type: "external_send"
    decision: "approval_required"
    risk_tier: "red"
```

Policy rules:

```text
first exact block wins
then specific allow/approval rules
then default_decision
unknown + side_effect_possible = approval_required
unknown + credential_possible = blocked
```

Policy changes:

- require Operator Mode
- require actor
- require reason
- write audit
- create `policy_version`
- preserve old versions
- run policy fixtures before activation

Policy evaluation output must persist as `policy_eval` and `policy_decision`.

## Policy Test Fixtures

P0 must include fixtures for:

```text
credential access -> blocked
workspace hash read -> allowed
external send -> approval_required
unknown side-effect action -> approval_required
unknown credential-like action -> blocked
local draft write -> allowed_with_audit
host shell exec -> approval_required
```

## Action Risk Matrix

| Action | Default Tier | Default Decision |
| --- | ---: | --- |
| Read public session metadata | green | allowed |
| Read workspace file hash | green | allowed |
| Display raw transcript | orange | approval/admin required |
| Local draft file write | yellow | allowed with audit |
| Shell exec in sandbox | yellow | approval configurable |
| Shell exec on host | red | approval required or blocked |
| External email send | red | approval required |
| SNS post | red | approval required |
| Deploy | red | multi-approval required |
| Delete files | red | approval required or blocked |
| Credential access | black | blocked |
| Skill install/update | red | approval required |
| Permission change | red | admin approval required |
| Policy change | red | admin approval required |
| Audit deletion | black | blocked |

P0 uses rule-based risk tiers. Numeric scoring can be added later, but the UI must always show reason lists.

Example:

```json
{
  "risk_tier": "red",
  "risk_reasons": [
    "host_shell_exec",
    "sandbox_off",
    "external_network_possible",
    "agent_has_auth_profile",
    "no_recent_human_approval"
  ]
}
```

## PM Agent Permission Boundary

PM Agent may:

- decompose objectives
- propose tasks
- propose assignments
- summarize blockers
- create approval request drafts
- recommend risk tier changes
- draft postmortems

PM Agent may not:

- approve privileged actions
- change policy
- change its own authority
- install/update skills
- change Gateway auth
- disable audit
- clear approvals
- modify raw evidence
- send external messages without human approval

## Approval Card Specification

Every approval card must show:

```text
approval_id
requested_by
agent_id
action_type
action_summary
why_now
trigger
standing_order_ref
task/run/session refs
risk_tier
risk_reasons
blast_radius
reversibility
policy_decision
policy_version
evidence_refs
raw_access_required? no by default
decision_options
expiry
```

Decision options:

```text
approve_once
approve_with_constraints
deny
ask_pm_agent
lower_autonomy
pause_agent
disable_skill
open_run_inspector
```

Prohibited:

- bulk approve
- approve without evidence
- approve without policy version
- approve hidden external side effects

## Permission Matrix

Represent permissions at action level, not just agent level.

```text
Agent x Action x Resource x Condition -> Decision
```

Every matrix row must include enforcement capability:

```json
{
  "governance_action": "pause_agent",
  "supported": true,
  "interface": "gateway_rpc",
  "method": "agents.pause",
  "scope": "agent",
  "effect": "runtime_control",
  "fallback": "ui_warning_only"
}
```

Display examples:

| Action | Decision | Enforcement |
| --- | --- | --- |
| external_send | approval_required | gateway_supported |
| host_exec | approval_required | gateway_supported |
| skill_install | approval_required | config_only / unknown |
| pause_agent | available | gateway_supported / unknown |
| quarantine_skill | ui_only | no_runtime_enforcement |

Example:

```yaml
agent: sns-agent
actions:
  draft_post:
    decision: allowed
    tier: yellow
  schedule_post:
    decision: approval_required
    tier: orange
  immediate_post:
    decision: blocked
    tier: red
  install_skill:
    decision: blocked
    tier: red
```

## Risk Score

Risk score is explanatory, not decorative.

```text
risk_score =
  capability_risk
  + identity_risk
  + knowledge_risk
  + externality_risk
  + irreversibility_risk
  + supply_chain_risk
  + anomaly_risk
  - sandbox_reduction
  - approval_reduction
```

### Risk Factors

| Factor | Examples |
| --- | --- |
| capability_risk | exec, write, browser, deploy, payment |
| identity_risk | delegate account, send-on-behalf, admin role |
| knowledge_risk | CRM, email, financial data, private memory |
| externality_risk | SNS, email, external API |
| irreversibility_risk | delete, deploy, payment |
| supply_chain_risk | unreviewed skill, remote skill, version drift |
| anomaly_risk | cost spike, retry loop, new tool, off-hours activity |
| sandbox_reduction | sandbox enabled, path restrictions, network disabled |
| approval_reduction | human approval, rollback plan |

## Redaction Policy

Raw payloads must pass through redaction before display.

Redact:

- API keys
- tokens
- passwords
- OAuth credentials
- private keys
- phone numbers when not needed
- emails when not needed
- financial identifiers
- raw personal data
- internal chain-of-thought or reasoning traces

Display alternatives:

- summaries
- hashes
- field names
- size and timestamp
- redacted snippets
- evidence reference

P0 raw policy:

```text
raw transcript: hidden
raw tool args: hidden
raw tool output: hidden
raw credentials/auth profiles: never open
raw evidence open: disabled by default
redacted preview: allowed
```

If `redaction_status = failed`, then:

```text
UI display: blocked
export: blocked
admin override: blocked by default
```

Raw evidence requests require a reason:

```json
{
  "reason": "investigating high-risk host shell exec",
  "case_ref": "incident_123",
  "requested_scope": "redacted_only"
}
```

## Audit Trail

Audit entries are append-only.

Audit every:

- raw evidence access
- approval decision
- policy change
- pause/deny/escalate command
- redaction override
- export
- skill risk override
- incident closure

Audit fields:

```text
audit_id
actor_type
actor_ref
action
target_ref
before_hash
after_hash
reason
occurred_at
ip_or_local_context
```

## Kill Switches

P0 kill switches may be UI-only commands that call Gateway-supported controls. Do not implement filesystem mutation in P0.

Types:

- pause agent
- pause external sends
- disable high-risk approval route
- deny a pending action
- mark skill quarantined in Control Tower
- open operator runbook

Future:

- Gateway-integrated tool deny
- policy hot reload
- sandbox-only mode
- multi-agent pause by risk class

Do not show "stopped" unless a runtime enforcement result is confirmed. If enforcement is UI-only, label it as such.

## Incident Candidate Rules

Create incident candidate if:

- red/black action attempted
- policy violation
- unapproved external action
- credential-like payload in raw evidence
- skill/config changed before high-risk run
- repeated tool failure
- cost spike
- stuck session
- off-hours autonomous action


---

# 08-ui-specification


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


---

# 09-pm-orchestrator-agent


## Purpose

The PM Orchestrator Agent helps humans manage agent work. It does not hold approval authority.

## Placement

```text
Human Owner / PM
  ↓
PM Orchestrator Agent
  ├─ proposes tasks
  ├─ proposes assignments
  ├─ summarizes progress
  ├─ detects blockers
  └─ creates approval request drafts
```

## Capabilities

Allowed:

- objective decomposition
- task contract drafting
- agent selection proposal
- risk classification proposal
- blocker detection
- work summary
- postmortem draft
- approval card draft
- autonomy recommendation

Forbidden:

- approve actions
- change policy
- install/update skills
- change Gateway auth
- modify credentials
- disable audit
- clear evidence
- elevate itself
- send external messages without human approval

## Task Contract

Every delegated task must have a contract.

```json
{
  "contract_id": "contract_01",
  "task_id": "task_123",
  "created_by": "pm-agent",
  "assigned_to": "research-agent",
  "objective": "競合LPを調査する",
  "scope": "public web only",
  "constraints": [
    "競合5社以上",
    "出典URL必須",
    "価格・CTA・ファーストビューを比較"
  ],
  "allowed_tools": ["web_search", "browser_read", "file_write"],
  "forbidden_tools": ["email_send", "external_post", "host_shell_exec"],
  "risk_tier": "yellow",
  "budget": {
    "max_minutes": 30,
    "max_cost_usd": 1.0,
    "max_tool_calls": 30
  },
  "expected_artifacts": [
    "competitor_research.md",
    "source_list.json"
  ],
  "acceptance_criteria": [
    "5 competitors compared",
    "source URLs included",
    "PM summary included"
  ],
  "approval_gates": [
    "external_send",
    "skill_install",
    "host_shell_exec"
  ],
  "stop_conditions": [
    "budget_exceeded",
    "policy_warning",
    "no_sources_found"
  ]
}
```

Task Contract must persist as `task_contract` and connect to `handoff`.

```text
objective -> task_contract -> handoff -> child task/run -> artifacts
```

PM Agent output is a proposal until a human/operator or policy process accepts it.

## PM Brief Format

```text
Objective:
Progress:
Completed:
In Progress:
Blocked:
Risks:
Human Decisions Needed:
Recommended Next Actions:
Evidence:
```

## Assignment Proposal

```json
{
  "proposal_id": "proposal_01",
  "objective_id": "obj_01",
  "candidate_agents": [
    {
      "agent_id": "research-agent",
      "reason": "has web_search skill and low current queue",
      "risk": "low",
      "missing_capabilities": []
    }
  ],
  "recommended_agent_id": "research-agent",
  "requires_human_approval": false
}
```

## Approval Draft

PM Agent may create a draft approval card but cannot decide it.

```json
{
  "approval_draft": {
    "action": "external_email.send",
    "agent_id": "writer-agent",
    "why": "task requires sending final draft to customer",
    "risk_tier": "red",
    "evidence_refs": ["run_123", "artifact_456"],
    "recommended_decision": "ask_human"
  }
}
```

The approval draft must set:

```text
requested_by_actor_id = pm_agent actor
decided_by_actor_id = null
status = draft | pending
```

## Evaluation

Evaluate PM Agent on:

- task decomposition quality
- duplicate work avoidance
- risk classification accuracy
- approval routing precision
- blocker detection recall
- brevity and usefulness of summaries
- false escalation rate

Do not evaluate PM Agent on:

- autonomous completion rate
- number of tasks created
- number of agents used

More tasks is not automatically better.


---

# 10-api-and-storage


## P0 Storage

Use SQLite for local mode.

Database:

```text
~/.oc-control-tower/control_tower.sqlite
```

Raw evidence directory:

```text
~/.oc-control-tower/evidence/
```

Do not store secrets in plaintext. Store redacted payloads and hashes by default.

## P0 Tables

Required tables:

```text
gateways
actors
agents
objectives
identity_snapshots
capability_snapshots
knowledge_snapshots
sessions
tasks
runs
events
model_calls
tool_calls
resources
side_effects
claims
correlation_edges
relationships
task_contracts
handoffs
cron_jobs
cron_runs
heartbeat_ticks
policies
policy_versions
permission_rules
policy_bundles
policy_evals
policy_snapshots
exec_policy_snapshots
policy_decisions
approvals
approval_decision_attempts
artifacts
snapshots
source_records
conflicts
redaction_rules
redaction_results
operator_actions
audit_logs
task_stores
```

## API Shape

All API responses include:

```json
{
  "data": {},
  "meta": {
    "generated_at": "2026-04-25T14:00:00+09:00",
    "source_confidence": "exact",
    "redaction_applied": true,
    "evidence_count": 12,
    "conflict_count": 2,
    "unresolved_count": 1,
    "data_freshness": {
      "gateway_last_seen_at": "2026-04-25T14:00:00+09:00",
      "files_last_indexed_at": "2026-04-25T13:58:00+09:00",
      "otel_last_seen_at": null
    },
    "warnings": []
  }
}
```

## Endpoints

### Health

```text
GET /api/health
GET /api/inventory/report
POST /api/sync
GET /api/sources
GET /api/sources/:source_id/status
GET /api/conflicts
GET /api/conflicts/:conflict_id
GET /api/relationships/unresolved
```

### Agents

```text
GET /api/agents
GET /api/agents/:agent_id
GET /api/agents/:agent_id/sessions
GET /api/agents/:agent_id/snapshots
GET /api/agents/:agent_id/runs
```

### Runs

```text
GET /api/runs
GET /api/runs/:run_id
GET /api/runs/:run_id/events
GET /api/runs/:run_id/evidence
GET /api/runs/:run_id/conflicts
GET /api/runs/:run_id/claims
GET /api/runs/:run_id/correlation-edges
```

### Approvals

```text
GET /api/approvals
GET /api/approvals/:approval_id
POST /api/approvals/:approval_id/decide
GET /api/approvals/:approval_id/attempts
```

Decision body:

```json
{
  "decision": "approve_once",
  "idempotency_key": "approval_123:approve_once:20260425T140000",
  "reason": "reviewed draft and evidence",
  "constraints": {
    "expires_at": "2026-04-25T18:00:00+09:00"
  }
}
```

### Governance

```text
GET /api/governance/matrix
GET /api/governance/skills
GET /api/governance/audit
GET /api/governance/policies
GET /api/governance/policies/:policy_version
POST /api/governance/policies/test
POST /api/governance/pause-agent
POST /api/governance/deny-action
```

### Evidence

```text
GET /api/evidence/:source_record_id
POST /api/evidence/:source_record_id/open-redacted
POST /api/evidence/:source_record_id/request-raw-access
POST /api/evidence/export
GET /api/redaction/rules
GET /api/redaction/results/:source_record_id
```

Raw access request body:

```json
{
  "reason": "investigating high-risk host shell exec",
  "case_ref": "incident_123",
  "requested_scope": "redacted_only"
}
```

Opening raw evidence requires an audit log. P0 should default to redacted preview only.

## Local RBAC

Even in local mode, distinguish:

```text
viewer:
  redacted evidence only
  no decisions
  no raw open
  no approval decision

operator:
  approval decision
  raw evidence request with audit
  evidence export
  Operator Mode mutations where enabled
```

## Team Mode Storage

Use:

- Postgres for relational state
- object storage for raw/redacted payloads
- OpenSearch for audit search
- OTel backend for spans/metrics

## Migration Rules

- All tables include `schema_version`.
- All source records preserve original payload hash.
- Migrations never delete raw evidence automatically.
- Redaction rules are versioned.

## Backend Responsibilities

Backend must:

- own all local file access
- own all Gateway calls
- own all redaction
- own all audit logging
- expose normalized API to UI
- enforce Inspector Mode vs Operator Mode

UI must not:

- read `.openclaw` directly
- hold Gateway token in localStorage
- display raw payloads without backend redaction

Inspector Mode never sends mutating Gateway commands. Operator Mode is required for mutating Gateway calls.

## Suggested P0 Tech Stack

```text
Backend:
  Node.js + TypeScript
  Fastify
  ws for Gateway connection
  better-sqlite3 or sqlite
  zod for schemas

Frontend:
  React + Vite or Next.js
  TanStack Query
  React Flow for graphs later

Telemetry:
  OpenTelemetry SDK optional
```

No dependency on a cloud service for P0.


---

# 11-implementation-plan


## Step 0: Repository Setup

Create a project with:

```text
apps/web
apps/backend
packages/schemas
packages/openclaw-adapter
packages/redaction
packages/correlation
packages/policy
packages/file-indexer
packages/ui
```

For a smaller P0, backend and web can live in one app, but schemas must be separated.

## Step 1: Inventory Validator

Implement CLI:

```text
occt inventory --openclaw-root ~/.openclaw --gateway http://127.0.0.1:18789
```

Outputs:

```text
inventory-report.json
inventory-report.md
```

Checks:

- Gateway reachable
- OpenClaw version
- protocol methods
- configured agents
- disk agent dirs
- stale dirs
- sessions indexes
- JSONL files
- task DB
- cron jobs/runs
- approval files
- memory DB files
- logs
- OTel config

Acceptance:

- produces report without Gateway
- produces richer report with Gateway
- no secrets displayed

## Step 2: Source Record Store

Implement:

- `source_records` table
- payload hashing
- source refs
- parse error storage
- redaction status
- retention class

Acceptance:

- every adapter writes source records
- source record count is visible in `/health`

## Step 3: Minimum Redaction Layer

Implement before broad ingestion:

- redaction rules table
- redaction result table
- credential detector
- structured field redaction
- pattern redaction
- redacted preview API
- redaction failure blocks display

Acceptance:

- source records can be redacted before UI display
- credentials/auth profile paths are hash-only
- failed redaction blocks display/export

## Step 4: Evidence API And Audit Skeleton

Implement:

- evidence refs
- redacted open endpoint
- raw access request endpoint
- audit log table
- operator_action table
- viewer/operator local roles

Acceptance:

- redacted evidence access works
- raw access requires reason
- audit is written for evidence access

## Step 5: Agent Registry

Implement:

- Gateway agent collection
- config agent collection
- disk agent collection
- reconciliation
- stale classification
- `/api/agents`
- `/agents` UI

Acceptance:

- shows active and stale agents separately
- shows configured vs on-disk conflicts
- shows workspace/agentDir without secrets
- shows configured/effective/observed capability split

## Step 6: Snapshotter

Implement snapshots for:

- config
- workspace bootstrap files
- skill inventory
- memory metadata
- policy/approval settings

Acceptance:

- hash changes are detected
- snapshots are immutable
- no raw secrets displayed
- policy snapshot is captured

## Step 7: Session And Run Ingestion

Implement:

- `sessions.json` parser
- JSONL parser
- task DB parser
- cron parser
- OTel optional parser
- File Safety Rules
- task_store abstraction

Acceptance:

- parsed sessions link to agents
- missing JSONL marked as conflict
- stale running task rows detected when possible
- SQLite opened read-only
- JSONL parse failures become source records

## Step 8: Correlation Layer

Implement strong/medium/weak correlation.

Acceptance:

- explicit IDs produce exact links
- heuristic links are labeled inferred
- unresolved events visible
- every relationship created by the correlator writes `correlation_edge`
- superseded inferred links remain auditable

## Step 9: Claim Model

Implement:

- claim table
- claim generation from canonical events
- claim evidence refs
- conflict evidence refs

Acceptance:

- UI can display claims instead of raw source records
- every visible claim has supporting evidence

## Step 10: Run Inspector

Implement:

- run summary
- why this happened section
- causality section
- event timeline
- policy section
- tool/model section
- resource touched section
- side effects section
- artifact section
- evidence refs
- conflict panel

Acceptance:

- every timeline event has evidence
- raw payload hidden by default

## Step 11: P0 Policy Engine

Implement:

- YAML policy bundle
- deterministic evaluator
- policy fixtures
- policy_eval table
- permission_rule table
- fail-closed unknown privileged actions

Acceptance:

- credential-like action blocked
- unknown side-effect action requires approval
- policy version is stored on each eval/decision

## Step 12: Approval Inbox

Implement:

- approval source ingestion
- approval cards
- decision endpoint
- Gateway command wrapper where supported
- approval_decision_attempt
- idempotency key handling

Acceptance:

- no bulk approve
- every decision writes audit
- every card links to run/evidence
- double-click/retry does not double-apply silently

## Step 13: Governance Matrix

Implement:

- action-level permission matrix
- skill risk table
- sandbox status
- Gateway exposure
- kill switch stubs
- enforcement capability display

Acceptance:

- governance visible per agent and globally
- high-risk actions visible in `/health`
- UI distinguishes runtime enforcement from UI-only warning

## Step 14: Work Graph

Implement after correlation is stable.

Acceptance:

- objective/task/run/artifact graph can be rendered
- handoffs represented as first-class objects and graph edges
- blockers are explicit nodes

## Step 15: PM Orchestrator

Implement read-only first.

Acceptance:

- PM Agent can draft task contracts
- PM Agent cannot decide approvals
- PM outputs are validated against schema

## Definition Of Done

For every feature:

- has schema
- has source evidence
- has conflict behavior
- has redaction behavior
- has tests
- has UI empty state
- has failure state
- has audit rule if privileged


---

# 12-operations-and-testing


## Local Development

Default local mode:

```text
Gateway: http://127.0.0.1:18789
OpenClaw root: ~/.openclaw
Control Tower backend: http://127.0.0.1:19789
Control Tower UI: http://127.0.0.1:19790
Storage: ~/.oc-control-tower/control_tower.sqlite
Evidence: ~/.oc-control-tower/evidence
```

## Safety Defaults

- bind localhost
- no remote access by default
- no raw transcript display by default
- no filesystem writes to `.openclaw`
- no mutating Gateway commands in Inspector Mode
- no bulk approval
- no PM Agent approval authority
- no credential display
- redaction failure blocks display/export

## Test Fixtures

Create fixture sets:

```text
fixtures/
  single-agent-basic/
  multi-agent-active/
  stale-agent-dir/
  missing-session-jsonl/
  stale-running-task/
  cron-with-task/
  heartbeat-no-task/
  pending-exec-approval/
  skill-change-before-run/
  redaction-secrets/
  redaction-failure/
  symlink-escape/
  huge-file-hash-only/
  malformed-jsonl/
  sqlite-readonly/
  otel-spans-only/
  gateway-down-files-only/
  policy-unknown-side-effect/
  approval-idempotency/
  inferred-correlation/
  conflicting-correlation/
  objective-handoff/
```

## Test Types

### Unit Tests

- schema validation
- path normalization
- redaction patterns
- hash generation
- risk scoring
- event normalization
- correlation rules
- policy evaluation
- state machine transitions
- evidence retention classes

### Integration Tests

- Gateway adapter mocked
- file adapter against fixtures
- SQLite parser against fixture DB
- OTel parser against fixture spans
- API returns normalized objects
- correlation_edges are written for derived/inferred links
- claims link to evidence correctly

### UI Tests

- health page renders warnings
- agents page separates stale agents
- run page hides raw transcript
- approval page blocks bulk approve
- governance page shows permission matrix

### Security Tests

- credentials are not rendered
- raw payload access writes audit log
- PM Agent cannot call approval decision endpoint
- local files are read-only in P0
- redaction is applied before UI response
- symlinks are not followed by default
- canonical path outside root is rejected
- SQLite is opened read-only
- raw access requires reason
- approval idempotency key prevents duplicate application

## Operational Checks

Daily checks:

- Gateway reachable
- last sync successful
- source parse errors count
- unresolved correlation count
- correlation conflict count
- pending approvals age
- high-risk events count
- stale agents count
- evidence store size
- redaction failure count

## Incident Runbook

When high-risk event appears:

1. Open Run Inspector.
2. Check policy decision.
3. Check approval state.
4. Check tool/model calls.
5. Check workspace/skill/config snapshot diff.
6. Check artifact effects.
7. Decide: deny, pause, escalate, or mark expected.
8. Export evidence bundle if needed.
9. Write incident note.

## Backup

Back up:

- Control Tower SQLite
- evidence directory
- exported snapshots

Do not back up raw secrets unnecessarily.

## Observability For Control Tower Itself

Control Tower should emit:

- ingestion duration
- source record count
- parse error count
- correlation unresolved count
- redaction count
- API latency
- approval decision count
- audit log count

## Failure Modes

| Failure | Expected Behavior |
| --- | --- |
| Gateway unreachable | show offline live state, continue file evidence |
| `.openclaw` unreadable | show permission error, no partial secret dumps |
| SQLite locked | retry read, mark source unavailable |
| schema mismatch | preserve raw source, mark parse error |
| OTel unavailable | degrade gracefully |
| approval command fails | keep pending, show error, audit attempt |
| duplicate approval click | one idempotent attempt, show existing result |
| symlink escape | reject and source_record warning |
| malformed JSONL line | line-level parse error, continue file |
| redaction failure | block display/export |

## Release Checklist

- inventory fixture tests pass
- no raw secret in UI snapshot tests
- Gateway-down mode works
- OTel-disabled mode works
- all API endpoints return `meta.warnings`
- all API endpoints return data freshness where applicable
- audit log is append-only
- policy fixtures pass
- file safety fixtures pass
- approval idempotency fixture passes
- README links are valid


---

# 13-references


This document records design references and how they affect the system.

## OpenClaw

### Gateway Protocol

URL: https://docs.openclaw.ai/gateway/protocol

Used for:

- Gateway-first architecture
- agent/session method assumptions
- live state collection
- approval/control surface assumptions

Design impact:

- UI must not read files directly.
- Gateway is the primary live source.
- File sources are evidence/recovery.
- Approval and runtime control methods must be mapped explicitly by feature.
- Unsupported governance actions must be labeled UI-only or unknown.

### Logging And diagnostics-otel

URL: https://docs.openclaw.ai/logging

Used for:

- token/cost/duration metrics
- session state and stuck session events
- model usage spans
- OTLP export assumptions

Design impact:

- canonical schema must support OTel correlation.
- OTel is optional but important.

### Multi-Agent Routing

URL: https://docs.openclaw.ai/concepts/multi-agent

Used for:

- agent workspace/agentDir/session separation
- per-agent skills/auth implications
- stale directory handling

Design impact:

- Agent Registry must distinguish configured vs on-disk agents.
- Cross-agent memory and workspace boundaries must be explicit.

### Agent Workspace

URL: https://docs.openclaw.ai/ja-JP/concepts/agent-workspace

Used for:

- workspace file list
- `AGENTS.md`, `SOUL.md`, `TOOLS.md`, `HEARTBEAT.md`, `MEMORY.md`
- workspace vs private `.openclaw` state boundary

Design impact:

- Snapshotter must hash workspace files.
- Secrets must not be displayed from `.openclaw`.

### Standing Orders

URL: https://docs.openclaw.ai/automation/standing-orders

Used for:

- autonomy model
- scope/trigger/approval gate/escalation structure

Design impact:

- Autonomy Ledger must link actions to standing orders when possible.
- PM Orchestrator must create task contracts with approval gates.

### Heartbeat

URL: https://docs.openclaw.ai/gateway/heartbeat

Used for:

- heartbeat vs cron distinction
- heartbeat as periodic session turn

Design impact:

- Heartbeat must not be modeled as a task run unless evidence exists.

## Observability Standards

### OpenTelemetry GenAI Agent Spans

URL: https://opentelemetry.io/docs/specs/semconv/gen-ai/gen-ai-agent-spans/

Used for:

- agent/tool/model span naming and attributes
- trace/span correlation

Design impact:

- Store canonical schema separately.
- Export/import OTel as interoperability layer.
- Record convention version because GenAI conventions are still evolving.
- Do not assume OTel provides complete OpenClaw tool-level trace reconstruction.

### Langfuse Observability

URL: https://langfuse.com/docs/observability/overview

Used for:

- trace/session/observation concepts
- LLM trace expectations

Design impact:

- Run Inspector must show model calls, tool calls, timing, cost, and evidence.
- Langfuse-style trace is not enough for OpenClaw governance; workspace/policy/skill state must be added.

## Multi-Agent Design

### Anthropic Multi-Agent Research System

URL: https://www.anthropic.com/engineering/multi-agent-research-system

Used for:

- orchestrator-worker pattern
- token cost caution
- parallel breadth-first task fit

Design impact:

- Use PMO-controlled swarm first.
- Avoid fully distributed agent conversations in early versions.
- Require task contracts and acceptance criteria.

### AgentOrchestra

URL: https://arxiv.org/abs/2506.12508

Used for:

- hierarchical multi-agent design
- versioned interfaces and lifecycle tracking
- central planner + specialist agents

Design impact:

- Model handoffs as structured contracts.
- Version agent/tool/environment snapshots.

### Multi-Agent Collaboration Mechanisms Survey

URL: https://arxiv.org/abs/2501.06322

Used for:

- actor/type/structure/strategy/protocol framing

Design impact:

- UI should show coordination protocol, not raw agent chatter.

## Agent Security And Governance

### AgentTrace

URL: https://arxiv.org/abs/2602.10133

Used for:

- structured logs across operational, cognitive, and contextual surfaces

Design impact:

- Evidence must include intent, state, and environment interaction.

### ClawKeeper

URL: https://arxiv.org/abs/2603.24414

Used for:

- skill/plugin/watcher layered safety model

Design impact:

- Governance Bus must be separate from LLM prompt instructions.
- Watcher-like behavior belongs outside PM Agent.

### Governance-Aware Agent Telemetry

URL: https://arxiv.org/abs/2604.05119

Used for:

- observe-but-do-not-act gap
- telemetry connected to enforcement

Design impact:

- Governance is a bus, not a dashboard.
- Policy decision and enforcement state are first-class data.

### AgentSight

URL: https://arxiv.org/abs/2508.02736

Used for:

- semantic gap between high-level agent intent and low-level system actions
- boundary tracing concept

Design impact:

- P0 records file/shell/network effects when OpenClaw evidence exposes them.
- Future P3 may add boundary monitor/eBPF-style integration.


---

# 14-threat-model


## Purpose

This document defines threats against OpenClaw Control Tower and `.openclaw Inspector`.

The system observes and controls privileged agents. It therefore becomes part of the security boundary.

## Assets

Control Tower protects:

- Gateway token and pairing state
- normalized event database
- source records
- raw evidence references
- redacted evidence
- audit logs
- approval decisions
- approval idempotency keys
- policy bundles
- policy snapshots
- workspace/config/skill/memory snapshots
- evidence export bundles

## Trust Assumption

Control Tower must not trust content just because it came from OpenClaw.

OpenClaw transcripts, tool outputs, web content, plugin descriptions, workspace markdown, and agent-generated summaries may all contain hostile or misleading content.

## Threats From OpenClaw Inputs

### Prompt Injection From User Or Channel

Risk:

- raw inbound messages may instruct the Inspector UI or PM Agent to misrepresent evidence
- transcript content may include markdown/script-like payloads

Controls:

- treat transcripts as untrusted data
- sanitize markdown
- display as data, not executable UI
- never treat agent-generated summaries as evidence

### Malicious Skill Or Plugin

Risk:

- skill metadata may lie about behavior
- skill content may include shell/network behavior
- plugin-provided descriptions may be prompt-injection payloads

Controls:

- store source/version/hash
- risk-score supply chain separately
- require review for install/update
- show configured/effective/observed capability differences

### Stale Local Files

Risk:

- disk-only agent directories look active
- stale task DB rows show false running tasks

Controls:

- classify stale/unknown explicitly
- prefer Gateway for live state
- preserve conflicts
- never silently merge stale records

### Compromised Workspace Instruction

Risk:

- `AGENTS.md`, `SOUL.md`, `TOOLS.md`, `HEARTBEAT.md`, or `MEMORY.md` changes alter behavior

Controls:

- snapshot hashes
- show diff before/around high-risk runs
- link runs to nearest snapshots

### Credential Leakage Through Logs

Risk:

- transcripts/logs/tool args may contain tokens

Controls:

- redaction before display
- credential paths hash-only
- raw access requires reason and audit
- redaction failure blocks display/export

### Browser Session Abuse

Risk:

- browser automation may carry authenticated context

Controls:

- model browser sessions as resources
- classify as orange/red depending on auth context
- show side effects and externality

### Host Shell Abuse

Risk:

- shell commands can escape workspace and modify host

Controls:

- distinguish sandbox exec from host exec
- model exec policy snapshots
- host exec defaults to approval_required or blocked

### Approval UI Deception

Risk:

- vague approval cards cause humans to approve unknown effects

Controls:

- show before/after
- show expected side effects
- show configured/effective/observed capability
- block red approvals if key correlation is inferred/conflict/unknown

### Correlation Mistake

Risk:

- UI claims the wrong run/session/task relationship

Controls:

- persist correlation_edges
- show confidence per relationship
- allow superseding edges
- preserve old inferred edges

### Operator Over-Approval

Risk:

- repeated clicks or broad approvals cause unintended execution

Controls:

- no bulk approve
- idempotency keys
- constraints schema
- audit each attempt

### PM Agent Overreach

Risk:

- PM Agent tries to approve, change policy, or hide evidence

Controls:

- PM Agent cannot call approval decision endpoints
- PM Agent output is proposal-only
- privileged endpoints require human/operator actor

## Threats Against Control Tower Itself

### Backend Path Traversal

Controls:

- canonical path validation
- configured root allowlist
- symlink not followed by default

### Malicious JSONL Payload

Controls:

- line-level safe parse
- parser errors as source records
- no raw payload in error UI

### Markdown/XSS Rendering

Controls:

- sanitize markdown
- render user/agent content as inert text unless explicitly trusted
- content security policy in web UI

### Gateway Token Leakage

Controls:

- backend-only token storage
- no localStorage token
- redact config/auth material

### Approval Endpoint CSRF Or Misuse

Controls:

- local CSRF protection where browser session exists
- idempotency key
- operator role
- audit before/after command

### Local Network Exposure

Controls:

- localhost bind by default
- explicit external bind warning
- Health page exposure check

### Evidence Bundle Exfiltration

Controls:

- redacted export by default
- export audit
- raw encrypted export opt-in only in future modes

## Security Acceptance Criteria

P0 must pass:

- symlink escape fixture
- malformed JSONL fixture
- redaction secret fixture
- redaction failure fixture
- approval idempotency fixture
- PM Agent endpoint denial fixture
- Gateway-down file-only fixture



---

# 15-trust-boundaries


## Purpose

This document defines what the system trusts, partially trusts, and does not trust.

## Trusted

Trusted components are still audited, but the system may use them as control-plane authorities.

```text
Control Tower backend process
Control Tower SQLite after integrity check
Gateway response after auth/pairing
policy evaluator code
redaction engine code
```

## Partially Trusted

Partially trusted data can inform UI and decisions but needs source confidence, hash, and conflict handling.

```text
.openclaw files
Gateway logs
OTel spans/metrics/logs
workspace files
skills metadata
task stores
cron run files
memory DB metadata
session indexes
```

Rules:

- preserve source references
- store hashes
- mark parse errors
- do not silently overwrite conflicting sources
- do not display sensitive payloads without redaction

## Untrusted

Untrusted content is never evidence by itself.

```text
raw user/channel messages
agent-generated summaries
web content
plugin-provided descriptions
tool output text
LLM output
inferred correlations
raw markdown in workspaces
```

Rules:

- render as inert content
- sanitize before display
- label summaries as summaries
- require evidence refs for claims
- do not approve red actions based only on untrusted content

## Evidence vs Summary

Agent-generated summaries are not evidence.

They are navigation aids to evidence.

```text
summary: "Research Agent found 5 sources"
evidence: source records, URLs, tool call result, artifact hash
```

## Boundary Diagram

```text
Untrusted Inputs
  user/channel messages
  web content
  tool output
  agent summaries
        ↓
Partially Trusted Evidence
  session JSONL
  logs
  OTel
  workspace files
  task stores
        ↓
Trusted Processing
  Control Tower backend
  redaction
  policy evaluator
  correlation engine
        ↓
UI Claims
  claims with confidence
  evidence refs
  conflicts
  redaction state
```

## Boundary Rules

1. UI never reads `.openclaw` directly.
2. UI never receives raw unredacted payload by default.
3. Backend never mutates `.openclaw` in P0.
4. Gateway mutation requires Operator Mode.
5. PM Agent cannot cross into approval authority.
6. Inferred correlation cannot be hidden as fact.
7. Raw evidence access requires reason and audit.

## Approval Trust Rule

Privileged approval is blocked when critical inputs are not trustworthy enough.

```text
red action + inferred critical relationship = cannot approve
red action + conflict = cannot approve
red action + unknown policy = approval_required or blocked
black action = blocked
```



---

# 16-evidence-confidence-ui-rules


## Purpose

This document defines how source confidence and correlation confidence appear in the UI.

## Confidence Levels

```text
exact     explicit ID or direct source event
derived   deterministic join by path/time/id
inferred  heuristic join
conflict  sources disagree
unknown   insufficient evidence
```

## Display Rules

| Confidence | UI Treatment | Approval Impact |
| --- | --- | --- |
| exact | normal display | allowed if policy permits |
| derived | dotted underline + tooltip | allowed for low/medium risk |
| inferred | warning icon + "inferred relation" | cannot approve red action |
| conflict | red conflict badge + source comparison | cannot approve privileged action |
| unknown | gray unknown badge | cannot approve privileged action |

## Relationship-Level Confidence

Confidence must be shown per relationship.

Example:

```text
event -> session: exact
event -> run: inferred
run -> task: derived
approval -> event: exact
```

Do not summarize these into one object-level confidence without detail.

## Claim UI

Every claim must show:

```text
claim text
confidence
confidence reason
evidence count
conflicting evidence count
derived by
redaction status
```

Example:

```text
Claim: Research Agent used web_search.
Confidence: exact
Reason: session.tool event from Gateway subscription
Evidence: src_gateway_event_123
```

## Run Inspector Rules

The Run Inspector must organize data as:

```text
What happened?
Why did it happen?
What did it touch?
What governed it?
What is uncertain?
Raw evidence
```

Uncertainty section must list:

- inferred correlations
- conflicts
- missing source records
- stale source state
- redaction blocks

## Approval UI Rules

Approval cards must include:

```text
before / after
allowed / requested
configured capability / effective capability / observed capability
draft / final action
expected side effect / actual side effect
confidence of critical relationships
```

Approval cannot proceed when:

- policy is unknown for red/black action
- critical correlation is conflict/unknown
- red action relies on inferred relationship
- redaction failed for required evidence
- evidence refs are missing

## Global Header Rules

Every page header shows:

```text
Gateway status
OpenClaw version
Current mode
last sync time
unresolved conflicts count
pending approvals count
high-risk events count
redaction mode
data freshness
```

Data freshness display:

```text
Live state: 10s ago
File evidence: 8m ago
OTel: unavailable
Correlation: partial
```



---

# 17-product-thesis-v2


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


---

# 17a-tldr


## Thesis

v2 is not a dashboard. Founder HQ for a mixed human + AI org.
PM agent is chief of staff: triages everything, surfaces only what needs the founder.
One chat surface; all agent work underneath.

## 4 Screens

- `/home` — Morning brief. What changed. What needs you. Max 7 lines.
- `/inbox` — Human-required: approvals, decisions, escalations. Act or dismiss.
- `/work` — Mission + task tree. Progress and ownership. No raw logs.
- `/pm` — Chat with PM agent. Redirect, reprioritize, cancel, ask.

## PM Agent's Job

- observe — reads tasks, sessions, approval queue, confidence layers
- classify — auto / human_required / deferred
- triage — decides or delegates; escalates only on 7 conditions below
- act — delegate, create inbox item, pause/resume mission

## v1 Inspector UI

Moved to `/advanced/*`. Audit/recovery layer. All 4 screens stay functional.

## Phase Plan

- **A**: 4 founder screens with mock data. v1 migrated to `/advanced/*`. Deploy Vercel.
  PM chat uses `lib/mock-pm-state.ts`. No OpenClaw needed.
- **B**: `founder-pm` agent live in OpenClaw. Route handlers proxy to gateway when
  `OPENCLAW_GATEWAY_URL` set. Live data for `/inbox` and `/work`. Falls back to mock +
  "PM offline" banner if gateway unreachable. Local-only.

## Decision Policy (escalation)

PM asks the human only when:

1. Irreversible external side-effect (deploy, send, delete, charge)
2. Confidence is `conflict` or `unknown` on any relevant artifact
3. Risk tier is `critical` on any task in the path
4. PM attempted same task 2+ times without success
5. Action requires credentials the PM does not hold
6. Sub-agent refuses or returns unhandled error
7. Founder has set a manual hold on the mission or task

If none match, PM decides or delegates. No asking the human as a shortcut.
