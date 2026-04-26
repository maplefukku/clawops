import type { CSSProperties, ReactNode } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";

export function CameraFrame({
  children,
  scaleFrom = 1,
  scaleTo = 1,
  xFrom = 0,
  xTo = 0,
  yFrom = 0,
  yTo = 0,
  start = 0,
  duration = 120,
  opacity = 1,
  style,
}: {
  children: ReactNode;
  scaleFrom?: number;
  scaleTo?: number;
  xFrom?: number;
  xTo?: number;
  yFrom?: number;
  yTo?: number;
  start?: number;
  duration?: number;
  opacity?: number;
  style?: CSSProperties;
}) {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [start, start + duration], [scaleFrom, scaleTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const x = interpolate(frame, [start, start + duration], [xFrom, xTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const y = interpolate(frame, [start, start + duration], [yFrom, yTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <div
      style={{
        transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})`,
        transformOrigin: "center center",
        opacity,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
