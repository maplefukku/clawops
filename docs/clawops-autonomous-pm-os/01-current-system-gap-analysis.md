# 01 Current System Gap Analysis

## Current System Summary

現行設計は `docs/oc-control-tower/` にまとまっています。中心概念は OpenClaw Runtime の Inspector / Control Tower です。

現行の強み:

- Gateway、Agent、Session、Run、Event、Approval、Evidence を正規化する設計がある
- Evidence、Redaction、Governance、Policy、Correlation の考え方がかなり堅い
- Advanced / Inspector として価値がある
- 既存 frontend には `/home`、`/inbox`、`/work`、`/pm` の Founder HQ 画面がすでに存在する
- `/advanced/*` に Inspector 系画面を分離する流れがすでに始まっている

現行の不足:

- Goal Definition がプロダクトの起点になっていない
- Goal、Constraint、Participant、Capability、Mission、Deliverable がデータモデルの主役ではない
- PM エージェントが「提案と要約」寄りで、プロジェクトを完了まで進める主体として設計されていない
- Task Contract はあるが、Goal から Mission、Assignment、Checkpoint までの運営ループが未完成
- 人間が最初に入力すべき情報と、PM が質問すべき不足要件が明確に UI 化されていない
- Inbox が承認中心で、Decision、Review、Escalation、Human Task を統合する設計が弱い

## Required Pivot

### From Inspector-first

```text
OpenClaw Runtime
  -> source records
  -> normalized runs
  -> evidence
  -> dashboard
```

### To Goal-first

```text
Goal Definition
  -> PM understanding
  -> Mission plan
  -> Task contracts
  -> assignments to humans and agents
  -> checkpoints
  -> decisions / approvals
  -> deliverables
```

## What To Keep

以下は新 ClawOps でも残します。

### Evidence model

PM の判断や成果物レビューには根拠が必要です。現行の Evidence / Claim / Correlation の設計は Advanced だけでなく PM の内部判断にも使います。

### Governance model

本番デプロイ、外部送信、課金、データ削除、権限変更は必ず Policy と Approval に通します。

### Run Inspector

PM が間違ったとき、または高リスク操作を調べるときに必要です。ただし主導線ではありません。

### Agent Registry

PM がアサインするには、AI エージェントの能力、権限、リスク、現在負荷を知る必要があります。

### Confidence model

`exact`、`derived`、`inferred`、`conflict`、`unknown` の区別は、PM の自律判断可否に直接使います。

## What To Demote

以下はメイン体験から Advanced へ下げます。

- `/health`
- `/agents`
- `/runs`
- `/approvals`
- raw logs
- event timeline
- source record detail
- correlation debug
- governance matrix detail

これらは重要ですが、ユーザーが毎朝見るべき画面ではありません。

## What To Add

新しく必要な中核機能:

- `/goals/new` Goal Definition
- `/goals/:id` Goal Command Center
- PM-generated Mission tree
- Participant capacity and availability input
- AI agent capability roster and creation proposal
- Task Contract lifecycle
- Assignment lifecycle
- Checkpoint and PM review loop
- Decision Inbox
- Deliverable readiness and quality gates
- Goal completion report

## Data Model Change

旧中心:

```text
Agent
Session
Task
Run
Event
Approval
Evidence
```

新中心:

```text
Goal
Constraint
Participant
Capability
Mission
Task Contract
Assignment
Checkpoint
Decision
Evidence
Deliverable
```

Run と Agent は消えません。実行レイヤーに下がります。

## UI Change

旧メインナビ:

```text
Health
Agents
Runs
Approvals
Governance
Evidence
```

新メインナビ:

```text
Goals
Inbox
Work
PM
Deliverables
```

Advanced を開いた場合のみ:

```text
Advanced / Health
Advanced / Agents
Advanced / Runs
Advanced / Approvals
Advanced / Evidence
Advanced / Governance
```

## Implementation Consequence

既存 UI を全部捨てる必要はありません。

推奨方針:

1. `frontend/src/types/entities.ts` に Goal 中心の型を追加する。
2. `mock-pm-state.ts` を Goal / Mission / Task Contract 構造に寄せる。
3. `/home` を Goal 未作成時は `/goals/new` へ誘導する。
4. `/work` を Mission tree から Goal command center に拡張する。
5. `/inbox` を Approval-only ではなく Decision Inbox にする。
6. `/advanced/*` は既存資産を維持する。

## Compatibility Rule

新設計は現行設計を否定しません。役割を変えます。

```text
Autonomous PM OS = product experience
Control Tower / Inspector = evidence, audit, recovery, governance substrate
```
