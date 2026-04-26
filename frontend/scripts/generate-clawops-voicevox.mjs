import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const voicevoxUrl = process.env.VOICEVOX_URL ?? "http://127.0.0.1:50021";
const speaker = Number(process.env.VOICEVOX_SPEAKER ?? "30");
const outDir = path.join(process.cwd(), "public/voicevox/clawops");

const cues = [
  ["01-opening", "クローオプスは、オープンクローのエージェントを仕事として動かすピーエムオーエスです。"],
  ["02-chaos", "複数のエージェントが同時に動くと、ログ、タスク、承認待ち、ブロッカーがすぐに散らばります。"],
  ["03-reveal", "クローオプスは散らばった動きを、実行できる構造へ整理します。"],
  ["04-goal", "ファウンダーは、達成したいゴールだけを入力します。ピーエムエージェントが成功条件、制約、承認境界を読み取り、必要な文脈だけをコンテキストパックにします。"],
  ["05-planning", "ピーエムエージェントは、チャットではなくランタイムとして動きます。文脈を作り、仕事を分解し、次のアクションを選びます。"],
  ["06-delegation", "タスクは調査、ライティング、開発、キューエー、オプスへ委譲されます。安全な仕事は進み、危険な操作はインボックスへ送られます。"],
  ["07-work", "ワーク画面では、誰が進み、誰が待ち、どの依存が止めているかをピーエムが監視します。危機になる前に状況が見えます。"],
  ["08-approval", "人間が判断すべきものだけがインボックスに上がります。承認すると、各エージェントが一斉に再開します。"],
  ["09-evidence", "承認にはエビデンスが紐づきます。メモリーグラフが、判断、根拠、下流タスクの関係を覚えます。"],
  ["10-closing", "ピーエムブリーフが次の動きを要約し、クローオプスはエージェントを責任ある実行チームに変えます。"],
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

  query.speedScale = 1.28;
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
