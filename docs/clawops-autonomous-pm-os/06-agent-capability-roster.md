# 06 Agent Capability Roster

## Purpose

PM が自律的にアサインするには、誰が何をできるかを知る必要があります。

Capability Roster は人間と AI エージェントを同じ参加者モデルで扱います。

## Participant Types

```text
human
ai_agent
external_vendor
system
unknown
```

## Human Participant Profile

```json
{
  "participant_id": "human_founder",
  "participant_type": "human",
  "display_name": "founder",
  "skills": [
    "product_decision",
    "copy_review",
    "final_approval"
  ],
  "availability": {
    "hours_per_week": 5,
    "timezone": "Asia/Tokyo",
    "response_sla_hours": 24
  },
  "approval_authority": [
    "production_deploy",
    "budget_overrun",
    "major_scope_change"
  ],
  "preferences": {
    "interrupt_for": ["critical", "red"],
    "batch_low_priority": true
  }
}
```

## AI Agent Profile

```json
{
  "participant_id": "agent_clawops_dev",
  "participant_type": "ai_agent",
  "agent_id": "clawops-dev",
  "display_name": "Dev Agent",
  "role": "developer",
  "capabilities": [
    "code_generation",
    "refactoring",
    "debugging",
    "test_generation"
  ],
  "limits": {
    "max_parallel_assignments": 2,
    "requires_approval_for": [
      "production_deploy",
      "host_shell_exec",
      "credential_request"
    ]
  },
  "trust": {
    "level": "high",
    "confidence": "observed",
    "evidence_refs": ["run_dev_123", "run_dev_124"]
  }
}
```

## Capability Model

Capability は単なるタグではありません。PM がアサイン判断に使える情報を持ちます。

```text
capability_key
display_name
participant_id
level
confidence
observed_success_count
observed_failure_count
last_verified_at
limitations
requires_tools
requires_approval_for
evidence_refs
```

Capability confidence:

```text
declared    user or config says possible
configured  tools / skills indicate possible
observed    evidence shows it happened
verified    PM or human reviewed successful output
unknown     no reliable basis
```

## Initial AI Agent Roster

### founder-pm

Role:

```text
chief_of_staff / autonomous project manager
```

Capabilities:

- goal understanding
- mission planning
- task contract generation
- assignment
- progress monitoring
- review
- replanning
- decision escalation

Restrictions:

- cannot approve privileged actions
- cannot change policy
- cannot access credentials
- cannot deploy production without approval

### clawops-research

Capabilities:

- web research
- competitive analysis
- source summarization
- market notes

Default allowed tools:

- web search
- browser read
- file write to workspace

Human approval required:

- external send
- paid data access
- account login

### clawops-writer

Capabilities:

- copywriting
- docs
- editing
- release notes
- PM summary drafting

Human approval required:

- external send
- public publishing

### clawops-design

Capabilities:

- wireframe
- UI critique
- visual direction
- design QA

Human approval required:

- brand guideline changes
- paid asset purchase

### clawops-dev

Capabilities:

- implementation
- refactor
- debugging
- test writing
- PR creation

Human approval required:

- production deploy
- destructive migration
- credential request
- host shell outside sandbox

### clawops-qa

Capabilities:

- acceptance tests
- regression testing
- browser verification
- bug reports
- Lighthouse checks

Human approval required:

- modifying production data
- external account access

### clawops-ops

Capabilities:

- deploy preparation
- environment validation
- monitoring setup
- incident triage

Human approval required:

- production deploy
- scaling cost
- credential access
- delete resource

## Agent Selection Algorithm

PM chooses an assignee with this order:

```text
1. Required capability match
2. Approval boundary compatibility
3. Current availability / queue
4. Historical success for similar tasks
5. Risk tier and trust level
6. Cost and latency
7. Human preference
```

## Assignment Fit Score

```text
fit_score =
  capability_match
  + availability_score
  + trust_score
  + evidence_score
  - risk_penalty
  - approval_penalty
  - overload_penalty
```

Fit score is advisory. PM must include a human-readable reason.

## New Agent Proposal

PM proposes a new agent when:

- no existing participant has required capability
- existing agent has incompatible permissions
- work should be isolated for risk reasons
- parallel work would be blocked by current capacity

Proposal fields:

```text
proposed_agent_id
role
why_needed
capabilities
tools
permissions
risk_tier
human_approval_required
expected_tasks
sunset_condition
```

## Agent Sunset

Temporary agents should have a sunset condition.

Examples:

- after Goal completion
- after Mission completion
- after 7 days inactive
- after human review

PM should not accumulate permanent agents without reason.
