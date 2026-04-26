import type { CSSProperties, ReactNode } from "react";
import { statusTokens, type StatusTone } from "../lib/tokens";

export function StatusPill({
  children,
  tone = "neutral",
  dot = true,
  style,
}: {
  children: ReactNode;
  tone?: StatusTone;
  dot?: boolean;
  style?: CSSProperties;
}) {
  const token = statusTokens[tone];

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        height: 24,
        padding: "0 9px",
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 560,
        lineHeight: 1,
        color: token.fg,
        background: token.bg,
        boxShadow: `inset 0 0 0 1px ${token.ring}`,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {dot ? (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: 99,
            background: token.dot,
          }}
        />
      ) : null}
      {children}
    </span>
  );
}
