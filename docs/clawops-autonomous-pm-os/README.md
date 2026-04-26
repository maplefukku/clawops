# ClawOps Autonomous PM OS Design

このディレクトリは、ClawOps を「AgentOps の可視化ダッシュボード」から「Goal を起点に PM エージェントが人間と AI を編成して進める自律プロジェクト運営 OS」へ作り替えるための設計です。

## 一文定義

ClawOps は、ゴールを入力すると PM エージェントが人間と AI エージェントを自律的に編成し、タスク分解、アサイン、進捗管理、レビュー、承認依頼まで行う、Human x AI 組織のための自律プロジェクト運営 OS。

短く言うなら:

```text
ゴールを渡すと、PM エージェントが人間と AI チームを組んでプロジェクトを前に進めるシステム
```

## 設計方針

既存の `docs/oc-control-tower/` は、OpenClaw Runtime の Inspector / Control Tower としての価値があるため削除しません。ただし新しい ClawOps の主画面ではありません。

新設計では以下の位置付けに変更します。

```text
Primary product:
  Goal Definition
  Autonomous PM
  Human Inbox
  Mission / Task execution

Advanced / recovery layer:
  Health
  Agents
  Runs
  Approvals
  Governance
  Evidence
```

主役はダッシュボードではなく PM エージェントです。UI は PM が作った計画、依頼、判断待ち、成果物を人間が最小限の注意で扱えるようにします。

## 読む順番

1. [00 Product Definition](./00-product-definition.md)
2. [01 Current System Gap Analysis](./01-current-system-gap-analysis.md)
3. [02 Goal Definition Flow](./02-goal-definition-flow.md)
4. [03 Domain Model](./03-domain-model.md)
5. [04 PM Agent Operating Model](./04-pm-agent-operating-model.md)
6. [05 Permissions And Governance](./05-permissions-and-governance.md)
7. [06 Agent Capability Roster](./06-agent-capability-roster.md)
8. [07 Task Contracts And Assignments](./07-task-contracts-and-assignments.md)
9. [08 Checkpoints Review And Replanning](./08-checkpoints-review-and-replanning.md)
10. [09 Inbox Decisions And Evidence](./09-inbox-decisions-and-evidence.md)
11. [10 UI Information Architecture](./10-ui-information-architecture.md)
12. [11 API And Storage](./11-api-and-storage.md)
13. [12 Runtime Architecture](./12-runtime-architecture.md)
14. [13 Quality Evaluation](./13-quality-evaluation.md)
15. [16 Hierarchical Requirements](./16-hierarchical-requirements.md)
16. [17 Review System](./17-review-system.md)
17. [18 Organization Scaling](./18-organization-scaling.md)
18. [19 Operational Visibility](./19-operational-visibility.md)
19. [20 Autonomy And Human Control](./20-autonomy-and-human-control.md)
20. [21 Organizational Intelligence And Growth](./21-organizational-intelligence-and-growth.md)
21. [14 Migration Plan](./14-migration-plan.md)
22. [15 Implementation Roadmap](./15-implementation-roadmap.md)
23. [22 Open Questions](./22-open-questions.md)
24. [23 Parallel Agent Prompts](./23-parallel-agent-prompts.md)

## 最重要の設計変更

旧設計:

```text
Agent / Run / Evidence を中心に、
何が起きたかを人間が調べる
```

新設計:

```text
Goal を中心に、
PM エージェントが何をすべきかを決め、
人間には必要な判断だけ上げる
```

この変更により、データモデル、API、UI、権限設計、実装順序の中心がすべて変わります。

## 非交渉の原則

- 最初の画面はチャットではなく Goal Definition。
- PM エージェントは主役だが、権限境界を越えない。
- 人間が見るべきものは「全ログ」ではなく「判断が必要なもの」。
- Goal、Constraint、Participant、Capability、Mission、Task Contract、Assignment、Checkpoint、Decision、Evidence、Deliverable を中核オブジェクトにする。
- 抽象度の高い夢・哲学・大規模要求は、PM が階層的な Requirement Definition に分解する。
- Task を回した後は必ず Review Contract に基づいて成果物を評価し、必要なら差し戻し、再アサイン、再計画する。
- Assignment と Agent の状況は、流量・滞留・レビュー待ち・負荷・権限境界がわかる形で可視化する。
- 人間は細かい逐次指示ではなく、Autonomy Envelope、Standing Orders、Budget、Review Gate、Kill Switch で PM を管理する。
- PM/OM はチームの負荷、気配り、能力成長、委譲、Sub-PM 作成、組織階層化まで判断する。
- Run と Agent は実行・監査の重要概念だが、プロダクト体験の中心には置かない。
- 本番デプロイ、外部送信、課金、データ削除、権限取得、重要仕様変更は人間承認が必要。
- PM の自律性は、承認ポリシー、証跡、再計画、Inbox によって制御する。
