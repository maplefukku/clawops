# 10 API And Storage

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
