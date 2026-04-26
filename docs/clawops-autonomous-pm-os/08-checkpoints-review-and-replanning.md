# 08 Checkpoints Review And Replanning

## Purpose

自律 PM はタスクを投げるだけでは不十分です。

Checkpoint によって進捗、品質、期限、リスクを定期的に評価し、必要なら再計画します。

## Checkpoint Types

### Plan Review

Mission plan が Goal と Constraints に合っているかを見る。

### Progress Review

Assignment が予定通り進んでいるかを見る。

### Artifact Review

提出物が Task Contract の acceptance criteria を満たすかを見る。

### Quality Gate

Goal の quality criteria を満たすかを見る。

### Risk Review

予算、期限、権限、外部影響、信頼度に問題がないかを見る。

### Deadline Review

残り時間と作業量を比較し、完了見込みを更新する。

### Completion Review

Goal を完了してよいか、Deliverable と Evidence が揃っているかを見る。

## Checkpoint Schema

```json
{
  "checkpoint_id": "cp_001",
  "goal_id": "goal_lp_v1",
  "mission_id": "mission_implementation",
  "task_contract_id": "tc_build_lp",
  "checkpoint_type": "progress_review",
  "scheduled_at": "2026-05-01T09:00:00+09:00",
  "status": "pending",
  "evaluation_rules": [
    "assignment has progress within last 24h",
    "no high-risk blocker",
    "deadline projection remains green"
  ]
}
```

## PM Evaluation Output

```json
{
  "checkpoint_id": "cp_001",
  "status": "completed",
  "evaluation_summary": "実装は予定通り。フォーム連携だけ未確認。",
  "health": "yellow",
  "findings": [
    {
      "severity": "medium",
      "summary": "フォーム送信先が未確定",
      "action": "create_decision"
    }
  ],
  "next_action": "create Inbox decision for form destination",
  "evidence_refs": ["ev_run_001", "ev_artifact_002"]
}
```

## Progress Health

```text
green   on track
yellow  attention needed but PM can handle
orange  at risk, PM replanning
red     human decision or approval needed
black   blocked by policy or unsafe state
```

## Replanning Triggers

PM must consider replanning when:

- deadline projection turns orange/red
- checkpoint overdue
- assignment failed
- assignment blocked
- task retry count >= 2
- quality gate failed
- deliverable rejected
- participant unavailable
- new constraint added
- human changes scope
- cost projection exceeds budget
- required capability missing

## Replan Types

### Local Replan

Same Mission, same Goal. PM changes task order, assignee, or scope detail.

Human approval usually not required.

### Mission Replan

Mission structure changes.

Human approval required if scope, deadline, budget, or quality bar changes materially.

### Goal Replan

Goal outcome, success criteria, or deadline changes.

Human approval required.

## Replan Proposal

```json
{
  "replan_id": "rp_001",
  "goal_id": "goal_lp_v1",
  "scope": "mission",
  "reason": "designer unavailable this week",
  "old_plan_summary": "Design mockup before implementation",
  "new_plan_summary": "Use existing visual system and run design review after first implementation",
  "impact": {
    "deadline": "no change",
    "quality": "minor risk",
    "budget": "no change"
  },
  "human_approval_required": false,
  "evidence_refs": ["ev_participant_availability_001"]
}
```

## Review Protocol

PM review must answer:

1. Was the assigned scope completed?
2. Are expected artifacts present?
3. Are acceptance criteria satisfied?
4. Are evidence refs sufficient?
5. Are unknowns explicitly marked?
6. Is human decision needed?
7. What should happen next?

## Quality Gate Protocol

A quality gate has:

- criteria
- measurement method
- required threshold
- evidence source
- pass/fail result
- reviewer

Example:

```json
{
  "quality_gate_id": "qg_lighthouse",
  "goal_id": "goal_lp_v1",
  "name": "Lighthouse score",
  "threshold": ">= 90",
  "measurement_method": "automated browser audit",
  "result": "fail",
  "actual": 86,
  "next_action": "create performance fix task"
}
```

## Completion Criteria

Goal can be completed only when:

- all required Missions are done
- required Deliverables are accepted
- required human approvals are resolved
- quality gates pass or have explicit exception decisions
- no red/black blockers remain
- completion report is generated

## Completion Report

```text
Goal:
Final status:
Completed at:
Deliverables:
Quality results:
Human decisions:
Approvals:
Known exceptions:
Evidence:
Recommended follow-up:
```

## Acceptance Criteria

- Every active Goal has at least one next checkpoint.
- PM can identify stale assignments.
- PM can generate replan proposals.
- High-impact replans create human Decision items.
- Goal completion requires accepted Deliverables and quality gate status.
