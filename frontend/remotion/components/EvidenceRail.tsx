import { CheckCircle2, FileText, ShieldCheck } from "lucide-react";
import { useCurrentFrame } from "remotion";
import { fade, enterX } from "../lib/animation";
import { evidence } from "../data/demoState";
import { colors, radii, shadows, typography } from "../lib/tokens";

export function EvidenceRail({
  start = 0,
  title = "Evidence Rail",
}: {
  start?: number;
  title?: string;
}) {
  const frame = useCurrentFrame();
  const opacity = fade(frame, start, 24);
  const x = enterX(frame, start, 34, 44, 0);

  return (
    <aside
      style={{
        width: 340,
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        boxShadow: shadows.popover,
        padding: 18,
        opacity,
        transform: `translateX(${x}px)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        <ShieldCheck size={17} color={colors.brand} strokeWidth={1.8} />
        <div style={{ fontSize: 14, fontWeight: 650 }}>{title}</div>
      </div>
      <div
        style={{
          marginTop: 8,
          fontSize: 12,
          color: colors.muted,
          lineHeight: 1.35,
        }}
      >
        Raw logではなく、判断に必要な証跡。
      </div>
      <div style={{ marginTop: 18, display: "grid", gap: 10 }}>
        {evidence.map((item, index) => {
          const itemOpacity = fade(frame, start + 16 + index * 13, 16);
          const Icon = index === evidence.length - 1 ? CheckCircle2 : FileText;
          return (
            <div
              key={item}
              style={{
                display: "grid",
                gridTemplateColumns: "22px 1fr",
                alignItems: "center",
                gap: 9,
                minHeight: 34,
                opacity: itemOpacity,
              }}
            >
              <Icon
                size={16}
                color={index === evidence.length - 1 ? colors.success : colors.muted}
                strokeWidth={1.8}
              />
              <div
                style={{
                  fontFamily:
                    item.includes(":") || item.includes("gate")
                      ? typography.mono
                      : typography.sans,
                  fontSize: 12,
                  color: colors.fg,
                  lineHeight: 1.25,
                }}
              >
                {item}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
