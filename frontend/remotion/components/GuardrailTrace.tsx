import { ShieldAlert } from "lucide-react";
import { useCurrentFrame } from "remotion";
import { guardrailTrace } from "../data/demoState";
import { fade } from "../lib/animation";
import { colors, radii, typography } from "../lib/tokens";
import { StatusPill } from "./StatusPill";

export function GuardrailTrace({
  start = 0,
}: {
  start?: number;
}) {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface2,
        padding: 16,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <ShieldAlert size={17} color={colors.danger} strokeWidth={1.8} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 650 }}>Guardrail Trace</div>
          <div
            style={{
              marginTop: 2,
              fontFamily: typography.mono,
              fontSize: 10,
              color: colors.subtle,
            }}
          >
            trace recorded
          </div>
        </div>
      </div>
      <div style={{ marginTop: 13, display: "grid", gap: 8 }}>
        {guardrailTrace.map((item, index) => (
          <div
            key={item.label}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              opacity: fade(frame, start + index * 12, 14),
            }}
          >
            <div style={{ fontSize: 11, color: colors.muted }}>{item.label}</div>
            <StatusPill tone={item.tone} dot={false}>
              {item.value}
            </StatusPill>
          </div>
        ))}
      </div>
    </div>
  );
}
