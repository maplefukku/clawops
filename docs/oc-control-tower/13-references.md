# 13 References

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
