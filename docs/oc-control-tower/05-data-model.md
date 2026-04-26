# 05 Data Model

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
