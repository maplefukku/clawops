# 12 Operations And Testing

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
