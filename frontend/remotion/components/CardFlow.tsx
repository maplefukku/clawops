import type { CSSProperties } from "react";
import { colors, radii, shadows, typography, type StatusTone } from "../lib/tokens";
import { StatusPill } from "./StatusPill";

export function WorkCard({
  title,
  meta,
  assignee,
  status,
  tone = "neutral",
  style,
}: {
  title: string;
  meta?: string;
  assignee?: string;
  status?: string;
  tone?: StatusTone;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        width: 238,
        minHeight: 112,
        padding: 16,
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        boxShadow: shadows.soft,
        ...style,
      }}
    >
      <div
        style={{
          fontFamily: typography.mono,
          fontSize: 10,
          color: colors.subtle,
          marginBottom: 9,
        }}
      >
        {assignee ?? "PM"}
      </div>
      <div style={{ fontSize: 14, fontWeight: 620, lineHeight: 1.22 }}>
        {title}
      </div>
      {meta ? (
        <div
          style={{
            marginTop: 6,
            fontSize: 12,
            color: colors.muted,
            lineHeight: 1.35,
          }}
        >
          {meta}
        </div>
      ) : null}
      {status ? (
        <StatusPill tone={tone} style={{ marginTop: 13 }}>
          {status}
        </StatusPill>
      ) : null}
    </div>
  );
}

export function ConnectorLine({
  width = 120,
  progress = 1,
  style,
}: {
  width?: number;
  progress?: number;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        position: "relative",
        width,
        height: 1,
        background: colors.border,
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          width: `${Math.max(0, Math.min(1, progress)) * 100}%`,
          height: 1,
          background: colors.brand,
          opacity: 0.34,
        }}
      />
    </div>
  );
}
