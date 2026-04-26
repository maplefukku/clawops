import { ArrowRight, CheckCircle2, GitBranch, Layers3, Route } from "lucide-react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ConnectorLine } from "../components/CardFlow";
import { CameraFrame } from "../components/CameraFrame";
import { PMRuntimeRail } from "../components/PMRuntimeRail";
import { ProductWindow } from "../components/ProductWindow";
import { StatusPill } from "../components/StatusPill";
import { goal, planningNodes } from "../data/demoState";
import { drawProgress, enterX, enterY, fade } from "../lib/animation";
import { colors, radii, shadows, typography, type StatusTone } from "../lib/tokens";

type HierarchyStage = {
  type: string;
  title: string;
  meta: string;
  tone: StatusTone;
  status: string;
};

const stages: HierarchyStage[] = [
  {
    type: "Goal",
    title: goal.title,
    meta: goal.outcome,
    tone: "critical",
    status: "source",
  },
  ...planningNodes.map((node, index) => {
    const statuses = ["derived", "scoped", "contracted", "assigned", "review gate"] as const;
    return {
      ...node,
      status: statuses[index] ?? "derived",
    };
  }),
];

function BreadcrumbTrail({ start }: { start: number }) {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        height: 44,
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        display: "flex",
        alignItems: "center",
        padding: "0 14px",
        boxShadow: shadows.soft,
        opacity: fade(frame, start, 20),
      }}
    >
      {stages.map((stage, index) => (
        <div key={stage.type} style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              height: 26,
              borderRadius: 999,
              border: `1px solid ${colors.border}`,
              background: index === 0 ? colors.criticalBg : colors.surface2,
              color: index === 0 ? colors.fg : colors.muted,
              display: "flex",
              alignItems: "center",
              padding: "0 10px",
              fontSize: 11,
              fontWeight: index === 0 ? 650 : 560,
              opacity: fade(frame, start + index * 10, 14),
            }}
          >
            {stage.type}
          </div>
          {index < stages.length - 1 ? (
            <ConnectorLine
              width={38}
              progress={drawProgress(frame, start + 8 + index * 12, 22)}
              style={{ margin: "0 8px" }}
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}

function VerticalConnector({ start }: { start: number }) {
  const frame = useCurrentFrame();
  const progress = drawProgress(frame, start, 24);

  return (
    <div
      style={{
        height: 14,
        marginLeft: 71,
        display: "flex",
        alignItems: "center",
        gap: 9,
        opacity: fade(frame, start, 14),
      }}
    >
      <div
        style={{
          width: 1,
          height: 14,
          background: colors.border,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: 1,
            height: 14 * progress,
            background: colors.brand,
            opacity: 0.44,
          }}
        />
      </div>
      <ArrowRight
        size={13}
        color={colors.subtle}
        strokeWidth={1.8}
        style={{ transform: "rotate(90deg)", opacity: progress }}
      />
    </div>
  );
}

function HierarchyCard({
  stage,
  index,
  start,
}: {
  stage: HierarchyStage;
  index: number;
  start: number;
}) {
  const frame = useCurrentFrame();
  const opacity = fade(frame, start, 18);
  const x = enterX(frame, start, 28, 28, 0);
  const activeWindow = interpolate(
    frame,
    [start + 10, start + 28, start + 72, start + 94],
    [0, 1, 1, index === stages.length - 1 ? 1 : 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );
  const isReview = stage.type === "Review Contract";

  return (
    <div
      style={{
        minHeight: 58,
        borderRadius: radii.md,
        border: `1px solid ${
          activeWindow > 0.5 ? colors.borderStrong : colors.border
        }`,
        background: activeWindow > 0.5 ? colors.surface : colors.surface2,
        boxShadow:
          activeWindow > 0.5
            ? "0 12px 28px rgba(0, 0, 0, 0.07)"
            : "none",
        display: "grid",
        gridTemplateColumns: "96px 1fr auto",
        alignItems: "center",
        gap: 14,
        padding: "9px 12px",
        opacity,
        transform: `translateX(${x}px)`,
      }}
    >
      <div
        style={{
          fontFamily: typography.mono,
          fontSize: 11,
          color: activeWindow > 0.5 ? colors.fg : colors.muted,
          textTransform: "uppercase",
        }}
      >
        {stage.type}
      </div>
      <div>
        <div
          style={{
            fontSize: 15,
            fontWeight: 650,
            lineHeight: 1.2,
            color: colors.fg,
          }}
        >
          {stage.title}
        </div>
        <div
          style={{
            marginTop: 4,
            fontSize: 11,
            lineHeight: 1.35,
            color: colors.muted,
          }}
        >
          {stage.meta}
        </div>
      </div>
      <StatusPill tone={stage.tone} dot={!isReview}>
        {stage.status}
      </StatusPill>
    </div>
  );
}

export function PlanningScene() {
  const frame = useCurrentFrame();
  const chainText =
    "Goal -> Requirement -> Mission -> Task Contract -> Assignment -> Review Contract";

  return (
    <AbsoluteFill
      style={{
        background: colors.bg,
        color: colors.fg,
        fontFamily: typography.sans,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${colors.line} 1px, transparent 1px), linear-gradient(90deg, ${colors.line} 1px, transparent 1px)`,
          backgroundSize: "72px 72px",
          opacity: 0.22,
        }}
      />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <CameraFrame
          start={0}
          duration={480}
          scaleFrom={0.99}
          scaleTo={1.012}
          yFrom={8}
          yTo={-8}
        >
          <ProductWindow active="PM" title="ClawOps" subtitle="Planning runtime">
            <div
              style={{
                height: "100%",
                display: "grid",
                gridTemplateRows: "auto auto 1fr",
                gap: 16,
              }}
            >
              <header
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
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
                      textTransform: "uppercase",
                    }}
                  >
                    <Route size={15} color={colors.brand} strokeWidth={1.8} />
                    Planner
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      fontSize: 34,
                      lineHeight: 1.05,
                      fontWeight: 680,
                      letterSpacing: 0,
                    }}
                  >
                    Goalが、実行できる仕事になる。
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 16,
                      lineHeight: 1.35,
                      color: colors.muted,
                    }}
                  >
                    Chat loopではなく、PM loop。
                  </div>
                </div>
                <StatusPill tone="running" style={{ marginTop: 4 }}>
                  planning
                </StatusPill>
              </header>

              <BreadcrumbTrail start={34} />

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 318px",
                  gap: 22,
                  minHeight: 0,
                }}
              >
                <section
                  style={{
                    borderRadius: radii.lg,
                    border: `1px solid ${colors.border}`,
                    background: colors.surface,
                    padding: 18,
                    boxShadow: shadows.soft,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 14,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Layers3 size={17} color={colors.brand} strokeWidth={1.8} />
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 650 }}>
                        実行可能な仕事の構造
                        </div>
                        <div
                          style={{
                            marginTop: 3,
                            fontFamily: typography.mono,
                            fontSize: 10,
                            color: colors.subtle,
                          }}
                        >
                          {chainText}
                        </div>
                      </div>
                    </div>
                    <StatusPill tone="success">typed edges</StatusPill>
                  </div>

                  <div style={{ display: "grid" }}>
                    {stages.map((stage, index) => {
                      const itemStart = 78 + index * 56;
                      return (
                        <div key={stage.type}>
                          <HierarchyCard
                            stage={stage}
                            index={index}
                            start={itemStart}
                          />
                          {index < stages.length - 1 ? (
                            <VerticalConnector start={itemStart + 35} />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>

                  <div
                    style={{
                      marginTop: 14,
                      borderRadius: radii.md,
                      border: `1px solid ${colors.border}`,
                      background: colors.surface2,
                      padding: "13px 14px",
                      display: "grid",
                      gridTemplateColumns: "24px 1fr auto",
                      alignItems: "center",
                      gap: 10,
                      opacity: fade(frame, 430, 22),
                      transform: `translateY(${enterY(frame, 430, 24, 14, 0)}px)`,
                    }}
                  >
                    <CheckCircle2 size={17} color={colors.success} strokeWidth={1.9} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 650 }}>
                        Review Contractは最後まで残る
                      </div>
                      <div
                        style={{
                          marginTop: 3,
                          fontSize: 12,
                          color: colors.muted,
                        }}
                      >
                        計画は進む。承認境界は曖昧にしない。
                      </div>
                    </div>
                    <StatusPill tone="warn" dot={false}>
                      human gate
                    </StatusPill>
                  </div>
                </section>

                <aside
                  style={{
                    display: "grid",
                    gridTemplateRows: "auto auto",
                    gap: 14,
                    alignContent: "start",
                  }}
                >
                  <div
                    style={{
                      borderRadius: radii.md,
                      border: `1px solid ${colors.border}`,
                      background: colors.surface,
                      boxShadow: shadows.soft,
                      padding: 18,
                      opacity: fade(frame, 64, 20),
                      transform: `translateY(${enterY(frame, 64, 24, 14, 0)}px)`,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                      <GitBranch size={16} color={colors.brand} strokeWidth={1.8} />
                      <div
                        style={{
                          fontFamily: typography.mono,
                          fontSize: 11,
                          color: colors.subtle,
                          textTransform: "uppercase",
                        }}
                      >
                        PM loop
                      </div>
                    </div>
                    <div
                      style={{
                        marginTop: 12,
                        fontSize: 19,
                        lineHeight: 1.1,
                        fontWeight: 680,
                        letterSpacing: 0,
                      }}
                    >
                      Goalが、実行できる仕事になる。
                    </div>
                    <div
                      style={{
                        marginTop: 10,
                        fontSize: 13,
                        lineHeight: 1.4,
                        color: colors.muted,
                      }}
                    >
                      Chat loopではなく、PM loop。
                    </div>
                  </div>

                  <div
                    style={{
                      opacity: fade(frame, 112, 22),
                      transform: `translateY(${enterY(frame, 112, 28, 16, 0)}px)`,
                    }}
                  >
                    <PMRuntimeRail start={132} />
                  </div>
                </aside>
              </div>
            </div>
          </ProductWindow>
        </CameraFrame>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
