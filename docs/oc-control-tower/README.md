# OpenClaw Control Tower Design

This directory defines the system design for OpenClaw Control Tower.

The final product is an AgentOps control plane for OpenClaw-based agent organizations. The first deliverable is smaller and stricter: `.openclaw Inspector`, a local-first inspection and normalization layer that can reconstruct who acted, why, under which permissions, with which evidence, and with what operational effect.

## Reading Order

Read these documents in order. Each file is written so a separate engineer can implement that slice without inventing hidden assumptions.

0. [All-In-One Design](./OPENCLAW-CONTROL-TOWER-ALL-IN-ONE.md)
1. [00 Strategy](./00-strategy.md)
2. [01 System Definition](./01-system-definition.md)
3. [02 OpenClaw Foundation](./02-openclaw-foundation.md)
4. [03 Product Scope And Roadmap](./03-product-scope-roadmap.md)
5. [04 Architecture](./04-architecture.md)
6. [05 Data Model](./05-data-model.md)
7. [06 Ingestion And Correlation](./06-ingestion-correlation.md)
8. [07 Governance And Security](./07-governance-security.md)
9. [08 UI Specification](./08-ui-specification.md)
10. [09 PM Orchestrator Agent](./09-pm-orchestrator-agent.md)
11. [10 API And Storage](./10-api-and-storage.md)
12. [11 Implementation Plan](./11-implementation-plan.md)
13. [12 Operations And Testing](./12-operations-and-testing.md)
14. [13 References](./13-references.md)
15. [14 Threat Model](./14-threat-model.md)
16. [15 Trust Boundaries](./15-trust-boundaries.md)
17. [16 Evidence Confidence UI Rules](./16-evidence-confidence-ui-rules.md)
18. [17 Product Thesis v2](./17-product-thesis-v2.md)
19. [17a TL;DR](./17a-tldr.md)

## Build Single Markdown

Run this script to regenerate the all-in-one Markdown file:

```bash
./scripts/build-all-in-one.sh
```

Output:

- [OPENCLAW-CONTROL-TOWER-ALL-IN-ONE.md](./OPENCLAW-CONTROL-TOWER-ALL-IN-ONE.md)

## One-Sentence Definition

OpenClaw Control Tower turns Gateway state, `.openclaw` files, sessions, telemetry, approvals, workspace snapshots, and policy decisions into a normalized AgentOps ledger for inspecting, governing, and eventually orchestrating OpenClaw agent organizations.

## Non-Negotiable Decisions

- Gateway is the primary live source.
- Local files are read-only evidence and recovery sources.
- `runs.sqlite` is never the only source of truth.
- Agent Registry and Correlation Layer come before dashboards.
- Governance is not only a screen; it is a bus capable of pausing, denying, escalating, and auditing.
- PM Orchestrator Agent proposes and summarizes; it does not approve privileged actions.
- Raw transcripts and raw tool payloads are hidden by default and always pass through redaction.
- Correlations are first-class `correlation_edge` records with confidence, method, algorithm version, and evidence.
- Unknown privileged actions fail closed.
- Every derived UI object must link back to evidence.

## Build Order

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

## Terms

- `.openclaw Inspector`: P0 local-first tool for inventory, correlation, evidence, and governance visibility.
- Control Tower: final product that includes management, orchestration, and executive views.
- Run Inspector: deterministic reconstruction of a run. Replay is optional and only available when snapshots are complete.
- Governance Bus: policy-aware path that can observe, detect, recommend, pause, deny, escalate, and audit.
- Work Graph: objective/task/run/event/artifact relationship graph. Kanban is only a view over this graph.
