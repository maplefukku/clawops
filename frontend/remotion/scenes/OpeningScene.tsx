import type { ReactNode } from "react";
import {
  ArrowRight,
  CheckCircle2,
  CircleDot,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { ConnectorLine, WorkCard } from "../components/CardFlow";
import { ContextPackPanel } from "../components/ContextPackPanel";
import { PMQualityMetrics } from "../components/PMQualityMetrics";
import { ProductWindow } from "../components/ProductWindow";
import { StatusPill } from "../components/StatusPill";
import { agents, goal, workItems } from "../data/demoState";
import { drawProgress, enterY, fade, fadeOut } from "../lib/animation";
import { colors, radii, shadows, typography, type StatusTone } from "../lib/tokens";

const missionSignals: Array<{
  label: string;
  value: string;
  tone: StatusTone;
}> = [
  { label: "Goal", value: "明確", tone: "success" },
  { label: "Context", value: "圧縮済み", tone: "info" },
  { label: "Review gates", value: "保持", tone: "warn" },
  { label: "Next move", value: "選択済み", tone: "running" },
];

const openingWork = workItems.slice(0, 3);

export function OpeningScene() {
  const frame = useCurrentFrame();
  const sceneOut = fadeOut(frame, 184, 22);
  const brandOpacity = Math.min(fade(frame, 8, 34), sceneOut);
  const brandY = enterY(frame, 8, 48, 18, 0);
  const windowOpacity = Math.min(fade(frame, 48, 46), sceneOut);
  const windowScale = interpolate(frame, [42, 118], [0.835, 0.88], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const windowY =
    enterY(frame, 42, 72, 44, 0) +
    interpolate(frame, [138, 210], [0, -10], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
  const quietLine = drawProgress(frame, 86, 92);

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
            "linear-gradient(180deg, rgba(255,255,255,0.72) 0%, rgba(251,251,250,0) 42%), linear-gradient(90deg, rgba(36,36,36,0.045) 1px, transparent 1px), linear-gradient(180deg, rgba(36,36,36,0.035) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 96px 96px, 96px 96px",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 132,
          top: 86,
          width: 540,
          opacity: brandOpacity,
          transform: `translateY(${brandY}px)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: radii.md,
              background: colors.brand,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 14px 32px rgba(0,0,0,0.12)",
            }}
          >
            <Sparkles size={17} color={colors.surface} strokeWidth={1.8} />
          </div>
          <div
            style={{
              fontFamily: typography.mono,
              fontSize: 12,
              color: colors.muted,
            }}
          >
            AGENTIC TEAMを動かすPM OS
          </div>
        </div>
        <div
          style={{
            marginTop: 14,
            fontSize: 70,
            lineHeight: 0.94,
            fontWeight: 720,
            letterSpacing: 0,
          }}
        >
          ClawOps
        </div>
        <div
          style={{
            marginTop: 12,
            fontSize: 28,
            lineHeight: 1.08,
            color: colors.muted,
            fontWeight: 560,
            letterSpacing: 0,
          }}
        >
          OpenClaw agentsのAutonomous PM OS
        </div>
        <div
          style={{
            marginTop: 20,
            width: 392,
            height: 1,
            background: colors.border,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${quietLine * 100}%`,
              height: 1,
              background: colors.brand,
              opacity: 0.38,
            }}
          />
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 220,
          top: 218,
          width: 1480,
          height: 860,
          opacity: windowOpacity,
          transform: `translateY(${windowY}px) scale(${windowScale})`,
          transformOrigin: "center center",
        }}
      >
        <ProductWindow
          active="PM"
          title="ClawOps"
          subtitle="Autonomous PM OS"
          style={{
            boxShadow: "0 34px 86px rgba(24, 24, 22, 0.16)",
          }}
        >
          <OpeningDashboard frame={frame} />
        </ProductWindow>
      </div>
    </AbsoluteFill>
  );
}

function OpeningDashboard({ frame }: { frame: number }) {
  const goalProgress = drawProgress(frame, 112, 116);

  return (
    <div
      style={{
        height: "100%",
        display: "grid",
        gridTemplateRows: "auto 1fr",
        gap: 20,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 24,
          opacity: fade(frame, 72, 24),
        }}
      >
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              fontFamily: typography.mono,
              fontSize: 11,
              color: colors.subtle,
              marginBottom: 9,
            }}
          >
            <CircleDot size={13} color={colors.running} strokeWidth={2} />
            ACTIVE GOAL
          </div>
          <div
            style={{
              fontSize: 31,
              lineHeight: 1.06,
              fontWeight: 690,
              letterSpacing: 0,
            }}
          >
            {goal.title}
          </div>
          <div
            style={{
              marginTop: 9,
              width: 690,
              fontSize: 14,
              lineHeight: 1.4,
              color: colors.muted,
            }}
          >
            {goal.outcome}
          </div>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "auto auto",
            gap: 8,
          }}
        >
          <StatusPill tone="running">PM OS coordinating</StatusPill>
          <StatusPill tone="warn">{goal.deadline}</StatusPill>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 360px",
          gap: 20,
          minHeight: 0,
        }}
      >
        <section style={{ display: "grid", gridTemplateRows: "auto auto 1fr", gap: 16 }}>
          <div
            style={{
              borderRadius: radii.md,
              border: `1px solid ${colors.border}`,
              background: colors.surface,
              boxShadow: shadows.soft,
              padding: 20,
              opacity: fade(frame, 88, 24),
              transform: `translateY(${enterY(frame, 88, 34, 12, 0)}px)`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: radii.md,
                  background: colors.criticalBg,
                  border: `1px solid ${colors.border}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ShieldCheck size={17} color={colors.brand} strokeWidth={1.9} />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 660 }}>静かな実行レイヤー</div>
                <div
                  style={{
                    marginTop: 3,
                    fontSize: 12,
                    color: colors.muted,
                    lineHeight: 1.35,
                  }}
                >
                  計画、担当、Evidence、承認を1つの流れで保つ。
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: 18,
                height: 8,
                borderRadius: 99,
                background: colors.surface2,
                overflow: "hidden",
                border: `1px solid ${colors.border}`,
              }}
            >
              <div
                style={{
                  width: `${72 * goalProgress}%`,
                  height: "100%",
                  borderRadius: 99,
                  background: colors.brand,
                  opacity: 0.86,
                }}
              />
            </div>

            <div
              style={{
                marginTop: 18,
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: 10,
              }}
            >
              {missionSignals.map((signal, index) => (
                <div
                  key={signal.label}
                  style={{
                    minHeight: 66,
                    borderRadius: radii.sm,
                    border: `1px solid ${colors.border}`,
                    background: index % 2 === 0 ? colors.surface2 : colors.surface,
                    padding: 12,
                    opacity: fade(frame, 112 + index * 10, 16),
                  }}
                >
                  <div
                    style={{
                      fontFamily: typography.mono,
                      fontSize: 10,
                      color: colors.subtle,
                      marginBottom: 8,
                    }}
                  >
                    {signal.label}
                  </div>
                  <StatusPill tone={signal.tone}>{signal.value}</StatusPill>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              opacity: fade(frame, 136, 24),
              transform: `translateY(${enterY(frame, 136, 34, 14, 0)}px)`,
            }}
          >
            {openingWork.map((item, index) => (
              <div
                key={item.title}
                style={{ display: "flex", alignItems: "center" }}
              >
                <WorkCard
                  title={item.title}
                  meta={item.detail}
                  assignee={agents[index]?.name ?? "PM"}
                  status={item.after}
                  tone={item.tone}
                  style={{
                    width: 216,
                    minHeight: 120,
                    boxShadow: "0 10px 26px rgba(0,0,0,0.055)",
                  }}
                />
                {index < openingWork.length - 1 ? (
                  <ConnectorLine
                    width={48}
                    progress={drawProgress(frame, 154 + index * 18, 34)}
                    style={{ margin: "0 10px" }}
                  />
                ) : null}
              </div>
            ))}
          </div>

          <div
            style={{
              alignSelf: "end",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
              opacity: fade(frame, 172, 22),
            }}
          >
            <QuietStat
              icon={<CheckCircle2 size={16} color={colors.success} strokeWidth={1.9} />}
              label="Agent work"
              value="文脈つきで進行"
            />
            <QuietStat
              icon={<ArrowRight size={16} color={colors.brand} strokeWidth={1.9} />}
              label="Human attention"
              value="判断だけに集中"
            />
          </div>
        </section>

        <aside style={{ display: "grid", alignContent: "start", gap: 14 }}>
          <ContextPackPanel start={112} />
          <PMQualityMetrics start={166} />
        </aside>
      </div>
    </div>
  );
}

function QuietStat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div
      style={{
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        padding: 14,
        display: "flex",
        alignItems: "center",
        gap: 11,
      }}
    >
      <div
        style={{
          width: 30,
          height: 30,
          borderRadius: radii.sm,
          background: colors.surface2,
          border: `1px solid ${colors.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 12, color: colors.muted }}>{label}</div>
        <div style={{ marginTop: 3, fontSize: 13, fontWeight: 630 }}>{value}</div>
      </div>
    </div>
  );
}
