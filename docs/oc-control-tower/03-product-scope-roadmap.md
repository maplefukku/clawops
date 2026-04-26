# 03 Product Scope And Roadmap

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
