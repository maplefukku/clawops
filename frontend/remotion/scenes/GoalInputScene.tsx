import { ArrowRight, Check, CircleDot, FileStack, Sparkles, Target } from "lucide-react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CameraFrame } from "../components/CameraFrame";
import { ContextPackPanel } from "../components/ContextPackPanel";
import { Cursor } from "../components/Cursor";
import { ProductWindow } from "../components/ProductWindow";
import { StatusPill } from "../components/StatusPill";
import { goal } from "../data/demoState";
import { drawProgress, enterY, fade, typedText } from "../lib/animation";
import { colors, radii, shadows, typography } from "../lib/tokens";

const signalRows = [
  { label: "Intent", value: "有料ベータ公開" },
  { label: "Boundary", value: "外部アクション前に承認" },
  { label: "Deadline", value: "7日" },
];

const packSources = [
  "ゴール要約",
  "制約条件",
  "直近の判断",
  "承認ゲート",
  "Agent能力",
];

function IntentSignal({
  label,
  value,
  start,
}: {
  label: string;
  value: string;
  start: number;
}) {
  const frame = useCurrentFrame();
  const opacity = fade(frame, start, 18);
  const y = enterY(frame, start, 24, 12, 0);

  return (
    <div
      style={{
        height: 46,
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        display: "grid",
        gridTemplateColumns: "112px 1fr 28px",
        alignItems: "center",
        gap: 12,
        padding: "0 14px",
        opacity,
        transform: `translateY(${y}px)`,
      }}
    >
      <div
        style={{
          fontFamily: typography.mono,
          fontSize: 11,
          color: colors.subtle,
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: 14, color: colors.fg, fontWeight: 560 }}>
        {value}
      </div>
      <Check size={16} color={colors.success} strokeWidth={2} />
    </div>
  );
}

function PackSource({
  item,
  index,
  start,
}: {
  item: string;
  index: number;
  start: number;
}) {
  const frame = useCurrentFrame();
  const opacity = fade(frame, start + index * 12, 16);
  const progress = drawProgress(frame, start + 8 + index * 12, 26);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "22px 1fr 58px",
        alignItems: "center",
        gap: 8,
        opacity,
      }}
    >
      <CircleDot size={15} color={colors.brand} strokeWidth={1.8} />
      <div style={{ fontSize: 12, color: colors.fg }}>{item}</div>
      <div
        style={{
          height: 5,
          borderRadius: 999,
          background: colors.surface3,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${Math.round(progress * 100)}%`,
            height: 5,
            borderRadius: 999,
            background: colors.brand,
            opacity: 0.75,
          }}
        />
      </div>
    </div>
  );
}

export function GoalInputScene() {
  const frame = useCurrentFrame();
  const typeStart = 44;
  const typeDuration = 94;
  const typedGoal = typedText(frame, typeStart, typeDuration, goal.title);
  const typeComplete = frame >= typeStart + typeDuration;
  const caretOpacity = frame < 178 && Math.floor(frame / 13) % 2 === 0 ? 1 : 0;
  const buttonFill = drawProgress(frame, 154, 38);
  const packProgress = drawProgress(frame, 190, 118);
  const scanY = interpolate(frame, [190, 308], [0, 126], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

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
          backgroundSize: "80px 80px",
          opacity: 0.24,
        }}
      />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <CameraFrame
          start={0}
          duration={360}
          scaleFrom={0.985}
          scaleTo={1.01}
          yFrom={12}
          yTo={-6}
        >
          <ProductWindow active="Goals" title="ClawOps" subtitle="Goal intake">
            <div
              style={{
                height: "100%",
                display: "grid",
                gridTemplateRows: "auto 1fr",
                gap: 22,
              }}
            >
              <header
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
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
                    <Target size={15} color={colors.brand} strokeWidth={1.8} />
                    New goal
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
                    チケットではなく、意図から始める。
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 16,
                      lineHeight: 1.35,
                      color: colors.muted,
                    }}
                  >
                    必要な文脈だけをPMへ。
                  </div>
                </div>
                <StatusPill tone="running" style={{ marginTop: 4 }}>
                  intake running
                </StatusPill>
              </header>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 392px",
                  gap: 24,
                  minHeight: 0,
                }}
              >
                <section
                  style={{
                    borderRadius: radii.lg,
                    border: `1px solid ${colors.border}`,
                    background: colors.surface2,
                    padding: 22,
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: typography.mono,
                          fontSize: 11,
                          color: colors.subtle,
                          textTransform: "uppercase",
                        }}
                      >
                        Founder input
                      </div>
                      <div
                        style={{
                          marginTop: 5,
                          fontSize: 15,
                          color: colors.muted,
                        }}
                      >
                        1つのゴールが、実行できる計画に変わる。
                      </div>
                    </div>
                    <StatusPill tone={typeComplete ? "success" : "neutral"}>
                      {typeComplete ? "goal captured" : "typing"}
                    </StatusPill>
                  </div>

                  <div
                    style={{
                      marginTop: 18,
                      borderRadius: radii.md,
                      border: `1px solid ${colors.borderStrong}`,
                      background: colors.surface,
                      boxShadow: shadows.soft,
                      padding: 18,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: typography.mono,
                        fontSize: 11,
                        color: colors.subtle,
                        marginBottom: 12,
                      }}
                    >
                      GOAL
                    </div>
                    <div
                      style={{
                        minHeight: 76,
                        display: "flex",
                        alignItems: "center",
                        fontSize: 38,
                        lineHeight: 1.1,
                        fontWeight: 680,
                        letterSpacing: 0,
                      }}
                    >
                      <span>{typedGoal}</span>
                      <span
                        style={{
                          display: "inline-block",
                          width: 2,
                          height: 42,
                          marginLeft: 5,
                          background: colors.brand,
                          opacity: caretOpacity,
                        }}
                      />
                    </div>
                    <div
                      style={{
                        marginTop: 18,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        borderTop: `1px solid ${colors.border}`,
                        paddingTop: 16,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          color: colors.muted,
                          fontSize: 13,
                        }}
                      >
                        <Sparkles size={16} color={colors.brand} strokeWidth={1.8} />
                        Context Packを生成
                      </div>
                      <div
                        style={{
                          width: 184,
                          height: 36,
                          borderRadius: 7,
                          border: `1px solid ${colors.borderStrong}`,
                          background: colors.brand,
                          color: colors.surface,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 8,
                          fontSize: 13,
                          fontWeight: 620,
                          opacity: fade(frame, 142, 18),
                          position: "relative",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            position: "absolute",
                            inset: 0,
                            width: `${Math.round(buttonFill * 100)}%`,
                            background: "rgba(255, 255, 255, 0.16)",
                          }}
                        />
                        <span style={{ position: "relative" }}>生成する</span>
                        <ArrowRight
                          size={14}
                          color={colors.surface}
                          strokeWidth={2}
                          style={{ position: "relative" }}
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: 16, display: "grid", gap: 9 }}>
                    {signalRows.map((row, index) => (
                      <IntentSignal
                        key={row.label}
                        label={row.label}
                        value={row.value}
                        start={166 + index * 13}
                      />
                    ))}
                  </div>

                  <div
                    style={{
                      position: "absolute",
                      left: 22,
                      right: 22,
                      bottom: 22,
                      borderRadius: radii.md,
                      border: `1px solid ${colors.border}`,
                      background: "rgba(255, 255, 255, 0.84)",
                      padding: 16,
                      opacity: fade(frame, 214, 24),
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 12,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <FileStack size={16} color={colors.brand} strokeWidth={1.8} />
                        <span style={{ fontSize: 13, fontWeight: 650 }}>
                          Context compression
                        </span>
                      </div>
                      <span
                        style={{
                          fontFamily: typography.mono,
                          fontSize: 11,
                          color: colors.subtle,
                        }}
                      >
                        {Math.round(packProgress * 100)}%
                      </span>
                    </div>
                    <div
                      style={{
                        height: 7,
                        borderRadius: 999,
                        background: colors.surface3,
                        overflow: "hidden",
                        marginBottom: 14,
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.round(packProgress * 100)}%`,
                          height: 7,
                          borderRadius: 999,
                          background: colors.brand,
                          opacity: 0.82,
                        }}
                      />
                    </div>
                    <div style={{ display: "grid", gap: 9 }}>
                      {packSources.map((item, index) => (
                        <PackSource
                          key={item}
                          item={item}
                          index={index}
                          start={226}
                        />
                      ))}
                    </div>
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: 52 + scanY,
                        height: 1,
                        background: colors.brand,
                        opacity: 0.18,
                      }}
                    />
                  </div>
                </section>

                <aside
                  style={{
                    display: "grid",
                    gridTemplateRows: "auto auto 1fr",
                    gap: 14,
                  }}
                >
                  <ContextPackPanel start={278} />
                  <div
                    style={{
                      borderRadius: radii.md,
                      border: `1px solid ${colors.border}`,
                      background: colors.surface,
                      padding: 18,
                      boxShadow: shadows.soft,
                      opacity: fade(frame, 334, 24),
                      transform: `translateY(${enterY(frame, 334, 28, 16, 0)}px)`,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 22,
                        lineHeight: 1.1,
                        fontWeight: 680,
                        letterSpacing: 0,
                      }}
                    >
                      チケットではなく、意図から始める。
                    </div>
                    <div
                      style={{
                        marginTop: 10,
                        fontSize: 14,
                        color: colors.muted,
                        lineHeight: 1.4,
                      }}
                    >
                      必要な文脈だけをPMへ。
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          </ProductWindow>
        </CameraFrame>
      </AbsoluteFill>
      <Cursor
        from={{ x: 790, y: 418 }}
        to={{ x: 1056, y: 533 }}
        start={118}
        duration={42}
        clickFrame={160}
        style={{ opacity: fade(frame, 104, 16) * (1 - fade(frame, 196, 18)) }}
      />
    </AbsoluteFill>
  );
}
