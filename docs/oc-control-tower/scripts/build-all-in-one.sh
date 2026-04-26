#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
OUT_FILE="$ROOT_DIR/OPENCLAW-CONTROL-TOWER-ALL-IN-ONE.md"

DOCS=(
  "00-strategy.md"
  "01-system-definition.md"
  "02-openclaw-foundation.md"
  "03-product-scope-roadmap.md"
  "04-architecture.md"
  "05-data-model.md"
  "06-ingestion-correlation.md"
  "07-governance-security.md"
  "08-ui-specification.md"
  "09-pm-orchestrator-agent.md"
  "10-api-and-storage.md"
  "11-implementation-plan.md"
  "12-operations-and-testing.md"
  "13-references.md"
  "14-threat-model.md"
  "15-trust-boundaries.md"
  "16-evidence-confidence-ui-rules.md"
  "17-product-thesis-v2.md"
  "17a-tldr.md"
)

{
  cat <<'PREFACE'
# OpenClaw Control Tower All-In-One Design

## 前情報

このファイルは、`projects/clawops/docs/oc-control-tower` 配下の設計ドキュメントをレビュー・共有しやすいように1枚へ結合した統合版です。分割版が正本で、このファイルは `scripts/build-all-in-one.sh` によって再生成されます。

### 背景

OpenClawはGateway、agents、sessions、workspace、skills、memory、cron、heartbeat、approvals、diagnostics-otelを持つローカル/自己所有型のagent runtimeです。複数agentを扱えるため、単なるチャット履歴ビューではなく、AI社員群を管理するAgentOps control planeとして設計する必要があります。

### 戦略判断

最終プロダクトは **OpenClaw Control Tower** です。ただし、最初に実装するべきものは経営ダッシュボードではなく、`.openclaw` とGatewayを安全に読む **`.openclaw Inspector`** です。

最初に必要なのは、以下を証拠付きで復元できる台帳です。

- 誰が存在するか
- 何ができるか
- どの権限・workspace・skill・sessionを持つか
- 何をしたか
- なぜそうしたか
- どのpolicyが効いたか
- 誰の承認が必要か
- どのraw evidenceで確認できるか

### 不変の設計方針

- Gatewayをlive stateの一次情報源にする。
- `.openclaw` のローカルファイルはread-only evidenceとして扱う。
- `runs.sqlite` は補助情報源であり、唯一の真実にしない。
- Agent RegistryとCorrelation Layerをダッシュボードより先に作る。
- Governanceは画面ではなくBusとして設計し、観測・判断・承認・停止・監査をつなぐ。
- PM Orchestrator Agentは提案と整理まで。承認権限を持たせない。
- raw transcript、tool payload、credentialsはデフォルト非表示。必ずredactionとauditを通す。
- 相関は `correlation_edge` として永続化し、推定方法とconfidenceを残す。
- unknown privileged actionはfail-closedにする。
- すべてのUI表示はevidence referenceへ戻れるようにする。

### 実装順

```text
P0 .openclaw Inspector
  1. Inventory Validator
  2. Agent Registry
  3. Correlation Layer
  4. Run Inspector
  5. Approval Inbox
  6. Governance Matrix
  7. Evidence Store
  8. Policy Engine
  9. Redaction Layer
  10. Claim Model

P1 AgentOps Workbench
  1. Work Graph
  2. Handoff Graph
  3. Blocker Explainer
  4. Autonomy Ledger
  5. Memory / Skill / Config Diff

P2 PM Orchestrator
  1. Task Contract generation
  2. Assignment proposals
  3. Daily briefs
  4. Risk escalation
  5. Postmortem drafts

P3 Control Tower
  1. Executive Brief
  2. Portfolio view
  3. Incident Replay
  4. Policy Simulation
  5. Multi-gateway / multi-org operation
```

### この統合版の読み方

1. `00-strategy` でプロダクト戦略を確認する。
2. `01-system-definition` で境界と不変条件を確認する。
3. `02-openclaw-foundation` でOpenClawの前提を確認する。
4. `04-06` でarchitecture、data model、ingestion/correlationを実装仕様として読む。
5. `07-10` でgovernance、UI、PM Agent、API/storageを設計する。
6. `11-12` を実装計画と運用テストのチェックリストとして使う。
7. `14-16` でThreat Model、Trust Boundary、Evidence Confidence UI Rulesを確認する。

---

PREFACE

  for doc in "${DOCS[@]}"; do
    path="$ROOT_DIR/$doc"
    if [[ ! -f "$path" ]]; then
      echo "Missing doc: $path" >&2
      exit 1
    fi
    title="${doc%.md}"
    printf '\n\n---\n\n'
    printf '# %s\n\n' "$title"
    awk 'NR==1 && /^# / { next } { print }' "$path"
  done
} > "$OUT_FILE"

echo "$OUT_FILE"
