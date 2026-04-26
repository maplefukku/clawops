# 00 Product Definition

## Product Name

External name:

```text
ClawOps
```

Product category:

```text
Autonomous Project Operations OS for Human x AI organizations
```

Internal architectural name:

```text
Autonomous PM OS
```

## Product Promise

ユーザーは毎回細かく指示しません。最初に Goal、制約、参加可能な人間、権限、期限、品質基準を入力します。

PM エージェントはそれをもとにプロジェクト計画を作り、必要な AI エージェントや人間にタスクを割り振り、進捗を監視し、詰まったときだけ人間に判断を求めます。

## One-Sentence Definition

ClawOps は、ゴールを入力すると PM エージェントが人間と AI エージェントを自律的に編成し、タスク分解、アサイン、進捗管理、レビュー、承認依頼まで行う、Human x AI 組織のための自律プロジェクト運営 OS。

## Short Definition

```text
ゴールを渡すと、PM エージェントが人間と AI チームを組んでプロジェクトを前に進めるシステム
```

## Product Protagonist

主役はダッシュボードではなく、自律 PM です。

PM エージェントは次を担います。

- ゴールを理解する
- 足りない要件を質問する
- ミッションとタスクに分解する
- 参加可能な人間の人数、スキル、稼働量を把握する
- 既存 AI エージェントの能力を把握する
- 必要なら新しい AI エージェントを作る、または提案する
- タスクを人間・AI にアサインする
- 成果物をレビューする
- 失敗や遅延を検知して再計画する
- 人間判断が必要なものだけ Inbox に上げる
- プロジェクト完了まで進める

## Primary User

初期ユーザーは、小さなチームまたはソロ創業者です。

典型的な状況:

- 人間は少ない
- AI エージェントを複数使いたい
- プロジェクトを進めたいが、毎回指示する余裕はない
- 何を任せてよく、何を人間が判断すべきかを明確にしたい
- 成果物の品質と証跡を失いたくない

## Core Jobs To Be Done

1. ユーザーが Goal を入力すると、PM が計画に落とす。
2. PM が必要な人間・AI を把握し、実行可能なタスクへ分解する。
3. PM がタスクをアサインし、進捗と詰まりを監視する。
4. PM が成果物をレビューし、品質基準に照らして差し戻す。
5. PM が人間承認や判断が必要なものだけ Inbox に上げる。
6. PM がプロジェクトの状態を要約し、次の判断を明確にする。
7. 完了時に Deliverable、Evidence、Decision log を残す。

## Non-Goals

初期段階では以下を主目的にしません。

- 単なるログビューア
- 汎用チャット UI
- 全エージェントの詳細監視ダッシュボード
- 人間が毎回タスクを手動作成する Kanban
- 承認なしで何でも実行する完全自律エージェント
- OpenClaw Runtime そのものの置き換え

## Product Modes

### Goal Setup Mode

ユーザーが Goal Definition を入力し、PM が不足情報を確認するモード。

### PM Operating Mode

PM が計画、アサイン、監視、レビュー、再計画を回す通常モード。

### Human Decision Mode

Inbox に上がった判断、承認、レビュー、ブロッカーを人間が処理するモード。

### Advanced Audit Mode

Run、Agent、Evidence、Governance を調査する復旧・監査モード。既存 Control Tower / Inspector の資産をここへ移す。

## Product Invariants

1. すべての作業は Goal に紐づく。
2. すべての Mission は Goal の達成に必要な理由を持つ。
3. すべての Assignment は Task Contract を持つ。
4. すべての人間判断は Decision として記録される。
5. すべての承認対象は Evidence と Policy Decision を持つ。
6. PM は権限境界を越えない。
7. 人間には「全部」ではなく「必要な判断」だけを上げる。
8. PM の提案、判断、再計画は監査可能にする。

## Success Criteria

初期リリースの成功条件:

- ユーザーが Goal Definition を入力できる。
- PM が Mission / Task Contract / Assignment の初期計画を生成できる。
- PM が人間と AI の Capability を見てアサイン案を作れる。
- 人間承認が必要な操作が Inbox に上がる。
- `/work` で Mission の進捗、所有者、ブロッカー、次 checkpoint が見える。
- `/pm` で PM に指示、質問、再計画依頼ができる。
- Advanced に Run / Agent / Evidence の監査面が残る。
