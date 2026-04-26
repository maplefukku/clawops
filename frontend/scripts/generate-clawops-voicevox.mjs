import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const voicevoxUrl = process.env.VOICEVOX_URL ?? "http://127.0.0.1:50021";
const speaker = Number(process.env.VOICEVOX_SPEAKER ?? "30");
const outDir = path.join(process.cwd(), "public/voicevox/clawops");

const cues = [
  ["01-opening", "ClawOpsは、OpenClaw agentsを仕事として動かすPM OSです。"],
  ["02-chaos", "複数のagentが同時に動くと、ログ、タスク、承認待ち、ブロッカーはすぐに散らばります。"],
  ["03-reveal", "ClawOpsはactivityを、Goal、Assignment、Reviewを持つ実行構造へ整理します。"],
  ["04-goal", "Founderは、達成したいゴールだけを入力します。PM agentが成功条件、制約、承認境界を読み取り、必要な文脈だけをContext Packにします。"],
  ["05-planning", "ここでPM agentはチャットではなく、runtimeとして動きます。ゴールを理解し、文脈を作り、仕事を分解し、次のアクションを選びます。"],
  ["06-delegation", "タスクはResearch、Writer、Dev、QA、Opsへ委譲されます。各agentはTool Boundaryを通り、安全な仕事は進み、危険な操作はInboxへ送られます。"],
  ["07-work", "Work画面では、誰が進み、誰が待ち、どの依存がブロックしているかをPMが監視します。危機になる前に状況が見えます。"],
  ["08-approval", "人間が判断すべきものだけがInboxに上がります。Approveすると、Writer、Dev、QAが一斉に再開します。"],
  ["09-evidence", "承認にはEvidenceが紐づきます。Memory Graphは、判断、根拠、下流タスクの関係を覚え、次のPM runへ活かします。"],
  ["10-closing", "PM Briefが次の動きを要約し、ClawOpsはagentsを責任ある実行チームに変えます。"],
];

async function requestJson(url, init) {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}: ${await response.text()}`);
  }
  return response.json();
}

async function requestArrayBuffer(url, init) {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}: ${await response.text()}`);
  }
  return response.arrayBuffer();
}

await mkdir(outDir, { recursive: true });

for (const [id, text] of cues) {
  const query = await requestJson(
    `${voicevoxUrl}/audio_query?${new URLSearchParams({
      text,
      speaker: String(speaker),
    })}`,
    { method: "POST" },
  );

  query.speedScale = 1.22;
  query.pitchScale = 0;
  query.intonationScale = 0.92;
  query.volumeScale = 1;
  query.prePhonemeLength = 0.08;
  query.postPhonemeLength = 0.08;
  query.pauseLength = 0.2;
  query.pauseLengthScale = 0.72;

  const audio = await requestArrayBuffer(
    `${voicevoxUrl}/synthesis?${new URLSearchParams({ speaker: String(speaker) })}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(query),
    },
  );

  const outPath = path.join(outDir, `${id}.wav`);
  await writeFile(outPath, Buffer.from(audio));
  console.log(`${id}.wav`);
}
