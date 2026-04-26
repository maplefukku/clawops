import type { CSSProperties, ReactNode } from "react";
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  GitBranch,
  LockKeyhole,
  MessageSquare,
  ShieldCheck,
  Waypoints,
} from "lucide-react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { StatusPill } from "../components/StatusPill";
import { agents, goal } from "../data/demoState";
import { drawProgress, enterY, fade, fadeOut } from "../lib/animation";
import {
  colors,
  radii,
  shadows,
  statusTokens,
  typography,
  type StatusTone,
} from "../lib/tokens";

type FragmentLayout = {
  x: number;
  y: number;
  width: number;
  start: number;
  dx: number;
  dy: number;
  rotate: number;
  seed: number;
};

type ActivityFragment = FragmentLayout & {
  eyebrow: string;
  title: string;
  detail: string;
  status: string;
  tone: StatusTone;
};

type LogFragment = FragmentLayout & {
  label: string;
  value: string;
  tone: StatusTone;
  icon: "alert" | "check" | "clock" | "message" | "lock";
};

const fragmentLayouts: FragmentLayout[] = [
  { x: 132, y: 318, width: 336, start: 24, dx: -74, dy: -32, rotate: -3.2, seed: 3 },
  { x: 632, y: 238, width: 326, start: 44, dx: -20, dy: -72, rotate: 2.4, seed: 11 },
  { x: 1254, y: 304, width: 350, start: 62, dx: 78, dy: -38, rotate: 3.4, seed: 19 },
  { x: 1294, y: 660, width: 314, start: 82, dx: 86, dy: 44, rotate: -2.2, seed: 31 },
  { x: 246, y: 704, width: 346, start: 100, dx: -96, dy: 48, rotate: 2.8, seed: 43 },
];

const logFragments: LogFragment[] = [
  {
    label: "BLOCKER",
    value: "pricing direction needed",
    tone: "warn",
    icon: "alert",
    x: 114,
    y: 552,
    width: 310,
    start: 72,
    dx: -42,
    dy: 20,
    rotate: 1.4,
    seed: 5,
  },
  {
    label: "REVIEW",
    value: "production deploy held",
    tone: "danger",
    icon: "lock",
    x: 1120,
    y: 248,
    width: 308,
    start: 92,
    dx: 46,
    dy: -38,
    rotate: -1.8,
    seed: 17,
  },
  {
    label: "SIGNAL",
    value: "competitor scan attached",
    tone: "success",
    icon: "check",
    x: 1456,
    y: 520,
    width: 318,
    start: 116,
    dx: 62,
    dy: 8,
    rotate: 2.1,
    seed: 29,
  },
  {
    label: "WAITING",
    value: "QA queues billing smoke test",
    tone: "info",
    icon: "clock",
    x: 532,
    y: 828,
    width: 338,
    start: 136,
    dx: -16,
    dy: 64,
    rotate: -2.5,
    seed: 37,
  },
  {
    label: "THREAD",
    value: "launch goal stays visible",
    tone: "running",
    icon: "message",
    x: 1136,
    y: 822,
    width: 322,
    start: 154,
    dx: 24,
    dy: 70,
    rotate: 2.6,
    seed: 47,
  },
];

const intelligenceRows: Array<{
  label: string;
  value: string;
  tone: StatusTone;
  icon: ReactNode;
}> = [
  {
    label: "ブロッカーを集約",
    value: "料金、公開、QA",
    tone: "warn",
    icon: <AlertTriangle size={15} color={colors.warn} strokeWidth={1.9} />,
  },
  {
    label: "担当を明確化",
    value: "Writer, Dev, QA",
    tone: "info",
    icon: <Waypoints size={15} color={colors.info} strokeWidth={1.9} />,
  },
  {
    label: "レビューを保護",
    value: "founder承認",
    tone: "danger",
    icon: <ShieldCheck size={15} color={colors.danger} strokeWidth={1.9} />,
  },
  {
    label: "Evidenceを束ねる",
    value: "調査、監査、条件",
    tone: "success",
    icon: <CheckCircle2 size={15} color={colors.success} strokeWidth={1.9} />,
  },
];

export function AgentChaosScene() {
  const frame = useCurrentFrame();
  const activityFragments = agents.map((agent, index) => {
    const layout = fragmentLayouts[index]!;
    const needsApproval = agent.gate.includes("approval");
    return {
      ...layout,
      eyebrow: `${agent.name} agent`,
      title: agent.task,
      detail: needsApproval ? `${agent.permission} needs approval` : agent.role,
      status: agent.status,
      tone: agent.tone,
    };
  });
  const sceneOut = fadeOut(frame, 270, 24);
  const firstCopyOpacity =
    Math.min(fade(frame, 10, 30), sceneOut) *
    interpolate(frame, [154, 236], [1, 0.38], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
  const secondCopyOpacity = Math.min(fade(frame, 152, 34), sceneOut);
  const copyY = enterY(frame, 10, 46, 18, 0);
  const panelAnchor = { x: 960, y: 560 };

  return (
    <AbsoluteFill
      style={{
        background: colors.bg,
        overflow: "hidden",
        color: colors.fg,
        fontFamily: typography.sans,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.76) 0%, rgba(251,251,250,0) 46%), linear-gradient(90deg, rgba(36,36,36,0.045) 1px, transparent 1px), linear-gradient(180deg, rgba(36,36,36,0.035) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 84px 84px, 84px 84px",
        }}
      />

      <div
        style={{
          position: "absolute",
          left: 112,
          top: 86,
          width: 980,
          transform: `translateY(${copyY}px)`,
        }}
      >
        <div
          style={{
            fontSize: 62,
            lineHeight: 1.02,
            fontWeight: 720,
            letterSpacing: 0,
            opacity: firstCopyOpacity,
          }}
        >
          Agentは速い。
        </div>
        <div
          style={{
            marginTop: 8,
            fontSize: 62,
            lineHeight: 1.02,
            fontWeight: 720,
            letterSpacing: 0,
            opacity: secondCopyOpacity,
          }}
        >
          チームにはPMが必要。
        </div>
        <div
          style={{
            marginTop: 18,
            width: 470,
            fontSize: 18,
            lineHeight: 1.42,
            color: colors.muted,
            opacity: Math.min(fade(frame, 190, 28), sceneOut),
          }}
        >
          ClawOpsは、担当・ブロッカー・Evidence・承認を仕事の構造に変える。
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: sceneOut,
        }}
      >
        {activityFragments.map((fragment, index) => (
          <ChaosLine
            key={`${fragment.eyebrow}-line`}
            from={{ x: fragment.x + fragment.width / 2, y: fragment.y + 62 }}
            to={panelAnchor}
            frame={frame}
            start={168 + index * 8}
            tone={fragment.tone}
          />
        ))}
        {logFragments.map((fragment, index) => (
          <ChaosLine
            key={`${fragment.label}-line`}
            from={{ x: fragment.x + fragment.width / 2, y: fragment.y + 30 }}
            to={panelAnchor}
            frame={frame}
            start={190 + index * 8}
            tone={fragment.tone}
          />
        ))}
      </div>

      {activityFragments.map((fragment) => (
        <ActivityCard key={fragment.eyebrow} frame={frame} fragment={fragment} />
      ))}

      {logFragments.map((fragment) => (
        <LogChip key={`${fragment.label}-${fragment.value}`} frame={frame} fragment={fragment} />
      ))}

      <CoordinationPanel frame={frame} />
    </AbsoluteFill>
  );
}

function ActivityCard({
  frame,
  fragment,
}: {
  frame: number;
  fragment: ActivityFragment;
}) {
  const token = statusTokens[fragment.tone];
  const opacity = Math.min(fade(frame, fragment.start, 18), fadeOut(frame, 274, 22));
  const settle = interpolate(frame, [fragment.start, fragment.start + 106], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const driftX = fragment.dx * settle + Math.sin((frame + fragment.seed) / 34) * 3.6;
  const driftY = fragment.dy * settle + Math.cos((frame + fragment.seed) / 41) * 3.2;
  const rotate = fragment.rotate * settle + Math.sin((frame + fragment.seed) / 52) * 0.45;

  return (
    <div
      style={{
        position: "absolute",
        left: fragment.x,
        top: fragment.y,
        width: fragment.width,
        minHeight: 132,
        borderRadius: radii.md,
        border: `1px solid ${token.ring}`,
        background: "rgba(255,255,255,0.92)",
        boxShadow: shadows.soft,
        padding: 16,
        opacity,
        transform: `translate3d(${driftX}px, ${driftY}px, 0) rotate(${rotate}deg)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontFamily: typography.mono,
            fontSize: 10,
            color: colors.subtle,
          }}
        >
          <GitBranch size={13} color={colors.muted} strokeWidth={1.9} />
          {fragment.eyebrow}
        </div>
        <StatusPill tone={fragment.tone}>{fragment.status}</StatusPill>
      </div>
      <div
        style={{
          marginTop: 13,
          fontSize: 16,
          lineHeight: 1.18,
          fontWeight: 660,
          letterSpacing: 0,
        }}
      >
        {fragment.title}
      </div>
      <div
        style={{
          marginTop: 8,
          fontSize: 12,
          lineHeight: 1.35,
          color: colors.muted,
        }}
      >
        {fragment.detail}
      </div>
      <div
        style={{
          marginTop: 14,
          height: 5,
          borderRadius: 99,
          background: colors.surface2,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${(46 + (fragment.seed % 4) * 12) * drawProgress(frame, fragment.start + 22, 58)}%`,
            height: "100%",
            borderRadius: 99,
            background: token.dot,
            opacity: 0.72,
          }}
        />
      </div>
    </div>
  );
}

function LogChip({ frame, fragment }: { frame: number; fragment: LogFragment }) {
  const token = statusTokens[fragment.tone];
  const opacity = Math.min(fade(frame, fragment.start, 16), fadeOut(frame, 274, 22));
  const settle = interpolate(frame, [fragment.start, fragment.start + 92], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const driftX = fragment.dx * settle + Math.sin((frame + fragment.seed) / 37) * 3;
  const driftY = fragment.dy * settle + Math.cos((frame + fragment.seed) / 43) * 2.8;
  const rotate = fragment.rotate * settle + Math.sin((frame + fragment.seed) / 57) * 0.38;

  return (
    <div
      style={{
        position: "absolute",
        left: fragment.x,
        top: fragment.y,
        width: fragment.width,
        minHeight: 62,
        borderRadius: radii.md,
        border: `1px solid ${token.ring}`,
        background: "rgba(255,255,255,0.9)",
        boxShadow: "0 12px 28px rgba(0,0,0,0.06)",
        padding: "12px 14px",
        opacity,
        transform: `translate3d(${driftX}px, ${driftY}px, 0) rotate(${rotate}deg)`,
      }}
    >
      <div style={{ display: "grid", gridTemplateColumns: "24px 1fr", gap: 10 }}>
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: radii.sm,
            background: token.bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: token.fg,
          }}
        >
          <LogIcon icon={fragment.icon} color={token.fg} />
        </div>
        <div>
          <div
            style={{
              fontFamily: typography.mono,
              fontSize: 10,
              color: colors.subtle,
            }}
          >
            {fragment.label}
          </div>
          <div
            style={{
              marginTop: 3,
              fontSize: 13,
              fontWeight: 620,
              lineHeight: 1.25,
            }}
          >
            {fragment.value}
          </div>
        </div>
      </div>
    </div>
  );
}

function CoordinationPanel({ frame }: { frame: number }) {
  const opacity = Math.min(fade(frame, 146, 30), fadeOut(frame, 274, 22));
  const y = enterY(frame, 146, 44, 22, 0);

  return (
    <div
      style={{
        position: "absolute",
        left: 688,
        top: 378,
        width: 548,
        minHeight: 372,
        borderRadius: radii.lg,
        border: `1px solid ${colors.borderStrong}`,
        background: "rgba(255,255,255,0.96)",
        boxShadow: "0 28px 72px rgba(0,0,0,0.13)",
        padding: 20,
        opacity,
        transform: `translateY(${y}px)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: radii.md,
              background: colors.criticalBg,
              border: `1px solid ${colors.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <BrainCircuit size={18} color={colors.brand} strokeWidth={1.9} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 690 }}>PM Intelligence</div>
            <div
              style={{
                marginTop: 3,
                fontFamily: typography.mono,
                fontSize: 10,
                color: colors.subtle,
              }}
            >
              ノイズではなく、運用の文脈
            </div>
          </div>
        </div>
        <StatusPill tone="running">live</StatusPill>
      </div>

      <div
        style={{
          marginTop: 18,
          borderRadius: radii.md,
          border: `1px solid ${colors.border}`,
          background: colors.surface2,
          padding: 14,
        }}
      >
        <div
          style={{
            fontFamily: typography.mono,
            fontSize: 10,
            color: colors.subtle,
            marginBottom: 6,
          }}
        >
          GOAL THREAD
        </div>
        <div style={{ fontSize: 15, fontWeight: 650, lineHeight: 1.25 }}>
          {goal.title}
        </div>
      </div>

      <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
        {intelligenceRows.map((row, index) => (
          <div
            key={row.label}
            style={{
              display: "grid",
              gridTemplateColumns: "26px 1fr auto",
              alignItems: "center",
              gap: 10,
              minHeight: 42,
              borderRadius: radii.sm,
              border: `1px solid ${colors.border}`,
              background: index % 2 === 0 ? colors.surface : colors.surface2,
              padding: "0 10px",
              opacity: fade(frame, 178 + index * 14, 18),
            }}
          >
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: radii.sm,
                background: colors.surface,
                border: `1px solid ${colors.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {row.icon}
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 620 }}>{row.label}</div>
              <div
                style={{
                  marginTop: 2,
                  fontSize: 11,
                  color: colors.muted,
                }}
              >
                {row.value}
              </div>
            </div>
            <StatusPill tone={row.tone} dot={false}>
              整理済み
            </StatusPill>
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: 16,
          display: "flex",
          alignItems: "center",
          gap: 10,
          borderTop: `1px solid ${colors.border}`,
          paddingTop: 14,
          opacity: fade(frame, 250, 22),
        }}
      >
        <LockKeyhole size={16} color={colors.warn} strokeWidth={1.9} />
        <div style={{ fontSize: 13, fontWeight: 640 }}>
          文脈を失う前に、次の判断だけをInboxへ。
        </div>
      </div>
    </div>
  );
}

function ChaosLine({
  from,
  to,
  frame,
  start,
  tone,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  frame: number;
  start: number;
  tone: StatusTone;
}) {
  const token = statusTokens[tone];
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const progress = drawProgress(frame, start, 42);
  const opacity = fade(frame, start, 20) * 0.36;

  return (
    <div
      style={{
        position: "absolute",
        left: from.x,
        top: from.y,
        width: length,
        height: 1,
        background: token.dot,
        opacity,
        transformOrigin: "0 0",
        transform: `rotate(${angle}deg) scaleX(${progress})`,
      }}
    />
  );
}

function LogIcon({ icon, color }: { icon: LogFragment["icon"]; color: string }) {
  const style: CSSProperties = { display: "block" };
  if (icon === "alert") {
    return <AlertTriangle size={14} color={color} strokeWidth={1.9} style={style} />;
  }
  if (icon === "check") {
    return <CheckCircle2 size={14} color={color} strokeWidth={1.9} style={style} />;
  }
  if (icon === "clock") {
    return <Clock3 size={14} color={color} strokeWidth={1.9} style={style} />;
  }
  if (icon === "lock") {
    return <LockKeyhole size={14} color={color} strokeWidth={1.9} style={style} />;
  }
  return <MessageSquare size={14} color={color} strokeWidth={1.9} style={style} />;
}
