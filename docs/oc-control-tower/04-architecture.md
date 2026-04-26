# 04 Architecture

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
