# 09 PM Orchestrator Agent

## Purpose

The PM Orchestrator Agent helps humans manage agent work. It does not hold approval authority.

## Placement

```text
Human Owner / PM
  ↓
PM Orchestrator Agent
  ├─ proposes tasks
  ├─ proposes assignments
  ├─ summarizes progress
  ├─ detects blockers
  └─ creates approval request drafts
```

## Capabilities

Allowed:

- objective decomposition
- task contract drafting
- agent selection proposal
- risk classification proposal
- blocker detection
- work summary
- postmortem draft
- approval card draft
- autonomy recommendation

Forbidden:

- approve actions
- change policy
- install/update skills
- change Gateway auth
- modify credentials
- disable audit
- clear evidence
- elevate itself
- send external messages without human approval

## Task Contract

Every delegated task must have a contract.

```json
{
  "contract_id": "contract_01",
  "task_id": "task_123",
  "created_by": "pm-agent",
  "assigned_to": "research-agent",
  "objective": "競合LPを調査する",
  "scope": "public web only",
  "constraints": [
    "競合5社以上",
    "出典URL必須",
    "価格・CTA・ファーストビューを比較"
  ],
  "allowed_tools": ["web_search", "browser_read", "file_write"],
  "forbidden_tools": ["email_send", "external_post", "host_shell_exec"],
  "risk_tier": "yellow",
  "budget": {
    "max_minutes": 30,
    "max_cost_usd": 1.0,
    "max_tool_calls": 30
  },
  "expected_artifacts": [
    "competitor_research.md",
    "source_list.json"
  ],
  "acceptance_criteria": [
    "5 competitors compared",
    "source URLs included",
    "PM summary included"
  ],
  "approval_gates": [
    "external_send",
    "skill_install",
    "host_shell_exec"
  ],
  "stop_conditions": [
    "budget_exceeded",
    "policy_warning",
    "no_sources_found"
  ]
}
```

Task Contract must persist as `task_contract` and connect to `handoff`.

```text
objective -> task_contract -> handoff -> child task/run -> artifacts
```

PM Agent output is a proposal until a human/operator or policy process accepts it.

## PM Brief Format

```text
Objective:
Progress:
Completed:
In Progress:
Blocked:
Risks:
Human Decisions Needed:
Recommended Next Actions:
Evidence:
```

## Assignment Proposal

```json
{
  "proposal_id": "proposal_01",
  "objective_id": "obj_01",
  "candidate_agents": [
    {
      "agent_id": "research-agent",
      "reason": "has web_search skill and low current queue",
      "risk": "low",
      "missing_capabilities": []
    }
  ],
  "recommended_agent_id": "research-agent",
  "requires_human_approval": false
}
```

## Approval Draft

PM Agent may create a draft approval card but cannot decide it.

```json
{
  "approval_draft": {
    "action": "external_email.send",
    "agent_id": "writer-agent",
    "why": "task requires sending final draft to customer",
    "risk_tier": "red",
    "evidence_refs": ["run_123", "artifact_456"],
    "recommended_decision": "ask_human"
  }
}
```

The approval draft must set:

```text
requested_by_actor_id = pm_agent actor
decided_by_actor_id = null
status = draft | pending
```

## Evaluation

Evaluate PM Agent on:

- task decomposition quality
- duplicate work avoidance
- risk classification accuracy
- approval routing precision
- blocker detection recall
- brevity and usefulness of summaries
- false escalation rate

Do not evaluate PM Agent on:

- autonomous completion rate
- number of tasks created
- number of agents used

More tasks is not automatically better.
