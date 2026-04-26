import type { CSSProperties } from "react";
import { useCurrentFrame } from "remotion";
import { fade, fadeOut, enterY } from "../lib/animation";
import { colors } from "../lib/tokens";

export function Caption({
  title,
  subtitle,
  start = 0,
  end = 120,
  align = "center",
  style,
}: {
  title: string;
  subtitle?: string;
  start?: number;
  end?: number;
  align?: "center" | "left";
  style?: CSSProperties;
}) {
  const frame = useCurrentFrame();
  const inOpacity = fade(frame, start, 24);
  const outOpacity = fadeOut(frame, Math.max(start, end - 22), 22);
  const opacity = Math.min(inOpacity, outOpacity);
  const y = enterY(frame, start, 28, 8, 0);

  return (
    <div
      style={{
        position: "absolute",
        left: align === "center" ? 0 : 96,
        right: align === "center" ? 0 : "auto",
        bottom: 66,
        transform: `translateY(${y}px)`,
        opacity,
        textAlign: align,
        pointerEvents: "none",
        ...style,
      }}
    >
      <div
        style={{
          fontSize: 34,
          lineHeight: 1.06,
          fontWeight: 650,
          letterSpacing: 0,
          color: colors.fg,
        }}
      >
        {title}
      </div>
      {subtitle ? (
        <div
          style={{
            marginTop: 10,
            fontSize: 17,
            lineHeight: 1.35,
            color: colors.muted,
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}
