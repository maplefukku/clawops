import { ArrowRight, Bot, CheckCircle2, Inbox, UsersRound } from "lucide-react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { WorkCard } from "../components/CardFlow";
import { CameraFrame } from "../components/CameraFrame";
import { Caption } from "../components/Caption";
import { ProductWindow } from "../components/ProductWindow";
import { StatusPill } from "../components/StatusPill";
import { ToolBoundaryGate } from "../components/ToolBoundaryGate";
import { agents } from "../data/demoState";
import { drawProgress, eased, fade, fadeOut } from "../lib/animation";
import { colors, radii, shadows, typography, type StatusTone } from "../lib/tokens";

type Point = { x: number; y: number };
type Route = "pass" | "review" | "inbox";

type DelegationPacket = {
  agent: (typeof agents)[number];
  route: Route;
  source: Point;
  gate: Point;
  destination: Point;
  start: number;
  label: string;
  tone: StatusTone;
};

const loosePositions: Point[] = [
  { x: 56, y: 118 },
  { x: 334, y: 90 },
  { x: 596, y: 132 },
  { x: 822, y: 82 },
  { x: 996, y: 132 },
];

const laneDestinations: Point[] = [
  { x: 878, y: 278 },
  { x: 878, y: 344 },
  { x: 878, y: 476 },
  { x: 878, y: 542 },
];

const packets: DelegationPacket[] = agents.map((agent, index) => {
  const route: Route =
    agent.permission === "Production deploy"
      ? "inbox"
      : agent.gate === "allowed"
        ? "pass"
        : "review";
  const passIndex = agents
    .slice(0, index)
    .filter((item) => item.permission !== "Production deploy").length;

  return {
    agent,
    route,
    source: { x: 24, y: 268 + index * 62 },
    gate: { x: 492, y: 318 + index * 24 },
    destination:
      route === "inbox"
        ? { x: 878, y: 590 }
        : laneDestinations[passIndex] ?? laneDestinations[laneDestinations.length - 1]!,
    start: 178 + index * 54,
    label:
      route === "inbox"
        ? "Route to Inbox"
        : route === "review"
          ? "Review gate"
          : "Passed boundary",
    tone: route === "inbox" ? "danger" : route === "review" ? "warn" : "success",
  };
});

const routeColor = (route: Route) => {
  if (route === "inbox") {
    return colors.danger;
  }
  if (route === "review") {
    return colors.warn;
  }
  return colors.success;
};

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

const pointOnRoute = (packet: DelegationPacket, amount: number): Point => {
  if (amount < 0.5) {
    const local = amount / 0.5;
    return {
      x: mix(packet.source.x, packet.gate.x, local),
      y: mix(packet.source.y, packet.gate.y, local),
    };
  }

  const local = (amount - 0.5) / 0.5;
  const curve = packet.route === "inbox" ? Math.sin(local * Math.PI) * 56 : 0;

  return {
    x: mix(packet.gate.x, packet.destination.x, local),
    y: mix(packet.gate.y, packet.destination.y, local) + curve,
  };
};

function DelegationHeader({ frame }: { frame: number }) {
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        right: 0,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        opacity: fade(frame, 8, 24),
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
          DELEGATION RUN
        </div>
        <div style={{ fontSize: 28, lineHeight: 1.05, fontWeight: 680 }}>
          OpenClaw agentsがチームになる。
        </div>
        <div
          style={{
            marginTop: 9,
            color: colors.muted,
            fontSize: 14,
            lineHeight: 1.35,
            width: 520,
          }}
        >
          GoalはTask Contractへ分解され、Tool Boundaryを通って、
          適切な専門Agentへ流れる。
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 12px",
          borderRadius: radii.md,
          border: `1px solid ${colors.border}`,
          background: colors.surface,
          boxShadow: shadows.soft,
        }}
      >
        <UsersRound size={17} color={colors.brand} strokeWidth={1.8} />
        <div>
          <div style={{ fontSize: 12, fontWeight: 650 }}>Team formation</div>
          <div
            style={{
              marginTop: 2,
              fontFamily: typography.mono,
              fontSize: 10,
              color: colors.subtle,
            }}
          >
            5 agents / 境界つき実行
          </div>
        </div>
        <StatusPill tone="running">live</StatusPill>
      </div>
    </div>
  );
}

function AgentTile({
  agent,
  index,
  frame,
}: {
  agent: (typeof agents)[number];
  index: number;
  frame: number;
}) {
  const align = eased(frame, 52 + index * 8, 72, Easing.inOut(Easing.cubic));
  const from = loosePositions[index] ?? loosePositions[0]!;
  const to = { x: 12 + index * 226, y: 110 };
  const x = mix(from.x, to.x, align);
  const y = mix(from.y, to.y, align);
  const opacity = fade(frame, 24 + index * 8, 18);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 204,
        height: 76,
        transform: `translate3d(${x}px, ${y}px, 0)`,
        opacity,
        borderRadius: radii.md,
        border: `1px solid ${align > 0.7 ? colors.borderStrong : colors.border}`,
        background: colors.surface,
        boxShadow: align > 0.6 ? shadows.soft : "0 4px 16px rgba(0,0,0,0.04)",
        padding: 13,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        <span
          style={{
            width: 26,
            height: 26,
            borderRadius: 7,
            border: `1px solid ${colors.border}`,
            background: align > 0.62 ? colors.criticalBg : colors.surface2,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Bot size={15} color={colors.brand} strokeWidth={1.8} />
        </span>
        <div>
          <div style={{ fontSize: 13, fontWeight: 650 }}>{agent.name}</div>
          <div
            style={{
              marginTop: 2,
              fontSize: 10,
              color: colors.subtle,
              fontFamily: typography.mono,
            }}
          >
            {agent.status}
          </div>
        </div>
      </div>
      <div
        style={{
          marginTop: 8,
          fontSize: 11,
          color: colors.muted,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {agent.role}
      </div>
    </div>
  );
}

function TaskStack({ frame }: { frame: number }) {
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 246,
        width: 312,
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        padding: 16,
        opacity: fade(frame, 126, 24),
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 650 }}>Task Contracts</div>
          <div
            style={{
              marginTop: 3,
              fontSize: 10,
              color: colors.subtle,
              fontFamily: typography.mono,
            }}
          >
            PM planから生成
          </div>
        </div>
        <StatusPill tone="info">ready</StatusPill>
      </div>
      <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
        {agents.map((agent, index) => (
          <div
            key={agent.name}
            style={{
              display: "grid",
              gridTemplateColumns: "1fr auto",
              alignItems: "center",
              gap: 8,
              height: 46,
              borderRadius: radii.sm,
              background: index % 2 === 0 ? colors.surface2 : colors.surface,
              border: `1px solid ${colors.border}`,
              padding: "0 10px",
              opacity: fade(frame, 142 + index * 10, 14),
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 610 }}>{agent.task}</div>
              <div
                style={{
                  marginTop: 2,
                  fontFamily: typography.mono,
                  fontSize: 9,
                  color: colors.subtle,
                }}
              >
                {agent.name.toLowerCase()} / {agent.permission.toLowerCase()}
              </div>
            </div>
            <ArrowRight size={14} color={colors.subtle} strokeWidth={1.8} />
          </div>
        ))}
      </div>
    </div>
  );
}

function RouteMap({ frame }: { frame: number }) {
  return (
    <svg
      width="1204"
      height="750"
      viewBox="0 0 1204 750"
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {packets.map((packet) => {
        const routeProgress = drawProgress(frame, packet.start, 116);
        const source = { x: packet.source.x + 238, y: packet.source.y + 54 };
        const gate = { x: packet.gate.x + 130, y: packet.gate.y + 26 };
        const dest = {
          x: packet.destination.x + (packet.route === "inbox" ? 54 : 20),
          y: packet.destination.y + 54,
        };
        const d =
          packet.route === "inbox"
            ? `M ${source.x} ${source.y} C ${gate.x - 42} ${source.y}, ${gate.x - 22} ${gate.y}, ${gate.x} ${gate.y} S ${dest.x - 138} ${dest.y + 92}, ${dest.x} ${dest.y}`
            : `M ${source.x} ${source.y} C ${gate.x - 42} ${source.y}, ${gate.x - 22} ${gate.y}, ${gate.x} ${gate.y} S ${dest.x - 128} ${dest.y}, ${dest.x} ${dest.y}`;

        return (
          <path
            key={packet.agent.name}
            d={d}
            pathLength={1}
            stroke={routeColor(packet.route)}
            strokeWidth={2}
            strokeDasharray={1}
            strokeDashoffset={1 - routeProgress}
            fill="none"
            opacity={0.34}
          />
        );
      })}
    </svg>
  );
}

function BoundaryScan({ frame }: { frame: number }) {
  const scan = interpolate(frame, [172, 430], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const opacity = Math.min(fade(frame, 170, 16), fadeOut(frame, 440, 24));

  return (
    <div
      style={{
        position: "absolute",
        left: 12,
        right: 12,
        top: 24 + scan * 248,
        height: 1,
        background: colors.brand,
        opacity: opacity * 0.34,
        boxShadow: `0 0 16px ${colors.brand}`,
      }}
    />
  );
}

function LanePanel({ frame }: { frame: number }) {
  const passPackets = packets.filter((packet) => packet.route !== "inbox");
  const inboxPacket = packets.find((packet) => packet.route === "inbox");

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 852,
          top: 236,
          width: 328,
          borderRadius: radii.md,
          border: `1px solid ${colors.border}`,
          background: colors.surface,
          padding: 16,
          opacity: fade(frame, 232, 24),
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 650 }}>Specialist lanes</div>
            <div
              style={{
                marginTop: 3,
                fontFamily: typography.mono,
                fontSize: 10,
                color: colors.subtle,
              }}
            >
              安全な仕事はそのまま進む
            </div>
          </div>
          <StatusPill tone="success">passing</StatusPill>
        </div>
        <div style={{ marginTop: 16, display: "grid", gap: 8 }}>
          {passPackets.map((packet, index) => {
            const visible = fade(frame, packet.start + 86, 18);
            return (
              <div
                key={packet.agent.name}
                style={{
                  minHeight: 52,
                  borderRadius: radii.sm,
                  border: `1px solid ${colors.border}`,
                  background: colors.surface2,
                  padding: "9px 10px",
                  opacity: visible,
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: 8,
                  alignItems: "center",
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 620 }}>
                    {packet.agent.name}
                  </div>
                  <div
                    style={{
                      marginTop: 3,
                      fontSize: 10,
                      color: colors.muted,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {packet.agent.task}
                  </div>
                </div>
                <CheckCircle2
                  size={16}
                  color={index === passPackets.length - 1 ? colors.warn : colors.success}
                  strokeWidth={1.8}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 852,
          top: 612,
          width: 328,
          height: 86,
          borderRadius: radii.md,
          border: `1px solid ${colors.danger}`,
          background: colors.dangerBg,
          padding: 15,
          opacity: fade(frame, (inboxPacket?.start ?? 286) + 78, 24),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Inbox size={18} color={colors.danger} strokeWidth={1.8} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 680 }}>Founder Inbox</div>
            <div
              style={{
                marginTop: 3,
                fontFamily: typography.mono,
                fontSize: 10,
                color: colors.danger,
              }}
            >
              本番デプロイは承認が必要
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function FloatingPacket({ packet, frame }: { packet: DelegationPacket; frame: number }) {
  const amount = eased(frame, packet.start, 112, Easing.inOut(Easing.cubic));
  const point = pointOnRoute(packet, amount);
  const opacity = Math.min(
    fade(frame, packet.start - 10, 16),
    fadeOut(frame, packet.start + 136, 28),
  );
  const emphasis = interpolate(frame, [packet.start + 44, packet.start + 68], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        transform: `translate3d(${point.x}px, ${point.y}px, 0) scale(${1 - emphasis * 0.018})`,
        opacity,
        zIndex: packet.route === "inbox" ? 8 : 6,
      }}
    >
      <WorkCard
        title={packet.agent.task}
        meta={packet.agent.role}
        assignee={packet.agent.name}
        status={packet.label}
        tone={packet.tone}
        style={{
          width: 238,
          minHeight: 108,
          borderColor:
            packet.route === "inbox"
              ? "rgba(197, 48, 48, 0.34)"
              : packet.route === "review"
                ? "rgba(183, 121, 31, 0.34)"
                : "rgba(47, 158, 104, 0.26)",
        }}
      />
    </div>
  );
}

export function DelegationScene() {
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
        duration={360}
        scaleFrom={0.982}
        scaleTo={1}
        yFrom={10}
        yTo={-4}
        style={{
          position: "absolute",
          left: 220,
          top: 86,
        }}
      >
        <ProductWindow active="Agents" title="Founder HQ" subtitle="Delegation loop">
          <div style={{ position: "relative", height: "100%", overflow: "hidden" }}>
            <DelegationHeader frame={frame} />

            {agents.map((agent, index) => (
              <AgentTile
                key={agent.name}
                agent={agent}
                index={index}
                frame={frame}
              />
            ))}

            <TaskStack frame={frame} />
            <RouteMap frame={frame} />

            <div
              style={{
                position: "absolute",
                left: 410,
                top: 252,
                width: 352,
                opacity: fade(frame, 138, 22),
                filter: "drop-shadow(0 14px 28px rgba(0, 0, 0, 0.07))",
                zIndex: 5,
              }}
            >
              <ToolBoundaryGate start={164} />
              <BoundaryScan frame={frame} />
            </div>

            <LanePanel frame={frame} />

            {packets.map((packet) => (
              <FloatingPacket key={packet.agent.name} packet={packet} frame={frame} />
            ))}

            <div
              style={{
                position: "absolute",
                left: 334,
                bottom: 16,
                display: "flex",
                alignItems: "center",
                gap: 10,
                opacity: fade(frame, 496, 24),
              }}
            >
              <StatusPill tone="success">安全なタスクは通過</StatusPill>
              <StatusPill tone="danger">本番公開はInboxへ</StatusPill>
            </div>
          </div>
        </ProductWindow>
      </CameraFrame>

      <Caption
        title="OpenClaw agentsがチームになる。"
        subtitle="Toolを触る前に、権限境界を通って仕事が流れる。"
        start={18}
        end={520}
      />
    </AbsoluteFill>
  );
}
