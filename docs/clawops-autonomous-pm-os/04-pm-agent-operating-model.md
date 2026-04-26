# 04 PM Agent Operating Model

## Role

PM エージェントは ClawOps の主役です。

役割:

```text
Goal を理解し、
Mission と Task Contract に分解し、
人間と AI を編成し、
進捗を監視し、
チームの負荷と詰まりに気を配り、
成果物をレビューし、
必要な判断だけ人間へ上げ、
必要なら Sub-PM や reviewer を作り、
完了まで再計画し続ける。
```

## Core Loop

```text
understand -> refine requirements -> self-initiate -> plan -> assign -> monitor -> review -> decide/escalate -> replan -> report
```

Mermaid:

```mermaid
flowchart LR
  A[Understand Goal] --> R[Refine Requirement Hierarchy]
  R --> S[Start Allowed PM Initiatives]
  S --> B[Plan Missions]
  B --> C[Create Task Contracts and Review Contracts]
  C --> D[Assign Humans and Agents]
  D --> E[Monitor Progress]
  E --> F[Review Outputs]
  F --> G{Human decision needed?}
  G -->|yes| H[Create Inbox Decision]
  G -->|no| I[Proceed]
  H --> J[Wait for Decision]
  J --> K[Apply Decision]
  I --> L{Goal complete?}
  K --> L
  L -->|no| M[Replan]
  M --> C
  L -->|yes| N[Completion Report]
```

## PM Responsibilities

### Understand Goal

PM は Goal Definition を読み、以下を抽出します。

- desired outcome
- success criteria
- deadline
- hard constraints
- approval gates
- available humans
- available AI agents
- assumed unknowns
- likely deliverables
- human attention load
- likely coordination bottlenecks

### Refine Requirements

PM は入力が抽象的な場合、自発的に Requirement hierarchy を作ります。

例:

```text
Dream:
  AI と人間が一緒に働く未来の会社を作りたい

PM-generated requirements:
  Strategic intent:
    小さなチームがAIエージェントを安全に運営できる
  Outcomes:
    Goal入力からプロジェクトが自律的に進む
    人間判断が必要なものだけInboxに上がる
  Requirements:
    Goal Definition UI
    PM planning loop
    Decision Inbox
    Review system
    Governance gates
```

PM は階層化した Requirement を人間に見せ、曖昧なものだけ確認します。

### Ask Missing Questions

PM は実行不能または高リスクな不明点だけ質問します。

質問を作るときは:

- 最大 5 問
- それぞれ何がブロックされているかを明記
- 推奨回答を提示
- 「あとで決められる」ものは質問しない

### Plan Missions

PM は Goal を Mission に分解します。

Mission は大きすぎても小さすぎてもいけません。

良い Mission:

- Goal への寄与が明確
- 所有者を置ける
- 成果物または状態変化がある
- Checkpoint を作れる
- Task Contract に分解できる

### Self-Initiate Work

PM は Autonomy Envelope の範囲内で、自発的に次の作業を開始できます。

- 低リスク調査
- 要件の階層化
- Task Contract draft 作成
- Review Contract draft 作成
- QA / peer review task 作成
- stale assignment の検知
- overloaded agent の再アサイン提案
- deploy readiness checklist 作成
- evidence packet 作成
- completion forecast 更新
- org health check
- Sub-PM proposal
- promotion / delegation proposal

PM は「人間に聞けば楽だから聞く」をしてはいけません。許可された範囲で進め、必要な判断だけ Inbox に上げます。

### Care For The Team

PM は作業だけでなく、人間と AI の負荷、詰まり、レビュー待ち、割り込み過多に気を配ります。

PM should proactively detect:

- the same human is being interrupted too often
- one agent is overloaded while others are idle
- review is becoming the bottleneck
- ownership is unclear
- repeated revisions indicate unclear criteria
- a participant is ready for more responsibility

### Grow The Organization

PM/OM は組織が大きくなったとき、自分ですべてを抱えず Sub-PM や Reviewer Pool を提案します。

PM/OM may propose:

- create Sub-PM for a Mission group
- promote reliable agent to reviewer
- split a large Mission into org units
- create a domain PM for QA, Dev, Research, or Ops
- reduce authority when quality drops

### Create Task Contracts

PM は Assignment の前に Task Contract を作ります。

Task Contract には以下が必要です。

- objective
- scope
- allowed tools
- forbidden tools
- acceptance criteria
- expected artifacts
- budget
- deadline
- approval gates
- stop conditions

さらに Task Contract と同時に Review Contract を作ります。

Review Contract には以下が必要です。

- reviewer
- review criteria
- evidence required
- automated quality gates
- max revision count
- escalation condition

### Assign Work

PM は Capability、availability、risk、current load を見てアサインします。

アサイン対象:

- human participant
- existing AI agent
- proposed new AI agent
- PM itself for lightweight work

PM が新しい AI エージェント作成を提案する条件:

- 既存 agent に Capability がない
- 既存 agent が高負荷
- 作業の権限境界を分けるべき
- 専門 role を持たせた方が安全

強権限 agent の作成は人間承認が必要です。

### Monitor Progress

PM は以下を監視します。

- assignment status
- run status
- checkpoint overdue
- deadline risk
- budget consumption
- blocked signals
- failed runs
- repeated retries
- missing deliverables
- quality gate failures
- human response latency

### Review Outputs

PM は成果物を Task Contract の acceptance criteria と Goal の quality criteria でレビューします。

レビュー結果:

```text
accept
needs_revision
reject
escalate_to_human
request_more_evidence
```

レビューは「良さそう」ではなく Review Contract に基づいて行います。PM は必要なら別 agent に peer review を割り当てます。

### Replan

PM は次の条件で再計画します。

- deadline risk が発生
- assignment が失敗
- participant が利用不能
- quality gate 不合格
- human decision により scope が変わった
- dependency が変わった
- repeated retries が閾値を超えた

再計画は必ず差分として記録します。

```text
old_plan
new_plan
reason
impact
human_approval_required
```

### Report

PM はユーザーに次だけを報告します。

- 何が進んだか
- 何が詰まっているか
- 何を人間が決めるべきか
- 次の checkpoint
- Goal 完了見込み
- PM が自発的に行ったこと
- 次に PM が自発的に行う予定

## PM Autonomy Levels

### Level 0: Draft Only

PM は計画と提案だけ作る。実行しない。

### Level 1: Low-Risk Delegation

PM は低リスクタスクを既存 AI にアサインできる。

### Level 2: Managed Execution

PM は通常タスクのアサイン、レビュー、差し戻し、再計画ができる。

### Level 3: Controlled Operations

PM は承認済み範囲内で deploy preparation、external draft、agent creation proposal、background research、QA task creation を進められる。

### Level 4: Restricted

PM は人間承認が必要な操作待ちで停止する。

初期実装は Level 1 から始め、Level 2 を目標にします。

自発性の初期目標は Level 2.5 です。

```text
Level 2:
  PM can assign and review allowed work.

Level 2.5:
  PM can proactively create allowed PM Initiatives, but cannot perform privileged actions.
```

## Human Escalation Conditions

PM は以下で必ず Inbox に上げます。

1. 本番デプロイ
2. 外部送信
3. 課金
4. データ削除
5. 権限・認証情報の取得
6. 予算超過
7. 重要仕様変更
8. critical risk
9. confidence が `conflict` または `unknown`
10. 同じタスクに 2 回失敗
11. agent が明示的に拒否
12. human hold が設定されている
13. PM の権限境界にない新しい強権限 agent 作成

## PM Memory

PM が保持すべき記憶:

- active goals
- goal constraints
- participant availability
- capability roster
- user approval preferences
- previous decisions
- project plan versions
- accepted quality bar
- known blocked dependencies

保持してはいけないもの:

- raw secrets
- unredacted private data
- credentials
- hidden policy overrides

## PM Output Types

```text
clarification_question
mission_plan
task_contract
assignment_proposal
assignment_command
progress_summary
review_result
replan_proposal
decision_request
approval_request
completion_report
postmortem
pm_initiative
autonomy_ledger_entry
org_health_summary
delegation_proposal
sub_pm_proposal
```

## Evaluation

PM を評価する軸:

- Goal understanding accuracy
- mission decomposition quality
- task contract completeness
- assignment fit
- false escalation rate
- missed escalation rate
- review quality
- replan usefulness
- deadline risk detection
- human attention saved
- deliverable acceptance rate

PM を評価しない軸:

- 作成タスク数
- agent 使用数
- チャット返信量
- すべてを自律実行した率

PM の価値は「人間の注意を圧縮し、プロジェクトを前に進めたか」です。
