import { interpolate, useCurrentFrame } from "remotion";
import { narrationCues } from "../data/narration";
import { DURATION_IN_FRAMES } from "../lib/timing";
import { colors, radii, shadows, typography } from "../lib/tokens";

export function NarrationCaptionOverlay() {
  const frame = useCurrentFrame();
  const activeIndex = narrationCues.findIndex((cue, index) => {
    const nextStart = narrationCues[index + 1]?.start ?? DURATION_IN_FRAMES;
    return frame >= cue.start && frame < nextStart - 8;
  });

  if (activeIndex === -1) {
    return null;
  }

  const cue = narrationCues[activeIndex]!;
  const nextStart = narrationCues[activeIndex + 1]?.start ?? DURATION_IN_FRAMES;
  const opacity = Math.min(
    interpolate(frame, [cue.start, cue.start + 12], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
    interpolate(frame, [nextStart - 24, nextStart - 8], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );
  const y = interpolate(frame, [cue.start, cue.start + 16], [12, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 42,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        opacity,
        transform: `translateY(${y}px)`,
        zIndex: 20,
      }}
    >
      <div
        style={{
          maxWidth: 1380,
          minHeight: 88,
          borderRadius: radii.md,
          border: `1px solid rgba(36, 36, 36, 0.12)`,
          background: "rgba(255, 255, 255, 0.88)",
          boxShadow: shadows.popover,
          padding: "18px 28px",
          backdropFilter: "blur(14px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            whiteSpace: "pre-line",
            textAlign: "center",
            color: colors.fg,
            fontFamily: typography.sans,
            fontSize: 30,
            lineHeight: 1.35,
            fontWeight: 650,
            letterSpacing: 0,
          }}
        >
          {cue.caption}
        </div>
      </div>
    </div>
  );
}
