import type { CSSProperties } from "react";
import { MousePointer2 } from "lucide-react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { colors } from "../lib/tokens";

export function Cursor({
  from,
  to,
  start,
  duration,
  clickFrame,
  style,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  start: number;
  duration: number;
  clickFrame?: number;
  style?: CSSProperties;
}) {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [start, start + duration], [from.x, to.x], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const y = interpolate(frame, [start, start + duration], [from.y, to.y], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const click = clickFrame
    ? interpolate(frame, [clickFrame, clickFrame + 12], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      })
    : 0;
  const press = clickFrame
    ? interpolate(
        frame,
        [clickFrame - 4, clickFrame, clickFrame + 8],
        [1, 0.92, 1],
        {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        },
      )
    : 1;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: 44,
        height: 44,
        transform: `scale(${press})`,
        pointerEvents: "none",
        ...style,
      }}
    >
      {clickFrame ? (
        <div
          style={{
            position: "absolute",
            left: -8,
            top: -8,
            width: 42,
            height: 42,
            borderRadius: 999,
            border: `1px solid ${colors.brand}`,
            opacity: clickFrame ? 1 - click : 0,
            transform: `scale(${0.3 + click * 1.4})`,
          }}
        />
      ) : null}
      <MousePointer2
        size={34}
        fill={colors.surface}
        color={colors.brand}
        strokeWidth={1.9}
        style={{
          filter: "drop-shadow(0 8px 12px rgba(0, 0, 0, 0.16))",
        }}
      />
    </div>
  );
}
