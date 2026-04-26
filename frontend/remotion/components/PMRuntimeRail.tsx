import { Check, Radio } from "lucide-react";
import { useCurrentFrame } from "remotion";
import { runtimeSteps } from "../data/demoState";
import { fade } from "../lib/animation";
import { colors, radii, typography } from "../lib/tokens";
import { StatusPill } from "./StatusPill";

export function PMRuntimeRail({
  start = 0,
}: {
  start?: number;
}) {
  const frame = useCurrentFrame();
  const activeIndex = Math.min(
    runtimeSteps.length - 1,
    Math.max(0, Math.floor((frame - start) / 42)),
  );

  return (
    <div
      style={{
        width: 286,
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        padding: 16,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 14,
        }}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 650 }}>PM Runtime</div>
          <div
            style={{
              marginTop: 3,
              fontFamily: typography.mono,
              fontSize: 10,
              color: colors.subtle,
            }}
          >
            state machine
          </div>
        </div>
        <StatusPill tone="running">live</StatusPill>
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {runtimeSteps.map((step, index) => {
          const reached = index <= activeIndex;
          const active = index === activeIndex;
          return (
            <div
              key={step}
              style={{
                display: "grid",
                gridTemplateColumns: "20px 1fr",
                alignItems: "center",
                gap: 8,
                minHeight: 24,
                opacity: fade(frame, start + index * 18, 14),
              }}
            >
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 99,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: reached ? colors.brand : colors.surface2,
                  border: `1px solid ${
                    reached ? colors.brand : colors.borderStrong
                  }`,
                }}
              >
                {reached && !active ? (
                  <Check size={11} color={colors.surface} strokeWidth={2} />
                ) : (
                  <Radio
                    size={10}
                    color={reached ? colors.surface : colors.subtle}
                    strokeWidth={2}
                  />
                )}
              </span>
              <span
                style={{
                  fontSize: 12,
                  color: reached ? colors.fg : colors.muted,
                  fontWeight: active ? 650 : 460,
                }}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>
      <div
        style={{
          marginTop: 16,
          padding: "11px 12px",
          borderRadius: radii.sm,
          background: colors.surface2,
          border: `1px solid ${colors.border}`,
          fontSize: 12,
          fontWeight: 620,
          opacity: fade(frame, start + runtimeSteps.length * 42, 20),
        }}
      >
        Next action selected
      </div>
    </div>
  );
}
