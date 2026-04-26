import { sceneTimings } from "../lib/timing";

export const narrationSpeaker = {
  id: 30,
  name: "No.7 / アナウンス",
};

export const narrationCues = [
  {
    id: "01-opening",
    start: sceneTimings.opening.start + 18,
    src: "voicevox/clawops/01-opening.wav",
    caption: "ClawOpsは、OpenClaw agentsを仕事として動かす\nPM OSです。",
    text: "ClawOpsは、OpenClaw agentsを仕事として動かすPM OSです。",
  },
  {
    id: "02-chaos",
    start: sceneTimings.chaos.start + 16,
    src: "voicevox/clawops/02-chaos.wav",
    caption: "複数のagentが同時に動くと、ログ、タスク、承認待ち、\nブロッカーはすぐに散らばります。",
    text: "複数のagentが同時に動くと、ログ、タスク、承認待ち、ブロッカーはすぐに散らばります。",
  },
  {
    id: "03-reveal",
    start: sceneTimings.reveal.start + 18,
    src: "voicevox/clawops/03-reveal.wav",
    caption: "ClawOpsはactivityを、Goal、Assignment、Reviewを持つ\n実行構造へ整理します。",
    text: "ClawOpsはactivityを、Goal、Assignment、Reviewを持つ実行構造へ整理します。",
  },
  {
    id: "04-goal",
    start: sceneTimings.goal.start + 18,
    src: "voicevox/clawops/04-goal.wav",
    caption: "Founderは、達成したいゴールだけを入力します。\nPM agentが成功条件、制約、承認境界をContext Packにします。",
    text: "Founderは、達成したいゴールだけを入力します。PM agentが成功条件、制約、承認境界を読み取り、必要な文脈だけをContext Packにします。",
  },
  {
    id: "05-planning",
    start: sceneTimings.planning.start + 20,
    src: "voicevox/clawops/05-planning.wav",
    caption: "PM agentはチャットではなく、runtimeとして動きます。\n文脈を作り、仕事を分解し、次のアクションを選びます。",
    text: "ここでPM agentはチャットではなく、runtimeとして動きます。ゴールを理解し、文脈を作り、仕事を分解し、次のアクションを選びます。",
  },
  {
    id: "06-delegation",
    start: sceneTimings.delegation.start + 18,
    src: "voicevox/clawops/06-delegation.wav",
    caption: "タスクはResearch、Writer、Dev、QA、Opsへ委譲されます。\n安全な仕事は進み、危険な操作はInboxへ送られます。",
    text: "タスクはResearch、Writer、Dev、QA、Opsへ委譲されます。各agentはTool Boundaryを通り、安全な仕事は進み、危険な操作はInboxへ送られます。",
  },
  {
    id: "07-work",
    start: sceneTimings.work.start + 18,
    src: "voicevox/clawops/07-work.wav",
    caption: "Work画面では、誰が進み、誰が待ち、\nどの依存がブロックしているかをPMが監視します。",
    text: "Work画面では、誰が進み、誰が待ち、どの依存がブロックしているかをPMが監視します。危機になる前に状況が見えます。",
  },
  {
    id: "08-approval",
    start: sceneTimings.approval.start + 18,
    src: "voicevox/clawops/08-approval.wav",
    caption: "人間が判断すべきものだけがInboxに上がります。\nApproveすると、Writer、Dev、QAが一斉に再開します。",
    text: "人間が判断すべきものだけがInboxに上がります。Approveすると、Writer、Dev、QAが一斉に再開します。",
  },
  {
    id: "09-evidence",
    start: sceneTimings.evidenceBrief.start + 18,
    src: "voicevox/clawops/09-evidence.wav",
    caption: "承認にはEvidenceが紐づきます。\nMemory Graphが、判断、根拠、下流タスクの関係を覚えます。",
    text: "承認にはEvidenceが紐づきます。Memory Graphは、判断、根拠、下流タスクの関係を覚え、次のPM runへ活かします。",
  },
  {
    id: "10-closing",
    start: sceneTimings.closing.start - 42,
    src: "voicevox/clawops/10-closing.wav",
    caption: "PM Briefが次の動きを要約し、\nClawOpsはagentsを責任ある実行チームに変えます。",
    text: "PM Briefが次の動きを要約し、ClawOpsはagentsを責任ある実行チームに変えます。",
  },
] as const;
