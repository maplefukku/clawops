# 06 Ingestion And Correlation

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
