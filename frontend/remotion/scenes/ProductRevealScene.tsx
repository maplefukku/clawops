import { ArrowRight, Layers3 } from "lucide-react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { ProductWindow } from "../components/ProductWindow";
import { StatusPill } from "../components/StatusPill";
import { goal } from "../data/demoState";
import { fade, fadeOut } from "../lib/animation";
import { colors, radii, typography } from "../lib/tokens";

export function ProductRevealScene() {
  const frame = useCurrentFrame();
  const windowOpacity = fade(frame, 54, 34);
  const windowScale = interpolate(frame, [40, 110], [0.965, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const fragmentsOpacity = fadeOut(frame, 86, 70);

  return (
    <AbsoluteFill
      style={{
        background: colors.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: fragmentsOpacity,
        }}
      >
        {[
          ["run log", "stripe webhook retry", 240, 146],
          ["chat", "Can someone review pricing?", 1340, 210],
          ["approval", "deploy blocked", 1140, 730],
          ["task", "writer waiting", 378, 720],
          ["evidence", "competitor scan ready", 820, 120],
        ].map(([kind, text, left, top], index) => (
          <div
            key={`${kind}-${text}`}
            style={{
              position: "absolute",
              left,
              top,
              width: 260,
              minHeight: 72,
              borderRadius: radii.md,
              border: `1px solid ${colors.border}`,
              background: colors.surface,
              padding: 14,
              opacity: fade(frame, index * 9, 18),
              transform: `translateY(${interpolate(
                frame,
                [0, 110],
                [12 - index * 2, -8],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.inOut(Easing.cubic),
                },
              )}px)`,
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
              {kind}
            </div>
            <div style={{ fontSize: 13, color: colors.fg }}>{text}</div>
          </div>
        ))}
      </div>
      <div
        style={{
          opacity: windowOpacity,
          transform: `scale(${windowScale})`,
        }}
      >
        <ProductWindow active="Goals" title="Founder HQ">
          <div style={{ display: "grid", gap: 22 }}>
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 28,
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 12,
                  }}
                >
                  <Layers3 size={20} color={colors.brand} strokeWidth={1.8} />
                  <StatusPill tone="running">PM operating layer</StatusPill>
                </div>
                <div style={{ fontSize: 30, fontWeight: 680, lineHeight: 1.08 }}>
                  activityを、executionへ。
                </div>
                <div
                  style={{
                    marginTop: 12,
                    fontSize: 15,
                    color: colors.muted,
                    lineHeight: 1.45,
                    maxWidth: 580,
                  }}
                >
                  ClawOpsはOpenClaw runsを、Goal、Contract、Assignment、
                  Review、Evidence、Human gateを持つPMの仕事に変える。
                </div>
              </div>
              <div
                style={{
                  width: 360,
                  borderRadius: radii.md,
                  border: `1px solid ${colors.border}`,
                  background: colors.surface2,
                  padding: 16,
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
                  OPERATING MODEL
                </div>
                {[
                  "Goal",
                  "Requirement",
                  "Mission",
                  "Task Contract",
                  "Assignment",
                  "Review",
                  "Inbox",
                ].map((item, index, items) => (
                  <div
                    key={item}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      height: 30,
                      opacity: fade(frame, 92 + index * 9, 12),
                    }}
                  >
                    <span style={{ fontSize: 12, fontWeight: 590 }}>{item}</span>
                    {index < items.length - 1 ? (
                      <ArrowRight size={13} color={colors.subtle} />
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1.15fr 0.85fr",
                gap: 18,
              }}
            >
              <div
                style={{
                  borderRadius: radii.md,
                  border: `1px solid ${colors.border}`,
                  background: colors.surface,
                  padding: 18,
                }}
              >
                <div
                  style={{
                    fontFamily: typography.mono,
                    fontSize: 10,
                    color: colors.subtle,
                    marginBottom: 10,
                  }}
                >
                  ACTIVE GOAL
                </div>
                <div style={{ fontSize: 19, fontWeight: 650 }}>{goal.title}</div>
                <div
                  style={{
                    marginTop: 9,
                    fontSize: 13,
                    color: colors.muted,
                    lineHeight: 1.4,
                  }}
                >
                  {goal.outcome}
                </div>
              </div>
              <div
                style={{
                  borderRadius: radii.md,
                  border: `1px solid ${colors.border}`,
                  background: colors.surface,
                  padding: 18,
                }}
              >
                <div
                  style={{
                    fontFamily: typography.mono,
                    fontSize: 10,
                    color: colors.subtle,
                    marginBottom: 12,
                  }}
                >
                  HUMAN ATTENTION
                </div>
                <StatusPill tone="danger">1件の判断が必要</StatusPill>
                <div style={{ marginTop: 12, fontSize: 13, color: colors.fg }}>
                  料金方針がWriter、Dev、QAを止めている。
                </div>
              </div>
            </div>
          </div>
        </ProductWindow>
      </div>
    </AbsoluteFill>
  );
}
