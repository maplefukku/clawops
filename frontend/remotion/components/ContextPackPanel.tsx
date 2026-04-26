import { DatabaseZap, FileCheck2 } from "lucide-react";
import { useCurrentFrame } from "remotion";
import { contextPack } from "../data/demoState";
import { fade, enterY } from "../lib/animation";
import { colors, radii, typography } from "../lib/tokens";
import { StatusPill } from "./StatusPill";

export function ContextPackPanel({
  start = 0,
}: {
  start?: number;
}) {
  const frame = useCurrentFrame();
  const opacity = fade(frame, start, 24);
  const y = enterY(frame, start, 32, 16, 0);

  return (
    <div
      style={{
        width: 360,
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        padding: 18,
        opacity,
        transform: `translateY(${y}px)`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <DatabaseZap size={18} color={colors.brand} strokeWidth={1.8} />
          <div>
            <div style={{ fontSize: 14, fontWeight: 650 }}>Context Pack</div>
            <div
              style={{
                marginTop: 2,
                fontSize: 11,
                color: colors.subtle,
                fontFamily: typography.mono,
              }}
            >
                PM planning用に圧縮
            </div>
          </div>
        </div>
        <StatusPill tone="info">ready</StatusPill>
      </div>
      <div style={{ marginTop: 16, display: "grid", gap: 8 }}>
        {contextPack.map((item, index) => (
          <div
            key={item}
            style={{
              height: 30,
              borderRadius: radii.sm,
              background: index % 2 === 0 ? colors.surface2 : colors.surface,
              border: `1px solid ${colors.border}`,
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "0 10px",
              fontSize: 12,
              color: colors.fg,
              opacity: fade(frame, start + 18 + index * 8, 14),
            }}
          >
            <FileCheck2 size={14} color={colors.muted} strokeWidth={1.8} />
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}
