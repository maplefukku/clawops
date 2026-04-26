import { Activity } from "lucide-react";
import { useCurrentFrame } from "remotion";
import { qualityMetrics } from "../data/demoState";
import { drawProgress, fade } from "../lib/animation";
import { colors, radii, typography } from "../lib/tokens";

export function PMQualityMetrics({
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
        background: colors.surface,
        padding: 16,
        opacity: fade(frame, start, 18),
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Activity size={17} color={colors.brand} strokeWidth={1.8} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 650 }}>PM Quality</div>
          <div
            style={{
              marginTop: 2,
              fontFamily: typography.mono,
              fontSize: 10,
              color: colors.subtle,
            }}
          >
            operational trust, measured
          </div>
        </div>
      </div>
      <div style={{ marginTop: 14, display: "grid", gap: 9 }}>
        {qualityMetrics.map((metric, index) => {
          const value = metric.invert ? 100 - metric.value : metric.value;
          const progress = drawProgress(frame, start + 16 + index * 8, 24);
          return (
            <div
              key={metric.label}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 44px",
                alignItems: "center",
                gap: 12,
                opacity: fade(frame, start + index * 8, 14),
              }}
            >
              <div>
                <div style={{ fontSize: 11, color: colors.fg }}>
                  {metric.label}
                </div>
                <div
                  style={{
                    marginTop: 5,
                    height: 5,
                    borderRadius: 99,
                    background: colors.surface2,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${value * progress}%`,
                      height: 5,
                      borderRadius: 99,
                      background: metric.invert ? colors.success : colors.brand,
                      opacity: metric.invert ? 0.78 : 0.86,
                    }}
                  />
                </div>
              </div>
              <div
                style={{
                  fontFamily: typography.mono,
                  fontSize: 11,
                  color: metric.invert ? colors.success : colors.muted,
                  textAlign: "right",
                }}
              >
                {metric.invert ? metric.value : `${metric.value}%`}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
