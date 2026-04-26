import { Activity, CheckCircle2, GitBranch, ShieldAlert } from "lucide-react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { WorkCard } from "../components/CardFlow";
import { CameraFrame } from "../components/CameraFrame";
import { Caption } from "../components/Caption";
import { ProductWindow } from "../components/ProductWindow";
import { StatusPill } from "../components/StatusPill";
import { agents, approval, workItems } from "../data/demoState";
import { drawProgress, eased, fade, fadeOut } from "../lib/animation";
import { colors, radii, shadows, typography, type StatusTone } from "../lib/tokens";

type Point = { x: number; y: number };

type BoardCard = {
  agent: (typeof agents)[number];
  item: (typeof workItems)[number];
  from: Point;
  to: Point;
  start: number;
  beforeTone: StatusTone;
  afterTone: StatusTone;
  title: string;
  beforeStatus: string;
  afterStatus: string;
};

const findAgent = (name: string) => {
  const agent = agents.find((item) => item.name === name);
  if (!agent) {
    throw new Error(`Missing agent: ${name}`);
  }
  return agent;
};

const findWorkItem = (title: string) => {
  const item = workItems.find((entry) => entry.title === title);
  if (!item) {
    throw new Error(`Missing work item: ${title}`);
  }
  return item;
};

const columns = [
  { key: "accepted", title: "Accepted", meta: "evidenceつき完了", x: 22 },
  { key: "unblocking", title: "Unblocking", meta: "依存を解除", x: 316 },
  { key: "running", title: "Running", meta: "agentが実行中", x: 610 },
  { key: "review", title: "Review", meta: "リスク前に確認", x: 904 },
] as const;

const boardCards: BoardCard[] = [
  {
    agent: findAgent("Research"),
    item: findWorkItem("調査が受理済み"),
    from: { x: 44, y: 170 },
    to: { x: 44, y: 170 },
    start: 54,
    beforeTone: "success",
    afterTone: "success",
    title: "Research accepted",
    beforeStatus: "accepted",
    afterStatus: "accepted",
  },
  {
    agent: findAgent("Writer"),
    item: findWorkItem("Writerは料金判断待ち"),
    from: { x: 338, y: 170 },
    to: { x: 632, y: 170 },
    start: 146,
    beforeTone: "warn",
    afterTone: "running",
    title: "Writer unblocking",
    beforeStatus: "waiting",
    afterStatus: "running",
  },
  {
    agent: findAgent("Dev"),
    item: findWorkItem("DevはStripe準備中"),
    from: { x: 338, y: 318 },
    to: { x: 632, y: 306 },
    start: 196,
    beforeTone: "danger",
    afterTone: "running",
    title: "Dev unblocking",
    beforeStatus: "blocked",
    afterStatus: "running",
  },
  {
    agent: findAgent("QA"),
    item: findWorkItem("QAはCheckout待ち"),
    from: { x: 338, y: 466 },
    to: { x: 632, y: 442 },
    start: 246,
    beforeTone: "warn",
    afterTone: "running",
    title: "QA unblocking",
    beforeStatus: "waiting",
    afterStatus: "running",
  },
  {
    agent: findAgent("Ops"),
    item: findWorkItem("Opsは公開準備済み"),
    from: { x: 632, y: 574 },
    to: { x: 926, y: 244 },
    start: 304,
    beforeTone: "info",
    afterTone: "warn",
    title: "Ops review",
    beforeStatus: "ready",
    afterStatus: "review",
  },
];

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

function SceneHeader({ frame }: { frame: number }) {
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        right: 0,
        height: 92,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        opacity: fade(frame, 8, 22),
      }}
    >
      <div>
        <div
          style={{
            fontFamily: typography.mono,
            fontSize: 11,
            color: colors.subtle,
            marginBottom: 8,
          }}
        >
          WORK IN MOTION
        </div>
        <div style={{ fontSize: 28, fontWeight: 680, lineHeight: 1.06 }}>
          危機になる前に、進捗が見える。
        </div>
        <div
          style={{
            marginTop: 9,
            fontSize: 14,
            lineHeight: 1.35,
            color: colors.muted,
            width: 620,
          }}
        >
          完了、待機、実行、レビュー待ちが1つの運用画面にまとまる。
        </div>
      </div>

      <div
        style={{
          width: 280,
          borderRadius: radii.md,
          border: `1px solid ${colors.border}`,
          background: colors.surface,
          boxShadow: shadows.soft,
          padding: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <Activity size={17} color={colors.brand} strokeWidth={1.8} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 650 }}>Monitor loop</div>
            <div
              style={{
                marginTop: 2,
                fontFamily: typography.mono,
                fontSize: 10,
                color: colors.subtle,
              }}
            >
              detect / unblock / review
            </div>
          </div>
          <StatusPill tone="running" style={{ marginLeft: "auto" }}>
            live
          </StatusPill>
        </div>
      </div>
    </div>
  );
}

function BoardColumns({ frame }: { frame: number }) {
  return (
    <>
      {columns.map((column, index) => (
        <div
          key={column.key}
          style={{
            position: "absolute",
            left: column.x,
            top: 128,
            width: 268,
            height: 556,
            borderRadius: radii.md,
            border: `1px solid ${colors.border}`,
            background: index % 2 === 0 ? colors.surface : colors.surface2,
            padding: 14,
            opacity: fade(frame, 34 + index * 9, 18),
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 680 }}>{column.title}</div>
              <div
                style={{
                  marginTop: 3,
                  fontFamily: typography.mono,
                  fontSize: 10,
                  color: colors.subtle,
                }}
              >
                {column.meta}
              </div>
            </div>
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                border: `1px solid ${colors.border}`,
                background: colors.surface,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {column.key === "accepted" ? (
                <CheckCircle2 size={15} color={colors.success} strokeWidth={1.8} />
              ) : column.key === "review" ? (
                <ShieldAlert size={15} color={colors.warn} strokeWidth={1.8} />
              ) : (
                <GitBranch size={15} color={colors.muted} strokeWidth={1.8} />
              )}
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

function DependencyLines({ frame }: { frame: number }) {
  return (
    <svg
      width="1204"
      height="750"
      viewBox="0 0 1204 750"
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {boardCards.slice(1, 4).map((card, index) => {
        const progress = drawProgress(frame, card.start + 12, 92);
        const startX = 44 + 238;
        const startY = 170 + 56;
        const endX = card.to.x;
        const endY = card.to.y + 56;
        const d = `M ${startX} ${startY} C ${startX + 76} ${startY + index * 18}, ${endX - 108} ${endY}, ${endX} ${endY}`;

        return (
          <path
            key={card.agent.name}
            d={d}
            pathLength={1}
            stroke={colors.brand}
            strokeWidth={2}
            strokeDasharray={1}
            strokeDashoffset={1 - progress}
            fill="none"
            opacity={0.22 + progress * 0.18}
          />
        );
      })}

      {boardCards.slice(2, 5).map((card, index) => {
        const progress = drawProgress(frame, card.start + 52, 82);
        const d = `M ${card.to.x + 238} ${card.to.y + 56} C ${card.to.x + 292} ${card.to.y + 18}, 880 ${270 + index * 32}, 926 ${300}`;

        return (
          <path
            key={`${card.agent.name}-review`}
            d={d}
            pathLength={1}
            stroke={colors.warn}
            strokeWidth={1.5}
            strokeDasharray={1}
            strokeDashoffset={1 - progress}
            fill="none"
            opacity={0.18 + progress * 0.18}
          />
        );
      })}
    </svg>
  );
}

function MotionWorkCard({ card, frame }: { card: BoardCard; frame: number }) {
  const move = eased(frame, card.start, 102, Easing.inOut(Easing.cubic));
  const x = mix(card.from.x, card.to.x, move);
  const y = mix(card.from.y, card.to.y, move);
  const opacity = fade(frame, card.start - 34, 22);
  const afterOpacity =
    card.beforeStatus === card.afterStatus ? 1 : fade(frame, card.start + 54, 26);
  const beforeOpacity =
    card.beforeStatus === card.afterStatus ? 0 : fadeOut(frame, card.start + 48, 26);
  const lift = interpolate(frame, [card.start, card.start + 54, card.start + 102], [0, -8, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  const baseStyle = {
    width: 238,
    minHeight: 118,
    boxShadow:
      move > 0 && move < 1
        ? "0 16px 34px rgba(0, 0, 0, 0.1)"
        : shadows.soft,
  };

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 238,
        height: 132,
        transform: `translate3d(${x}px, ${y + lift}px, 0)`,
        opacity,
        zIndex: move > 0 && move < 1 ? 8 : 4,
      }}
    >
      {card.beforeStatus === card.afterStatus ? (
        <WorkCard
          title={card.title}
          meta={card.item.detail}
          assignee={card.agent.name}
          status={card.afterStatus}
          tone={card.afterTone}
          style={baseStyle}
        />
      ) : (
        <>
          <WorkCard
            title={card.title}
            meta={card.item.detail}
            assignee={card.agent.name}
            status={card.beforeStatus}
            tone={card.beforeTone}
            style={{ ...baseStyle, opacity: beforeOpacity }}
          />
          <WorkCard
            title={card.title}
            meta={card.item.detail}
            assignee={card.agent.name}
            status={card.afterStatus}
            tone={card.afterTone}
            style={{
              ...baseStyle,
              position: "absolute",
              inset: 0,
              opacity: afterOpacity,
            }}
          />
        </>
      )}
    </div>
  );
}

function ReviewPacket({ frame }: { frame: number }) {
  const opacity = fade(frame, 360, 24);
  const pulse = interpolate(frame, [360, 392, 424], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 926,
        top: 408,
        width: 238,
        borderRadius: radii.md,
        border: `1px solid rgba(183, 121, 31, ${0.24 + pulse * 0.22})`,
        background: colors.warnBg,
        padding: 14,
        opacity,
      }}
    >
      <div style={{ fontFamily: typography.mono, fontSize: 10, color: colors.warn }}>
        OPS REVIEW PACKET
      </div>
      <div style={{ marginTop: 8, fontSize: 13, fontWeight: 650 }}>
        {approval.recommendation}
      </div>
      <div
        style={{
          marginTop: 8,
          color: colors.muted,
          fontSize: 11,
          lineHeight: 1.35,
        }}
      >
        ブロック対象: {approval.blocks}. 公開前にリスクを見える化。
      </div>
    </div>
  );
}

function MonitorStrip({ frame }: { frame: number }) {
  const steps = [
    { label: "Research accepted", tone: "success" as StatusTone, start: 76 },
    { label: "Writer unblocking", tone: "running" as StatusTone, start: 172 },
    { label: "Dev unblocking", tone: "running" as StatusTone, start: 222 },
    { label: "QA unblocking", tone: "running" as StatusTone, start: 272 },
    { label: "Ops review", tone: "warn" as StatusTone, start: 344 },
  ];

  return (
    <div
      style={{
        position: "absolute",
        left: 22,
        right: 22,
        bottom: 18,
        height: 42,
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "0 14px",
        opacity: fade(frame, 398, 24),
      }}
    >
      <div
        style={{
          fontFamily: typography.mono,
          fontSize: 10,
          color: colors.subtle,
          marginRight: 4,
        }}
      >
        PM SIGNALS
      </div>
      {steps.map((step) => (
        <StatusPill
          key={step.label}
          tone={step.tone}
          dot
          style={{ opacity: fade(frame, step.start, 16) }}
        >
          {step.label}
        </StatusPill>
      ))}
    </div>
  );
}

export function WorkMotionScene() {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        background: colors.bg,
        color: colors.fg,
        fontFamily: typography.sans,
      }}
    >
      <CameraFrame
        start={0}
        duration={300}
        scaleFrom={0.988}
        scaleTo={1}
        xFrom={8}
        xTo={-4}
        style={{
          position: "absolute",
          left: 220,
          top: 86,
        }}
      >
        <ProductWindow active="Work" title="Founder HQ" subtitle="Monitoring loop">
          <div style={{ position: "relative", height: "100%", overflow: "hidden" }}>
            <SceneHeader frame={frame} />
            <BoardColumns frame={frame} />
            <DependencyLines frame={frame} />
            {boardCards.map((card) => (
              <MotionWorkCard key={card.agent.name} card={card} frame={frame} />
            ))}
            <ReviewPacket frame={frame} />
            <MonitorStrip frame={frame} />
          </div>
        </ProductWindow>
      </CameraFrame>

      <Caption
        title="危機になる前に、進捗が見える。"
        subtitle="Researchは受理済み。Writer/Dev/QAは解除され、OpsはReviewへ。"
        start={14}
        end={400}
      />
    </AbsoluteFill>
  );
}
