import {
  BookOpenCheck,
  CheckCircle2,
  FileSearch,
  GitCommitHorizontal,
  Sparkles,
} from "lucide-react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CameraFrame } from "../components/CameraFrame";
import { EvidenceRail } from "../components/EvidenceRail";
import { MemoryGraphMini } from "../components/MemoryGraphMini";
import { PMQualityMetrics } from "../components/PMQualityMetrics";
import { ProductWindow } from "../components/ProductWindow";
import { StatusPill } from "../components/StatusPill";
import { approval } from "../data/demoState";
import { drawProgress, enterX, enterY, fade } from "../lib/animation";
import { colors, radii, shadows, typography } from "../lib/tokens";

const briefItems = [
  {
    icon: FileSearch,
    label: "Decision",
    value: "料金方針を承認",
  },
  {
    icon: GitCommitHorizontal,
    label: "Evidence path",
    value: "調査 -> 監査 -> founder条件",
  },
  {
    icon: CheckCircle2,
    label: "Next PM move",
    value: "Writer / Dev / QAを再開",
  },
];

function PMBrief({ frame, start = 0 }: { frame: number; start?: number }) {
  return (
    <section
      style={{
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        boxShadow: shadows.soft,
        padding: 16,
        opacity: fade(frame, start, 22),
        transform: `translateX(${enterX(frame, start, 28, 24, 0)}px)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <BookOpenCheck size={17} color={colors.brand} strokeWidth={1.8} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 650 }}>PM Brief</div>
          <div
            style={{
              marginTop: 2,
              fontFamily: typography.mono,
              fontSize: 10,
              color: colors.subtle,
            }}
          >
            generated from evidence
          </div>
        </div>
      </div>
      <div
        style={{
          marginTop: 14,
          borderRadius: radii.sm,
          background: colors.criticalBg,
          border: `1px solid ${colors.border}`,
          padding: 12,
        }}
      >
        <div
          style={{
            fontFamily: typography.mono,
            fontSize: 10,
            color: colors.subtle,
            marginBottom: 7,
          }}
        >
          REMEMBERED DECISION
        </div>
        <div style={{ fontSize: 13, fontWeight: 650, lineHeight: 1.32 }}>
          {approval.title}
        </div>
        <div
          style={{
            marginTop: 7,
            fontSize: 11,
            color: colors.muted,
            lineHeight: 1.35,
          }}
        >
          {approval.recommendation}
        </div>
      </div>
      <div style={{ marginTop: 13, display: "grid", gap: 10 }}>
        {briefItems.map((item, index) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              style={{
                display: "grid",
                gridTemplateColumns: "24px 1fr",
                gap: 9,
                alignItems: "start",
                opacity: fade(frame, start + 20 + index * 12, 16),
              }}
            >
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 999,
                  background: index === 2 ? colors.successBg : colors.surface2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon
                  size={13}
                  color={index === 2 ? colors.success : colors.muted}
                  strokeWidth={1.9}
                />
              </div>
              <div>
                <div
                  style={{
                    fontFamily: typography.mono,
                    fontSize: 10,
                    color: colors.subtle,
                    marginBottom: 3,
                  }}
                >
                  {item.label}
                </div>
                <div style={{ fontSize: 12, color: colors.fg, lineHeight: 1.28 }}>
                  {item.value}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function EvidenceHeader({ frame }: { frame: number }) {
  return (
    <header
      style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 28,
        opacity: fade(frame, 16, 22),
        transform: `translateY(${enterY(frame, 16, 28, 16, 0)}px)`,
      }}
    >
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            marginBottom: 10,
          }}
        >
          <Sparkles size={18} color={colors.brand} strokeWidth={1.8} />
          <StatusPill tone="success">memory updated</StatusPill>
        </div>
        <div style={{ fontSize: 31, fontWeight: 690, lineHeight: 1.06 }}>
          すべての判断にEvidenceが残る。
        </div>
        <div
          style={{
            marginTop: 9,
            fontSize: 16,
            color: colors.muted,
            lineHeight: 1.35,
          }}
        >
          プロジェクトごとにPMが賢くなる。
        </div>
      </div>
      <div
        style={{
          width: 354,
          borderRadius: radii.md,
          border: `1px solid ${colors.border}`,
          background: colors.surface2,
          padding: 14,
          fontSize: 12,
          color: colors.muted,
          lineHeight: 1.4,
        }}
      >
        Briefはログではない。判断、根拠、下流影響、品質シグナルを再利用できる形にする。
      </div>
    </header>
  );
}

export function EvidenceBriefScene() {
  const frame = useCurrentFrame();
  const evidenceToGraph = drawProgress(frame, 106, 54);
  const graphToBrief = drawProgress(frame, 178, 58);
  const footerProgress = drawProgress(frame, 302, 54);

  return (
    <AbsoluteFill
      style={{
        background: colors.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <CameraFrame scaleFrom={0.99} scaleTo={1} xFrom={16} xTo={0} start={0} duration={180}>
        <ProductWindow active="Evidence" title="Founder HQ">
          <div style={{ position: "relative", height: "100%" }}>
            <EvidenceHeader frame={frame} />
            <div
              style={{
                position: "relative",
                marginTop: 24,
                display: "grid",
                gridTemplateColumns: "340px 560px 1fr",
                gap: 18,
                alignItems: "start",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 326,
                  top: 176,
                  width: 54,
                  height: 1,
                  background: colors.border,
                  overflow: "hidden",
                  opacity: fade(frame, 92, 18),
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: 1,
                    background: colors.brand,
                    transform: `scaleX(${evidenceToGraph})`,
                    transformOrigin: "left",
                    opacity: 0.42,
                  }}
                />
              </div>
              <div
                style={{
                  position: "absolute",
                  left: 916,
                  top: 176,
                  width: 54,
                  height: 1,
                  background: colors.border,
                  overflow: "hidden",
                  opacity: fade(frame, 164, 18),
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: 1,
                    background: colors.brand,
                    transform: `scaleX(${graphToBrief})`,
                    transformOrigin: "left",
                    opacity: 0.42,
                  }}
                />
              </div>
              <EvidenceRail start={42} title="Decision Evidence" />
              <div
                style={{
                  opacity: fade(frame, 78, 24),
                  transform: `translateY(${enterY(frame, 78, 32, 18, 0)}px)`,
                }}
              >
                <MemoryGraphMini start={96} />
              </div>
              <div style={{ display: "grid", gap: 14 }}>
                <PMBrief frame={frame} start={138} />
                <PMQualityMetrics start={206} />
              </div>
            </div>
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                borderRadius: radii.md,
                border: `1px solid ${colors.border}`,
                background: colors.surface,
                padding: "15px 18px",
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 16,
                opacity: fade(frame, 286, 24),
                transform: `translateY(${enterY(frame, 286, 30, 18, 0)}px)`,
              }}
            >
              {[
                ["Remember", "判断とEvidenceを保存"],
                ["Retrieve", "関係グラフで次の質問に答える"],
                ["Improve", "品質指標で次のPM runを改善"],
              ].map(([label, value], index) => {
                const itemProgress = Math.min(1, footerProgress + index * 0.08);
                return (
                  <div key={label}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontFamily: typography.mono,
                        fontSize: 10,
                        color: colors.subtle,
                        marginBottom: 8,
                      }}
                    >
                      <span
                        style={{
                          width: 24,
                          height: 3,
                          borderRadius: 99,
                          background: colors.brand,
                          transform: `scaleX(${itemProgress})`,
                          transformOrigin: "left",
                          opacity: 0.38,
                        }}
                      />
                      {label}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 620, color: colors.fg }}>
                      {value}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </ProductWindow>
      </CameraFrame>
    </AbsoluteFill>
  );
}
