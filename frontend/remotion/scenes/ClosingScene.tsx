import type { CSSProperties } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { ConnectorLine } from "../components/CardFlow";
import { StatusPill } from "../components/StatusPill";
import { agents, evidence, qualityMetrics } from "../data/demoState";
import { drawProgress, enterY, fade, fadeOut } from "../lib/animation";
import { colors, radii, shadows, typography, type StatusTone } from "../lib/tokens";

const closingCopy = "ClawOpsは、agentsを責任ある実行チームに変える。";
const hackathonCopy = "Built with OpenClaw for Camel OpenClaw Hackathon";

const reviewCoverage = qualityMetrics.find(
  (metric) => metric.label === "Review gate coverage",
);
const missedApproval = qualityMetrics.find(
  (metric) => metric.label === "Missed approval",
);

const closingSignals: Array<{
  label: string;
  value: string;
  tone: StatusTone;
}> = [
  { label: "Agents", value: `${agents.length} assigned`, tone: "running" },
  { label: "Evidence", value: `${evidence.length} linked`, tone: "info" },
  {
    label: "Review gates",
    value: `${reviewCoverage?.value ?? 91}% covered`,
    tone: "success",
  },
  {
    label: "Missed approval",
    value: String(missedApproval?.value ?? 0),
    tone: "success",
  },
];

function LedgerLine({
  y,
  start,
  width = 1540,
}: {
  y: number;
  start: number;
  width?: number;
}) {
  const frame = useCurrentFrame();
  const progress = drawProgress(frame, start, 56);

  return (
    <div
      style={{
        position: "absolute",
        left: (1920 - width) / 2,
        top: y,
        width,
        height: 1,
        background: colors.border,
        opacity: 0.58,
      }}
    >
      <div
        style={{
          width: `${progress * 100}%`,
          height: 1,
          background: colors.brand,
          opacity: 0.28,
        }}
      />
    </div>
  );
}

function SignalStrip({ frame }: { frame: number }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gap: 10,
        width: 860,
        opacity: fade(frame, 24, 26),
        transform: `translateY(${enterY(frame, 24, 34, 10, 0)}px)`,
      }}
    >
      {closingSignals.map((signal, index) => (
        <div
          key={signal.label}
          style={{
            minHeight: 72,
            borderRadius: radii.md,
            border: `1px solid ${colors.border}`,
            background: "rgba(255, 255, 255, 0.72)",
            boxShadow: index === 0 ? shadows.soft : "none",
            padding: "14px 15px",
            opacity: fade(frame, 30 + index * 7, 18),
          }}
        >
          <div
            style={{
              fontFamily: typography.mono,
              fontSize: 10,
              lineHeight: 1,
              color: colors.subtle,
            }}
          >
            {signal.label}
          </div>
          <div
            style={{
              marginTop: 11,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <span
              style={{
                fontSize: 17,
                fontWeight: 640,
                color: colors.fg,
                lineHeight: 1,
              }}
            >
              {signal.value}
            </span>
            <StatusPill tone={signal.tone} dot={index !== 3}>
              {index === 3 ? "0" : "ok"}
            </StatusPill>
          </div>
        </div>
      ))}
    </div>
  );
}

function AgentRail({ frame }: { frame: number }) {
  const railProgress = drawProgress(frame, 70, 52);

  return (
    <div
      style={{
        position: "relative",
        width: 1030,
        height: 132,
        marginTop: 54,
        opacity: fade(frame, 58, 24),
      }}
    >
      <ConnectorLine
        width={820}
        progress={railProgress}
        style={{
          position: "absolute",
          left: 105,
          top: 42,
          opacity: 0.78,
        }}
      />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${agents.length}, 1fr)`,
          gap: 18,
          position: "relative",
          zIndex: 2,
        }}
      >
        {agents.map((agent, index) => {
          const itemStart = 66 + index * 8;
          const opacity = fade(frame, itemStart, 18);
          const y = enterY(frame, itemStart, 26, 10, 0);

          return (
            <div
              key={agent.name}
              style={{
                height: 112,
                borderRadius: radii.md,
                border: `1px solid ${colors.border}`,
                background: colors.surface,
                boxShadow: index === 2 ? shadows.soft : "none",
                padding: 15,
                opacity,
                transform: `translateY(${y}px)`,
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 999,
                  border: `1px solid ${colors.borderStrong}`,
                  background: agent.gate.includes("approval")
                    ? colors.warnBg
                    : colors.successBg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 11,
                }}
              >
                {agent.gate.includes("approval") ? (
                  <ShieldCheck size={15} color={colors.warn} strokeWidth={1.8} />
                ) : (
                  <CheckCircle2
                    size={15}
                    color={colors.success}
                    strokeWidth={1.8}
                  />
                )}
              </div>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 650,
                  lineHeight: 1,
                  color: colors.fg,
                }}
              >
                {agent.name}
              </div>
              <div
                style={{
                  marginTop: 8,
                  fontFamily: typography.mono,
                  fontSize: 10,
                  lineHeight: 1.2,
                  color: colors.subtle,
                }}
              >
                {agent.status} / {agent.gate}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const edgeLabelStyle: CSSProperties = {
  position: "absolute",
  fontFamily: typography.mono,
  fontSize: 10,
  lineHeight: 1,
  color: colors.subtle,
  opacity: 0.82,
};

export function ClosingScene() {
  const frame = useCurrentFrame();
  const sceneOpacity = Math.min(fade(frame, 0, 28), fadeOut(frame, 132, 18));
  const cameraScale = interpolate(frame, [0, 150], [1.012, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const gridX = interpolate(frame, [0, 150], [-16, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const titleOpacity = fade(frame, 36, 32);
  const titleY = enterY(frame, 36, 40, 18, 0);
  const footerOpacity = fade(frame, 96, 28);

  return (
    <AbsoluteFill
      style={{
        background: colors.bg,
        color: colors.fg,
        fontFamily: typography.sans,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          opacity: sceneOpacity,
          transform: `scale(${cameraScale})`,
          transformOrigin: "center center",
        }}
      >
        <AbsoluteFill
          style={{
            backgroundImage: `
              linear-gradient(${colors.line} 1px, transparent 1px),
              linear-gradient(90deg, ${colors.line} 1px, transparent 1px)
            `,
            backgroundSize: "96px 96px",
            backgroundPosition: `${gridX}px 0`,
            opacity: 0.36,
          }}
        />
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(180deg, rgba(251, 251, 250, 0.9) 0%, rgba(251, 251, 250, 0.48) 45%, rgba(251, 251, 250, 0.92) 100%)",
          }}
        />

        <LedgerLine y={164} start={6} />
        <LedgerLine y={916} start={14} />

        <div style={{ ...edgeLabelStyle, left: 190, top: 132 }}>
          CLAWOPS / OPERATING TEAM
        </div>
        <div style={{ ...edgeLabelStyle, right: 190, top: 132 }}>
          ACCOUNTABILITY RECORDED
        </div>
        <div style={{ ...edgeLabelStyle, left: 190, bottom: 132 }}>
          HUMAN GATES PRESERVED
        </div>
        <div style={{ ...edgeLabelStyle, right: 190, bottom: 132 }}>
          EVIDENCE ATTACHED
        </div>

        <div
          style={{
            position: "absolute",
            inset: "196px 0 0",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <SignalStrip frame={frame} />

          <div
            style={{
              width: 1120,
              marginTop: 66,
              textAlign: "center",
              opacity: titleOpacity,
              transform: `translateY(${titleY}px)`,
            }}
          >
            <div
              style={{
                fontFamily: typography.mono,
                fontSize: 12,
                lineHeight: 1,
                color: colors.subtle,
                marginBottom: 22,
              }}
            >
          FINAL STATE
            </div>
            <div
              style={{
                fontSize: 66,
                lineHeight: 1.06,
                fontWeight: 660,
                letterSpacing: 0,
              }}
            >
              {closingCopy}
            </div>
          </div>

          <AgentRail frame={frame} />

          <div
            style={{
              marginTop: 36,
              width: 660,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 14,
              opacity: footerOpacity,
              transform: `translateY(${enterY(frame, 96, 34, 10, 0)}px)`,
            }}
          >
            <div
              style={{
                width: 54,
                height: 1,
                background: colors.borderStrong,
              }}
            />
            <div
              style={{
                fontSize: 18,
                lineHeight: 1.25,
                color: colors.muted,
              }}
            >
              {hackathonCopy}
            </div>
            <div
              style={{
                width: 54,
                height: 1,
                background: colors.borderStrong,
              }}
            />
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
