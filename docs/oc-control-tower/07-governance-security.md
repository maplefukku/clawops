# 07 Governance And Security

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
