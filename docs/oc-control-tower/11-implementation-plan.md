# 11 Implementation Plan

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
