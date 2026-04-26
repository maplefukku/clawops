# 00 Strategy

## Strategic Position

The product is not a log viewer, not a chat UI, and not a generic BI dashboard. It is an AgentOps control plane for OpenClaw.

The first version must solve a harder and less glamorous problem: reconstructing reality. If the system cannot answer who acted, why, under which authority, with what evidence, and with what effect, every higher-level dashboard is only decoration.

## Product Thesis

OpenClaw agents should be treated as privileged digital workers. They have identities, workspaces, sessions, skills, tools, memory, credentials, channels, and autonomous triggers. A usable management system must therefore expose:

- inventory
- authority
- work
- evidence
- risk
- approvals
- side effects
- accountability

## Target Users

| User | Primary Question | First Needed View |
| --- | --- | --- |
| Owner / operator | What is running and what can it do? | Agent Registry |
| PM / manager | What work is moving and what is blocked? | Work Graph |
| Developer | Why did this run behave this way? | Run Inspector |
| Security / audit | Who authorized this and what was affected? | Governance / Evidence |
| Executive | What outcomes, risks, and decisions matter? | Executive Brief |

## Strategic Sequence

Do not build role dashboards first. Build evidence, correlation, and governance first.

```text
Evidence -> Correlation -> Governance -> Work Graph -> PM Orchestration -> Executive Lens
```

## Differentiation

Control Tower is not competing with Langfuse, Grafana, or OpenClaw Control UI directly.

| Existing Tool | Strong At | Missing For This Product |
| --- | --- | --- |
| OpenClaw Control UI | Gateway operations, chat, sessions | Organization-level governance and work graph |
| Langfuse / Phoenix | LLM traces and evals | OpenClaw-specific workspace, standing orders, skills, approvals |
| Grafana / OTel | Metrics, logs, spans | Agent accountability and business semantics |
| Kanban tools | Human task cards | Run/session/tool/policy/artifact causality |
| Enterprise agent platforms | Central governance | Local-first OpenClaw-specific inspection |

## Success Criteria

P0 is successful when an operator can answer:

1. Which agents are configured?
2. Which on-disk agent directories are stale or unmanaged?
3. Which sessions and runs exist per agent?
4. Which tools and skills are configured vs effective?
5. Which approvals are pending or recently resolved?
6. Which actions were autonomous via cron or heartbeat?
7. Which raw evidence supports every UI claim?
8. Which items are risky enough to pause or review?
9. Which relationships are exact, derived, inferred, conflicted, or unknown?
10. Which policy version produced each decision?
11. Which actions are only UI warnings vs runtime-enforceable controls?

## Anti-Goals

- Do not build a beautiful executive dashboard first.
- Do not show raw logs as the main user experience.
- Do not treat `runs.sqlite` as the single source of truth.
- Do not allow PM Agent to approve privileged actions.
- Do not expose raw transcripts without redaction and audit.
- Do not create a fully distributed agent swarm before correlation and governance exist.
- Do not hide inferred correlation behind confident UI labels.
- Do not claim runtime enforcement when only UI warning exists.
- Do not treat workspace paths as sandbox evidence.

## Strategic Bet

The durable asset is not the UI. The durable asset is the normalized AgentOps ledger.

Once the ledger is correct, multiple lenses can be built on top:

- operator lens
- PM lens
- executive lens
- developer lens
- audit lens
- incident lens
