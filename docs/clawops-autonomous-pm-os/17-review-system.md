# 17 Review System

## Purpose

Task を回すだけではプロジェクト運営ではありません。

ClawOps は Task 実行後に必ず成果物をレビューし、必要なら差し戻し、再アサイン、再計画、または人間エスカレーションを行います。

## Review Principle

```text
No task is done until reviewed against its contract.
```

Assignment が `submitted` になっても、Goal の進捗としては完了ではありません。Review Contract を通過して初めて `done` になります。

## Review Layers

### Automated Review

機械的に判定できるもの。

Examples:

- tests pass
- lint pass
- Lighthouse threshold
- link check
- schema validation
- required files exist

### PM Review

PM が Task Contract に照らして判断するもの。

Examples:

- scope satisfied
- acceptance criteria met
- evidence sufficient
- unknowns documented
- deliverable is usable by next task

### Peer Agent Review

別 agent にレビューさせる。

Examples:

- dev agent output reviewed by QA agent
- writer output reviewed by editor agent
- research output reviewed by analyst agent

### Human Review

人間しか判断できないもの。

Examples:

- product direction
- brand taste
- legal risk
- final publish approval
- customer-facing wording

## Review Contract

Task Contract 作成時に Review Contract も作ります。

```json
{
  "review_contract_id": "rc_001",
  "task_contract_id": "tc_lp_copy",
  "review_type": "pm_review",
  "reviewer": {
    "type": "agent",
    "id": "founder-pm"
  },
  "criteria": [
    {
      "id": "hero_clear",
      "description": "Hero copy clearly states product value",
      "required": true
    },
    {
      "id": "cta_present",
      "description": "Primary CTA is present above fold",
      "required": true
    }
  ],
  "evidence_required": [
    "copy_draft",
    "pm_summary"
  ],
  "max_revision_count": 2,
  "escalate_if_failed_after": 2
}
```

## Review Result

```json
{
  "review_result_id": "rr_001",
  "review_contract_id": "rc_001",
  "assignment_id": "as_writer_001",
  "deliverable_id": "deliv_copy_001",
  "result": "needs_revision",
  "summary": "CTA はあるが、価値訴求が抽象的で LP のファーストビューとして弱い。",
  "passed_criteria": ["cta_present"],
  "failed_criteria": ["hero_clear"],
  "revision_request": "Hero copy を具体的なユーザー成果に寄せて3案出す。",
  "confidence": "derived",
  "evidence_refs": ["ev_copy_draft_001"]
}
```

## Review State Machine

```mermaid
stateDiagram-v2
  [*] --> Submitted
  Submitted --> AutomatedReview
  AutomatedReview --> PMReview: automated pass
  AutomatedReview --> NeedsRevision: automated fail
  PMReview --> PeerReview: peer required
  PMReview --> HumanReview: human required
  PMReview --> Accepted: pass
  PMReview --> NeedsRevision: fail but fixable
  PMReview --> Rejected: fail not useful
  PeerReview --> Accepted: pass
  PeerReview --> NeedsRevision: fail
  HumanReview --> Accepted: approved
  HumanReview --> NeedsRevision: changes requested
  NeedsRevision --> Resubmitted
  Resubmitted --> AutomatedReview
  Rejected --> Reassign
  Accepted --> [*]
```

## Review Outcomes

```text
accepted
needs_revision
rejected
requires_peer_review
requires_human_review
blocked_by_policy
escalated
```

## Revision Policy

Default:

```text
max_revision_count = 2
```

After max revisions:

- PM can reassign
- PM can split task
- PM can ask human for decision
- PM can lower scope only with approval if Goal quality changes

## Review Assignment

Review itself can be an Assignment.

Example:

```text
Task: Implement landing page
Assignee: clawops-dev
Review Contract:
  automated: tests + Lighthouse
  peer: clawops-qa
  human: founder for final publish approval
```

## Quality Gate Integration

Quality gates are review checks with structured results.

```json
{
  "quality_gate_id": "qg_mobile",
  "name": "Mobile responsive",
  "method": "browser viewport check",
  "required": true,
  "result": "pass",
  "evidence_refs": ["ev_screenshot_mobile"]
}
```

## Review Evidence

Review must attach evidence.

Evidence types:

- deliverable artifact
- test output
- screenshot
- source URL
- diff summary
- run summary
- checklist result
- human comment

Review without evidence can be saved as draft but cannot accept a Deliverable.

## Human Review Escalation

PM escalates review to human when:

- review criterion is subjective and high impact
- brand/product direction is involved
- legal/compliance risk exists
- final customer-facing publication
- PM confidence is conflict/unknown
- repeated revisions failed
- exception to quality bar is requested

## Review UI

In primary UI, review display should be concise.

Task detail:

```text
Review: needs revision
Failed: hero_clear
PM request: Hero copyを具体化して3案出す
Evidence: 2
```

Inbox review card:

```text
Review required: Final LP copy
Why you: brand/product judgment
PM recommendation: approve option B
Evidence: copy draft, competitor comparison
```

Advanced UI can show full review trace.

## Review Metrics

Track:

- first-pass acceptance rate
- revision count
- reviewer overturn rate
- PM false accept rate
- PM false reject rate
- quality gate failure rate
- human review latency

## Anti-Patterns

Do not:

- mark assignment done immediately after submission
- accept deliverables without criteria
- use PM vibes as review evidence
- make humans review everything
- skip review to meet deadline without explicit quality exception

## Acceptance Criteria

- Every Task Contract can create a Review Contract.
- Submitted Assignment becomes `under_review`, not `done`.
- Review can accept, reject, request revision, or escalate.
- Review attaches evidence.
- Failed review can trigger reassignment or replanning.
- Human review is required for subjective high-impact decisions.
