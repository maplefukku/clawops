# 07 Task Contracts And Assignments

## Purpose

PM は「お願い」ではなく Task Contract を作ってからアサインします。

Task Contract は、AI と人間の両方に対して、期待成果・制約・権限・完了条件を明確にする単位です。

## Task Contract Rules

1. Assignment の前に必ず Task Contract が存在する。
2. Task Contract は Goal と Mission に紐づく。
3. 期待成果物と acceptance criteria を持つ。
4. allowed tools と forbidden tools を持つ。
5. approval gates と stop conditions を持つ。
6. risk tier を持つ。
7. Evidence refs を持てる。

## Task Contract Schema

```json
{
  "task_contract_id": "tc_001",
  "goal_id": "goal_lp_v1",
  "mission_id": "mission_competitor_research",
  "title": "競合LPを調査する",
  "objective": "競合5社のLP構成、CTA、価格訴求、ファーストビューを比較する",
  "scope": {
    "included": [
      "public web research",
      "competitor screenshots",
      "pricing and CTA comparison"
    ],
    "excluded": [
      "account login",
      "paid reports",
      "external outreach"
    ]
  },
  "constraints": [
    "出典URL必須",
    "競合5社以上",
    "推測と事実を分ける"
  ],
  "allowed_tools": [
    "web_search",
    "browser_read",
    "workspace_file_write"
  ],
  "forbidden_tools": [
    "email_send",
    "external_post",
    "paid_api",
    "credential_request"
  ],
  "risk_tier": "yellow",
  "budget": {
    "max_minutes": 45,
    "max_cost_usd": 2.0,
    "max_tool_calls": 40
  },
  "expected_artifacts": [
    "competitor_research.md",
    "source_list.json"
  ],
  "acceptance_criteria": [
    "5 competitors compared",
    "source URLs included",
    "PM-ready summary included",
    "unknowns are explicitly marked"
  ],
  "approval_gates": [
    "external_send",
    "paid_data_access"
  ],
  "stop_conditions": [
    "budget_exceeded",
    "no_sources_found",
    "requires_login",
    "policy_warning"
  ]
}
```

## Assignment Lifecycle

```mermaid
stateDiagram-v2
  [*] --> Proposed
  Proposed --> Assigned
  Assigned --> Accepted
  Accepted --> InProgress
  InProgress --> Submitted
  Submitted --> UnderReview
  UnderReview --> Done: accepted
  UnderReview --> NeedsRevision: revision requested
  NeedsRevision --> InProgress
  InProgress --> Blocked
  Blocked --> InProgress: unblocked
  Blocked --> Reassigned
  InProgress --> Failed
  Failed --> Reassigned
  Reassigned --> Assigned
  Assigned --> Cancelled
  Done --> [*]
  Cancelled --> [*]
```

## Assignment Schema

```json
{
  "assignment_id": "as_001",
  "task_contract_id": "tc_001",
  "assignee_participant_id": "agent_clawops_research",
  "assigned_by_actor_id": "agent_founder_pm",
  "assignment_reason": "web research capability, low queue, no approval-restricted tools needed",
  "status": "assigned",
  "due_at": "2026-04-28T18:00:00+09:00",
  "review_required": true,
  "retry_policy": {
    "max_attempts": 2,
    "on_failure": "escalate_to_pm"
  }
}
```

## Human Assignment

人間への Assignment も Task Contract を持ちます。

例:

```text
Task Contract:
  LPの最終コピーを確認し、採用案を選ぶ

Assignee:
  founder

Acceptance:
  hero copy, CTA, SEO title の承認または修正指示がある

Due:
  2026-04-30 12:00
```

Human Assignment は Inbox item として表示できます。

## AI Assignment

AI への Assignment は Gateway / OpenClaw に dispatch されます。

Dispatch payload:

```json
{
  "agent_id": "clawops-research",
  "task_contract_id": "tc_001",
  "goal_context": {
    "goal_title": "v1 landing page launch",
    "mission_title": "競合調査",
    "quality_criteria": ["source URLs required"]
  },
  "contract": {},
  "callback": {
    "on_progress": "/api/assignments/as_001/progress",
    "on_submit": "/api/assignments/as_001/submit",
    "on_blocked": "/api/assignments/as_001/blocked"
  }
}
```

## Progress Updates

Assignment は軽量な progress update を受け取ります。

```text
progress_update_id
assignment_id
summary
status
percent_estimate
blocked
blocker_reason
evidence_refs
created_at
```

PM は raw log ではなく progress update と evidence を見て判断します。

## Submission

AI または人間が成果物を提出します。

```json
{
  "assignment_id": "as_001",
  "status": "submitted",
  "summary": "競合5社のLP比較を完了しました",
  "deliverables": [
    {
      "title": "competitor_research.md",
      "location_ref": "workspace://goal_lp_v1/research/competitor_research.md"
    }
  ],
  "evidence_refs": ["ev_001", "ev_002"]
}
```

## PM Review

PM は acceptance criteria に照らしてレビューします。

Review result:

```json
{
  "review_id": "rev_001",
  "assignment_id": "as_001",
  "result": "needs_revision",
  "summary": "出典は揃っているが、価格訴求の比較が浅い",
  "failed_criteria": [
    "pricing and CTA comparison"
  ],
  "revision_request": "価格の見せ方と無料トライアル訴求を表に追加する",
  "human_escalation_required": false
}
```

## Stop Conditions

Agent は stop condition に当たったら作業を止め、PM に返します。

Stop conditions:

- budget exceeded
- forbidden tool needed
- approval gate encountered
- no reliable evidence found
- repeated errors
- ambiguity blocks task
- external side effect required
- credential required

## Reassignment

PM は以下で reassignment できます。

- assignee failed
- assignee blocked
- better capability available
- deadline risk
- participant unavailable
- human decision changed scope

Reassignment は元 Assignment を消さず、新 Assignment を作ります。

```text
assignment_1 status = reassigned
assignment_2 supersedes assignment_1
```

## Acceptance Criteria

- Task Contract なしで Assignment を作れない。
- Assignment は Goal / Mission に辿れる。
- AI と人間の Assignment を同じ lifecycle で扱える。
- PM review は acceptance criteria に基づく。
- stop condition は Inbox または PM replan に繋がる。
