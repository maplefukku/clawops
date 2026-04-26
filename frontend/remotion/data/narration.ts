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
    caption: "ClawOpsは、OpenClawのエージェントを仕事として動かす\nPM OSです。",
    text: "クローオプスは、オープンクローのエージェントを仕事として動かすピーエムオーエスです。",
  },
  {
    id: "02-chaos",
    start: sceneTimings.chaos.start + 16,
    src: "voicevox/clawops/02-chaos.wav",
    caption: "複数のエージェントが同時に動くと、ログ、タスク、承認待ち、\nブロッカーはすぐに散らばります。",
    text: "複数のエージェントが同時に動くと、ログ、タスク、承認待ち、ブロッカーがすぐに散らばります。",
  },
  {
    id: "03-reveal",
    start: sceneTimings.reveal.start + 18,
    src: "voicevox/clawops/03-reveal.wav",
    caption: "ClawOpsは散らばった活動を、\n実行できる構造へ整理します。",
    text: "クローオプスは散らばった動きを、実行できる構造へ整理します。",
  },
  {
    id: "04-goal",
    start: sceneTimings.goal.start + 18,
    src: "voicevox/clawops/04-goal.wav",
    caption: "創業者は、達成したいゴールだけを入力します。\nPMエージェントが成功条件、制約、承認境界をコンテキストパックにします。",
    text: "ファウンダーは、達成したいゴールだけを入力します。ピーエムエージェントが成功条件、制約、承認境界を読み取り、必要な文脈だけをコンテキストパックにします。",
  },
  {
    id: "05-planning",
    start: sceneTimings.planning.start + 20,
    src: "voicevox/clawops/05-planning.wav",
    caption: "PMエージェントはチャットではなく、ランタイムとして動きます。\n文脈を作り、仕事を分解し、次のアクションを選びます。",
    text: "ピーエムエージェントは、チャットではなくランタイムとして動きます。文脈を作り、仕事を分解し、次のアクションを選びます。",
  },
  {
    id: "06-delegation",
    start: sceneTimings.delegation.start + 18,
    src: "voicevox/clawops/06-delegation.wav",
    caption: "タスクは調査、ライター、開発、QA、運用へ委譲されます。\n安全な仕事は進み、危険な操作はインボックスへ送られます。",
    text: "タスクは調査、ライティング、開発、キューエー、オプスへ委譲されます。安全な仕事は進み、危険な操作はインボックスへ送られます。",
  },
  {
    id: "07-work",
    start: sceneTimings.work.start + 18,
    src: "voicevox/clawops/07-work.wav",
    caption: "作業画面では、誰が進み、誰が待ち、\nどの依存がブロックしているかをPMが監視します。",
    text: "ワーク画面では、誰が進み、誰が待ち、どの依存が止めているかをピーエムが監視します。危機になる前に状況が見えます。",
  },
  {
    id: "08-approval",
    start: sceneTimings.approval.start + 18,
    src: "voicevox/clawops/08-approval.wav",
    caption: "人間が判断すべきものだけがインボックスに上がります。\n承認すると、ライター、開発、QAが一斉に再開します。",
    text: "人間が判断すべきものだけがインボックスに上がります。承認すると、各エージェントが一斉に再開します。",
  },
  {
    id: "09-evidence",
    start: sceneTimings.evidenceBrief.start + 18,
    src: "voicevox/clawops/09-evidence.wav",
    caption: "承認には証跡が紐づきます。\nメモリーグラフが、判断、根拠、下流タスクの関係を覚えます。",
    text: "承認にはエビデンスが紐づきます。メモリーグラフが、判断、根拠、下流タスクの関係を覚えます。",
  },
  {
    id: "10-closing",
    start: sceneTimings.closing.start - 100,
    src: "voicevox/clawops/10-closing.wav",
    caption: "PMブリーフが次の動きを要約し、\nClawOpsはエージェントを責任ある実行チームに変えます。",
    text: "ピーエムブリーフが次の動きを要約し、クローオプスはエージェントを責任ある実行チームに変えます。",
  },
] as const;
