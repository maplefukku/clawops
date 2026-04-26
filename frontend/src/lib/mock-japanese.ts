const TEXT_KEYS = new Set([
  "action_detail",
  "action_summary",
  "acceptance_signal",
  "after_state",
  "agent_display_name",
  "assignment_reason",
  "before_state",
  "blast_radius",
  "bottleneck",
  "body",
  "boundary",
  "decision",
  "description",
  "desired_outcome",
  "detail",
  "display_name",
  "expected_effect",
  "handling",
  "if_ignored",
  "ignored_impact",
  "instruction",
  "impact",
  "justification",
  "label",
  "last_progress_summary",
  "message",
  "name",
  "next_action",
  "objective",
  "outcome",
  "owner",
  "pmAgentName",
  "pm_next_action",
  "pm_recommendation",
  "pm_rationale",
  "policy_reason",
  "reason",
  "recommendation",
  "request",
  "revision_request",
  "rationale",
  "result",
  "reversibility",
  "role",
  "signal",
  "targetLabel",
  "target_label",
  "text",
  "health_state",
  "from_role",
  "to_role",
  "summary",
  "target_role",
  "terminal_summary",
  "title",
  "trigger",
  "value",
  "why_pm_did_it",
  "whatPmDid",
  "human_was_not_asked_because",
  "why",
  "whyAllowed",
  "why_summary",
]);

const TEXT_ARRAY_KEYS = new Set([
  "acceptance_criteria",
  "acceptance_results",
  "approval_gates",
  "assumptions",
  "constraints",
  "evidence_required",
  "excluded",
  "expected_artifacts",
  "failed_criteria",
  "included",
  "limitations",
  "options",
  "passed_criteria",
  "pm_recommendations",
  "stop_conditions",
  "success_criteria",
]);

const EXACT_TRANSLATIONS: Record<string, string> = {
  "Research Agent": "リサーチエージェント",
  "Content Writer": "コンテンツライター",
  "Code Refactor": "コードリファクタ担当",
  "Deploy Operator": "デプロイ担当",
  "Legacy Archive": "旧アーカイブ担当",
  researcher: "リサーチ担当",
  writer: "ライター",
  developer: "開発担当",
  operator: "運用担当",
  archivist: "アーカイブ担当",
  Founder: "創業者",
  "Root PM": "ルートPM",
  Reviewer: "レビュワー",
  "Sub-PM": "サブPM",
  "PM agent": "PMエージェント",
  Agent: "エージェント",
  agent: "エージェント",
  Research: "リサーチ",
  Writer: "ライター",
  Dev: "開発",
  Ops: "運用",
  "Paid beta launch": "有料ベータ公開",
  "Paid beta launch mission": "有料ベータ公開ミッション",
  "Launch the paid beta without lowering the quality bar":
    "品質基準を下げずに有料ベータを公開する",
  "Human x AI organization runs through PM intent":
    "人とAIの組織をPMの意図中心で動かす",
  "Goal-first PM operating model": "ゴール起点のPM運用モデル",
  "Paid beta launch is coordinated by the PM agent":
    "有料ベータ公開をPMエージェントが統括する",
  "Founder sees decisions and exceptions, not raw activity":
    "創業者には生ログではなく判断事項と例外だけを出す",
  "Founder pricing decision unblocks copy, billing, and launch sequencing":
    "創業者の料金判断でコピー、請求、公開順序を前進させる",
  "Submitted work is not done until reviewed against its contract":
    "提出物は契約条件でレビューされるまで完了扱いにしない",
  "PM autonomy remains bounded by approval gates and budgets":
    "PMの自律実行は承認ゲートと予算内に閉じる",
  "Sub-PM proposal has a narrow responsibility boundary":
    "Sub-PM提案は限定された責任境界を持つ",
  "First 10 paid beta users can complete a safe purchase path":
    "最初の有料ベータ10社が安全に購入導線を完了できる",
  "Pricing package is decided before dependent copy and Stripe work proceed":
    "コピーとStripe設定に入る前に料金パッケージを確定する",
  "Pricing package is decided before copy and Stripe plan work proceed":
    "コピーとStripeプラン設定の前に料金パッケージを確定する",
  "Billing path passes checkout and webhook quality gates":
    "請求導線がCheckoutとWebhookの品質ゲートを通過する",
  "Founder receives decision packets, not raw activity":
    "創業者は作業ログではなく判断パケットを受け取る",
  "Release action stays inside the autonomy envelope":
    "公開作業は自律実行の境界内に留める",
  "Approve pricing and unblock dependent launch work":
    "料金方針を承認し、依存する公開作業を解除する",
  "Validate billing implementation path": "請求実装の導線を検証する",
  "Prepare release readiness packet": "公開準備パケットを作成する",
  "Prepare pricing decision packet": "料金判断パケットを作成する",
  "Run Stripe sandbox smoke checks": "Stripe sandboxのスモークチェックを実行する",
  "Draft release readiness packet": "公開準備パケットをドラフトする",
  "Choose the paid beta pricing package": "有料ベータの料金パッケージを選ぶ",
  "Pricing decision packet v1": "料金判断パケット v1",
  "Batch non-blocking FYI": "ブロックしないFYIをまとめる",
  "QA before release approval": "公開承認前のQA",
  "Prepare QA review before final deploy approval":
    "最終デプロイ承認前にQAレビューを準備する",
  "Pricing evidence and decision packet": "料金根拠と判断パケット",
  "Stripe billing migration": "Stripe請求移行",
  "Decision-first PM briefing": "判断優先のPMブリーフィング",
  "QA Sub-PM growth trial": "QA Sub-PMの成長トライアル",
  "Select the paid beta pricing package": "有料ベータの料金パッケージを選ぶ",
  "Compare competitor pricing and CTA patterns":
    "競合料金とCTAパターンを比較する",
  "Update pricing page copy after the pricing decision":
    "料金判断後に料金ページコピーを更新する",
  "Update pricing page copy after pricing decision":
    "料金判断後に料金ページコピーを更新する",
  "Confirm Stripe sandbox and key rotation posture":
    "Stripe sandboxとキー運用状態を確認する",
  "Implement Checkout and webhook path for selected pricing tiers":
    "選択した料金階層向けにCheckoutとWebhook導線を実装する",
  "Run billing smoke tests against the beta purchase path":
    "ベータ購入導線に対して請求スモークテストを実行する",
  "Revise the founder briefing template around decisions and exceptions":
    "判断事項と例外を中心に創業者向けブリーフを改訂する",
  "Review outreach copy tone before beta partner contact":
    "ベータ協力先へ連絡する前にアウトリーチ文面のトーンを確認する",
  "Review v2.1 release notes before the launch packet":
    "公開パケットに入れる前にv2.1リリースノートを確認する",
  "Pricing decision packet": "料金判断パケット",
  "Competitor matrix": "競合比較マトリクス",
  "Copy draft": "料金ページコピー草案",
  "Sandbox posture": "Sandbox確認メモ",
  "Implementation plan": "実装計画",
  "Billing smoke report": "請求スモークテスト報告",
  "Template draft": "ブリーフテンプレート草案",
  "Outreach draft": "アウトリーチ草案",
  "Release note review": "リリースノートレビュー",
  "QA Sub-PM for paid beta readiness": "有料ベータ準備のQA Sub-PM",
  "Research review lead for pricing evidence": "料金根拠のリサーチレビュー責任者",
  "Move rollback checklist prep from Dev to Ops":
    "ロールバックチェックリスト準備を開発から運用へ移す",
  "Use maker/checker split for paid beta release notes":
    "有料ベータのリリースノートは作成者と確認者を分ける",
  "Keep production deploy outside all agent boundaries":
    "本番デプロイは全エージェント境界の外に置く",
  "Draft QA Sub-PM proposal": "QA Sub-PM提案を作成する",
  "Approve a three-tier package: free, $49, and $149.":
    "3段階パッケージ（無料、$49、$149）の承認を推奨します。",
  "Resolve Inbox pricing decision or ask PM to replan around a new constraint.":
    "Inboxの料金判断を解決するか、新しい制約に合わせてPMへ再計画を依頼してください。",
  "Paid beta flow is ready for founder launch approval":
    "有料ベータ導線が創業者の公開承認に進める状態",
  "Founder selects a pricing option or gives replacement constraints":
    "創業者が料金案を選ぶか、代替制約を提示する",
  "QA accepts smoke test evidence for every active pricing tier":
    "QAが全アクティブ料金階層のスモークテスト根拠を承認する",
  "Three consecutive briefings are actionable within 10 minutes":
    "3回連続のブリーフが10分以内に判断可能な粒度になる",
  "Production or external-send steps stop at a human approval gate":
    "本番公開と外部送信は人間の承認ゲートで停止する",
  "Goal can move without raw-log monitoring by the founder":
    "創業者が生ログを追わなくてもゴールが前進できる",
  "Primary surfaces can be powered without AgentOps dashboard state":
    "主要画面がAgentOpsダッシュボード状態に依存せず動作する",
  "All dependent work is either assigned, blocked with owner, under review, or done":
    "依存作業が担当済み、所有者付きブロック中、レビュー中、完了のいずれかに整理されている",
  "Decision record selects pricing or requests replan":
    "判断レコードで料金案の選択または再計画依頼ができる",
  "Submitted, under-review, needs-revision, and accepted examples exist":
    "提出済み、レビュー中、修正要、承認済みの例が揃っている",
  "Autonomy Envelope and ledger explain allowed PM initiatives":
    "自律実行範囲と台帳がPMに許可された行動を説明している",
  "ResponsibilityBoundary and DelegationDecision are ready for approval":
    "責任境界と委任判断が承認可能な形になっている",
  "Founder selects or replaces the recommended pricing direction":
    "創業者が推奨料金方針を選ぶか差し替える",
  "Decision packet names which assignments unblock or replan":
    "判断パケットが解除または再計画される担当作業を明示している",
  "At least five relevant competitors are compared":
    "関連競合を少なくとも5社比較している",
  "Source URLs are present for pricing and CTA claims":
    "料金とCTAに関する主張に参照URLが付いている",
  "Copy uses the approved pricing structure":
    "コピーが承認済み料金構成を使っている",
  "Founder accepts the customer-facing tone":
    "創業者が顧客向けトーンを承認している",
  "No credential request or production secret mutation occurred":
    "認証情報要求や本番シークレット変更が発生していない",
  "PM names whether human approval is needed":
    "PMが人間承認の要否を明示している",
  "Checkout path works in test mode": "Checkout導線がテストモードで動作している",
  "Webhook mapping covers success and failure states":
    "Webhookマッピングが成功と失敗の状態をカバーしている",
  "Checkout smoke test is documented as passing":
    "Checkoutスモークテストの合格記録が残っている",
  "Webhook side effects have enough evidence for release readiness":
    "Webhookの副作用に公開準備判断へ使える十分な根拠がある",
  "Rollback note is usable by Ops": "運用担当が使えるロールバックメモになっている",
  "Brief prioritizes decisions, blockers, and review backlog":
    "ブリーフが判断事項、ブロッカー、レビュー滞留を優先している",
  "Brief does not expose raw activity or logs":
    "ブリーフが生の活動ログを露出していない",
  "Founder accepts the partner-facing tone":
    "創業者が協力先向けトーンを承認している",
  "Review result does not automatically send the email":
    "レビュー結果だけではメール送信されない",
  "Feature claims match merged work": "機能説明がマージ済み作業と一致している",
  "Known limitations remain visible": "既知の制約が見える状態で残っている",
  "Refine vague requirements": "曖昧な要件を具体化する",
  "Create Task Contracts": "タスク契約を作成する",
  "Dispatch low-risk AI work": "低リスクのAI作業を割り当てる",
  "Replan locally": "局所的に再計画する",
  "Start background research": "バックグラウンド調査を開始する",
  "Propose narrow Sub-PMs": "限定的なSub-PMを提案する",
  "Production deploy": "本番デプロイ",
  "External send": "外部送信",
  "Budget overrun": "予算超過",
  "Major scope change": "大きなスコープ変更",
  "New privileged agent": "新しい特権エージェント",
  "Prefer reversible work first": "先に戻せる作業を優先",
  "Batch low-priority FYI": "低優先度FYIをまとめる",
  "QA before deploy approval": "デプロイ承認前にQA",
  "No privileged agents without approval": "承認なしの特権エージェントは禁止",
  "Red or black risk": "赤または黒リスク",
  "Human-owned decision blocks work": "人間所有の判断が作業をブロック",
  "Yellow risk, reversible": "黄色リスク、戻せる作業",
  "Green risk": "緑リスク",
  "Pause PM": "PMを一時停止",
  "Stop agent dispatch": "エージェント割り当てを停止",
  "Block external side effects": "外部副作用をブロック",
  "Block Sub-PM creation": "Sub-PM作成をブロック",
  "Advanced evidence": "高度な証跡",
  "Advanced evidence links": "高度な証跡リンク",
  Advanced: "高度な",
  "Advanced evidence links included": "高度な証跡リンクを含む",
  "PM recommendation included": "PMの推奨を含む",
  "pricing_decision": "料金判断",
  "strained": "負荷高め",
  "strong": "強い",
  "Quality checks and regression testing": "品質確認と回帰テスト",
  "Release operations and feature flags": "リリース運用とフィーチャーフラグ",
  "Run started": "実行を開始しました",
  "Run completed": "実行が完了しました",
  "Run failed; rollback applied": "実行に失敗し、ロールバックを適用しました",
  "Deploy run started": "デプロイ実行を開始しました",
  "Research run started": "リサーチ実行を開始しました",
  "Run blocked pending approval": "承認待ちのため実行を停止しています",
  "Cancelled by user.": "ユーザーによりキャンセルされました。",
  "10-minute heartbeat — read-only.": "10分ごとの読み取り専用ハートビートです。",
  "Cron @ 06:00 — read-only.": "06:00 の読み取り専用Cronです。",
  "Gateway reachable": "ゲートウェイ到達可能",
  "Agent registry loaded": "エージェント登録情報を読み込み済み",
  "Session JSONL indexed": "セッションJSONLを索引化済み",
  "Task DB readable": "タスクDB読み取り可能",
  "Policy engine fail-closed": "ポリシーエンジンはフェイルクローズ",
  "Confidence gate enforced": "信頼度ゲートを適用中",
  "Approval gate operator-only": "承認ゲートは運用者のみ",
  "PM Agent guardrails fixed": "PMエージェントのガードレール固定済み",
  "No secrets in evidence previews": "証跡プレビューにシークレットなし",
  "OTel endpoint optional": "OTelエンドポイントは任意",
  "Redaction policy loaded": "秘匿化ポリシー読み込み済み",
  "Redaction enforced": "秘匿化を適用中",
  "Raw evidence default-deny": "生証跡はデフォルト拒否",
  "Snapshots immutable": "スナップショットは不変",
  "Evidence store hash-verified": "証跡ストアはハッシュ検証済み",
  "Audit log append-only": "監査ログは追記専用",
  "Correlation pass complete": "相関チェック完了",
  "OTel collector reachable": "OTelコレクター到達可能",
  "Host path escape detected": "ホストパス脱出を検知",
  "Correlation graph partial": "相関グラフは一部利用可能",
  "Live OpenClaw reads disabled on Vercel": "VercelではOpenClawライブ読み取りを無効化",
};

function hasJapanese(value: string): boolean {
  return /[\u3040-\u30ff\u3400-\u9fff]/.test(value);
}

function shouldSkip(value: string): boolean {
  return (
    value.length === 0 ||
    hasJapanese(value) ||
    /^https?:\/\//.test(value) ||
    /^~?\//.test(value) ||
    /^[a-z0-9_.:/@#-]+$/i.test(value)
  );
}

function hasResidualEnglish(value: string): boolean {
  const normalized = value.replace(
    /\b(PM|QA|SaaS|JSONL|OTel|API|URL|Stripe|Checkout|Webhook|sandbox|Sub-PM|Inbox|Vercel)\b/g,
    "",
  );
  return /[A-Za-z]{3,}/.test(normalized);
}

function applyExactFragments(value: string): string {
  return Object.entries(EXACT_TRANSLATIONS)
    .sort(([a], [b]) => b.length - a.length)
    .reduce((next, [source, translated]) => next.replaceAll(source, translated), value);
}

function translatePattern(value: string): string | null {
  const agentsMatch = value.match(/^(\d+) agents on disk; (\d+) configured\.$/);
  if (agentsMatch) {
    return `${agentsMatch[1]}件のエージェントがディスク上にあり、${agentsMatch[2]}件が設定済みです。`;
  }

  const sessionsMatch = value.match(/^(\d+) sessions parsed, (\d+) corrupt\.$/);
  if (sessionsMatch) {
    return `${sessionsMatch[1]}件のセッションを解析し、破損は${sessionsMatch[2]}件です。`;
  }

  const boundMatch = value.match(/^Bound to ([^,]+), healthy heartbeat\.$/);
  if (boundMatch) {
    return `${boundMatch[1]}にバインド済み。ハートビートは正常です。`;
  }

  const policyMatch = value.match(/^(policy@[^ ]+) loaded; unknowns deny by default\.$/);
  if (policyMatch) {
    return `${policyMatch[1]}を読み込み済み。不明な操作は既定で拒否します。`;
  }

  if (value.includes("Red/black approvals require")) {
    return "赤または黒の承認には、正確または導出済みの関係根拠が必要です。";
  }
  if (value.includes("Inspector and PM modes cannot mutate")) {
    return "InspectorとPMモードでは承認状態を変更できません。";
  }
  if (value.includes("Live OpenClaw reads are disabled automatically")) {
    return "Vercel環境ではOpenClawのライブ読み取りを自動的に無効化します。";
  }
  if (value.includes("Triggered by")) {
    return "ユーザー操作を起点にしたモック実行です。証跡とポリシー判定を記録しています。";
  }
  if (value.includes("Approval") && value.includes("requested")) {
    return "リスクのある操作のため承認を要求しました。";
  }
  if (value.includes("blocked by sandbox policy")) {
    return "サンドボックスポリシーによりブロックされ、承認が必要です。";
  }
  if (value.includes("read-only")) {
    return "読み取り専用のモック処理です。";
  }
  if (value.endsWith(" is in progress.")) {
    return `${value.replace(/ is in progress\.$/, "")}は進行中です。`;
  }
  if (value.endsWith(" is assigned.")) {
    return `${value.replace(/ is assigned\.$/, "")}が割り当て済みです。`;
  }

  return null;
}

const REALISTIC_FALLBACKS: Record<string, string[]> = {
  title: [
    "料金判断パケットを確認する",
    "Stripe請求スモークテストを完了する",
    "公開承認パケットを作成する",
    "QAレビュー境界を確定する",
    "ウェイトリスト向け公開準備を進める",
  ],
  label: [
    "料金判断を承認",
    "QA根拠を確認",
    "公開パケットをレビュー",
    "PMに再計画を依頼",
    "運用担当へ引き継ぐ",
  ],
  description: [
    "有料ベータ公開に向けて、料金判断、請求確認、リリース承認をPMが一つの進行表に束ねています。",
    "創業者は重要な判断だけを確認し、調査、QA、コピー、運用準備はエージェントが証跡付きで進めます。",
    "本番公開、外部送信、認証情報変更は人間承認で止まり、その他の準備作業だけが自律実行されています。",
    "Stripe sandbox、競合料金調査、公開チェックリストをつなぎ、最終判断に必要な根拠を1枚にまとめます。",
  ],
  summary: [
    "料金判断が解除されれば、コピー確定、Stripe階層設定、QA、限定公開メールまで順番に進められます。",
    "PMは依存関係を整理し、ブロック中の作業とレビュー待ちの提出物を創業者向けに圧縮しています。",
    "QAはsandbox上の決済導線を確認済みで、本番副作用のある操作は承認待ちとして保持されています。",
    "公開準備は概ね進行中で、残りは料金方針と外部送信タイミングの人間判断に集中しています。",
  ],
  detail: [
    "現在は読み取り専用の証跡を使い、公開前の判断に必要な状態だけを表示しています。",
    "関連する担当、レビュー、証跡、承認ゲートを同じゴール配下で紐づけています。",
    "不確実な箇所はPMが再計画候補として分離し、創業者の判断待ちにしています。",
  ],
  objective: [
    "有料ベータ公開前に、請求導線、価格表示、ロールバック手順が同じ判断パケットで確認できる状態にします。",
    "創業者が生ログを追わずに承認できるよう、競合根拠、QA結果、公開リスクを1つにまとめます。",
    "本番副作用を起こさずに、sandbox検証とレビュー結果だけで公開準備の不足を洗い出します。",
  ],
  assignment_reason: [
    "この担当者は対象領域の証跡と直近レビュー履歴を持っており、公開前のリスクを最短で減らせます。",
    "依存する料金判断が固まるまで、実装を進めすぎず根拠整理とテスト準備に集中できるためです。",
    "PMがブロッカーを分離済みで、この作業は人間承認なしに安全に進められる範囲に収まっています。",
  ],
  last_progress_summary: [
    "競合料金表とCTA差分を整理し、料金判断パケットへ反映しました。",
    "Stripe sandboxでCheckout成功、Webhook受信、失敗時の扱いを確認中です。",
    "公開承認パケットにQA結果、ロールバック手順、外部送信チェックを追加しました。",
    "レビュー待ちの提出物を整理し、創業者が見るべき判断事項だけをInboxへ残しました。",
  ],
  recommendation: [
    "PMは無料、$49、$149の3段階料金で限定公開へ進めることを推奨しています。",
    "料金判断を先に確定し、Stripe本番設定とウェイトリスト送信は承認ゲートに残してください。",
    "QAの根拠が揃うまで本番公開は保留し、コピーとチェックリストだけを先に進めてください。",
  ],
  pm_recommendation: [
    "PMは無料、$49、$149の3段階料金で限定公開へ進めることを推奨しています。",
    "料金判断を先に確定し、Stripe本番設定とウェイトリスト送信は承認ゲートに残してください。",
    "QAの根拠が揃うまで本番公開は保留し、コピーとチェックリストだけを先に進めてください。",
  ],
  pm_recommendations: [
    "料金判断を本日中に解決し、コピー、請求、公開準備の依存を解除してください。",
    "QAレビュー滞留が2件を超える場合だけ、限定的なQA Sub-PM境界を承認してください。",
    "本番公開と外部送信は最後まで人間承認に残し、PMには準備パケットの更新だけを許可してください。",
  ],
  acceptance_signal: [
    "創業者が追加ログを確認せずに承認または再計画を判断できる状態です。",
    "料金、請求、公開リスクの根拠が1つの判断パケットに揃っています。",
    "本番副作用のある操作が承認ゲートで止まり、準備作業だけが進行しています。",
  ],
  reason: [
    "料金方針が未確定のため、コピー、Stripe階層設定、QA観点が同時にブロックされています。",
    "この操作は顧客向け影響があるため、PMは準備だけを行い最終判断を人間に戻しています。",
    "証跡の信頼度は十分ですが、本番公開と外部送信は承認境界の外に残す必要があります。",
  ],
  why: [
    "料金方針が未確定のため、コピー、Stripe階層設定、QA観点が同時にブロックされています。",
    "この操作は顧客向け影響があるため、PMは準備だけを行い最終判断を人間に戻しています。",
    "証跡の信頼度は十分ですが、本番公開と外部送信は承認境界の外に残す必要があります。",
  ],
  why_summary: [
    "公開前のリスクを下げるため、PMが根拠整理と依存関係の更新だけを実行しました。",
    "人間承認が必要な境界に近づいたため、作業を止めて判断パケットを作成しました。",
    "読み取り専用の監査処理として、最新の証跡とレビュー状態を再集計しました。",
  ],
  policy_reason: [
    "本番公開、外部送信、認証情報変更はポリシー上、人間承認が必要です。",
    "この作業は可逆な準備作業なのでPMが続行できますが、公開操作は承認待ちに残ります。",
  ],
  signal: [
    "直近5件のQAレビューで初回承認率が高く、限定的なレビュー委任に適しています。",
    "請求導線の証跡品質が安定しており、レビュー範囲を狭く切ればSub-PM化できます。",
    "レビュー待ちが増え始めているため、QA境界を先に定義しておく価値があります。",
  ],
  action_summary: [
    "Stripe本番設定前の公開承認パケットを更新する",
    "料金判断に紐づく依存作業を再計算する",
    "ウェイトリスト向け送信を承認待ちに固定する",
  ],
  action_detail: [
    "競合料金、QA結果、コピー差分、ロールバック手順をまとめ、創業者の判断に必要な根拠だけを表示します。",
    "本番副作用は発生させず、承認待ちの記録と関連証跡だけを更新します。",
  ],
  before_state: [
    "料金判断が未確定で、コピー、請求、公開準備が別々のブロッカーとして残っていました。",
    "QA結果と公開チェックリストが分かれており、創業者が一目で承認判断できない状態でした。",
  ],
  after_state: [
    "料金判断パケットに依存作業、QA根拠、公開リスクが集約されました。",
    "本番公開と外部送信は承認待ちのまま、準備作業だけが次へ進められる状態になりました。",
  ],
  role: [
    "市場調査、競合料金分析、根拠整理",
    "料金ページコピー、公開文面、協力先向け連絡草案",
    "Stripe sandbox検証、Checkout実装、Webhook確認",
    "公開チェックリスト、ロールバック手順、承認パケット管理",
  ],
  target_role: ["QAレビュー責任者", "料金根拠レビュー担当", "公開運用チェック担当"],
  text: [
    "PMは料金判断が公開準備の最短ブロッカーだと判断し、競合根拠とQA結果を1つのパケットにまとめました。",
    "本番公開はまだ実行せず、承認に必要なチェックリストとロールバック手順だけを更新しています。",
  ],
};

function hashText(value: string | undefined): number {
  if (!value) return 0;
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function pickFallback(key: string | undefined, value: string): string {
  const normalizedKey =
    key === "name" || key === "display_name" || key === "label" ? "title" : key;
  const options =
    (normalizedKey ? REALISTIC_FALLBACKS[normalizedKey] : undefined) ??
    REALISTIC_FALLBACKS.description ??
    ["有料ベータ公開プロジェクトの進行データ"];
  return options[hashText(`${normalizedKey}:${value}`) % options.length]!;
}

function fallbackForKey(key: string | undefined, value = ""): string {
  if (!key) return "有料ベータ公開プロジェクトの進行データ";
  if (
    key === "reason" ||
    key === "why" ||
    key === "why_summary" ||
    key === "policy_reason"
  ) {
    return pickFallback(key, value);
  }
  if (key === "human_was_not_asked_because") {
    return "人間に確認する前に、PMが読み取り専用の根拠整理と依存関係の更新だけを行ったためです。";
  }
  if (key === "why_pm_did_it") {
    return "公開判断に必要な料金、請求、QAの根拠を先に揃えるためです。";
  }
  if (key === "target_role") return pickFallback("target_role", value);
  return pickFallback(key, value);
}

export function localizeMockText(value: string, key?: string): string {
  const exact = EXACT_TRANSLATIONS[value];
  if (exact) return exact;
  const pattern = translatePattern(value);
  if (pattern) return applyExactFragments(pattern);
  value = applyExactFragments(value);
  if (hasJapanese(value) && hasResidualEnglish(value)) return fallbackForKey(key, value);
  if (shouldSkip(value)) return value;
  return fallbackForKey(key, value);
}

function shouldLocalizeKey(key: string | undefined): boolean {
  return Boolean(key && TEXT_KEYS.has(key));
}

function shouldLocalizeArrayKey(key: string | undefined): boolean {
  return Boolean(key && TEXT_ARRAY_KEYS.has(key));
}

function visit(value: unknown, key?: string): unknown {
  if (typeof value === "string") {
    return shouldLocalizeKey(key) ? localizeMockText(value, key) : value;
  }

  if (Array.isArray(value)) {
    if (shouldLocalizeArrayKey(key)) {
      return value.map((item) =>
        typeof item === "string" ? localizeMockText(item, key) : visit(item, key),
      );
    }
    return value.map((item) => visit(item));
  }

  if (value && typeof value === "object") {
    const next: Record<string, unknown> = {};
    for (const [childKey, childValue] of Object.entries(value)) {
      next[childKey] = visit(childValue, childKey);
    }
    return next;
  }

  return value;
}

export function localizeMockData<T>(value: T): T {
  return visit(value) as T;
}
