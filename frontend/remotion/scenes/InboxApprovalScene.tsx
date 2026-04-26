import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  PlayCircle,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  interpolateColors,
  useCurrentFrame,
} from "remotion";
import { CameraFrame } from "../components/CameraFrame";
import { Cursor } from "../components/Cursor";
import { GuardrailTrace } from "../components/GuardrailTrace";
import { ProductWindow } from "../components/ProductWindow";
import { StatusPill } from "../components/StatusPill";
import { agentLabel, agents, approval, statusLabel } from "../data/demoState";
import { drawProgress, enterX, enterY, fade, scaleIn } from "../lib/animation";
import { colors, radii, shadows, typography, type StatusTone } from "../lib/tokens";

const blockerNames = ["Writer", "Dev", "QA"];
const blockers = agents.filter((agent) => blockerNames.includes(agent.name));

const metricTone: Record<string, StatusTone> = {
  medium: "warn",
  derived: "info",
};

const metricValueLabel: Record<string, string> = {
  medium: "中",
  derived: "根拠あり",
};

function ApprovalMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: StatusTone;
}) {
  return (
    <div
      style={{
        borderRadius: radii.sm,
        border: `1px solid ${colors.border}`,
        background: colors.surface2,
        padding: "12px 13px",
      }}
    >
      <div
        style={{
          fontFamily: typography.mono,
          fontSize: 10,
          color: colors.subtle,
          marginBottom: 8,
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
      <StatusPill tone={tone} dot={false}>
        {value}
      </StatusPill>
    </div>
  );
}

function ApprovalButton({ progress }: { progress: number }) {
  const buttonColor = interpolateColors(progress, [0, 1], [colors.brand, colors.success]);
  const ringOpacity = interpolate(progress, [0, 0.55, 1], [0, 0.22, 0.08], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div
      style={{
        position: "relative",
        width: 206,
        height: 48,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: -9,
          borderRadius: 14,
          background: colors.success,
          opacity: ringOpacity,
          transform: `scale(${1 + progress * 0.08})`,
        }}
      />
      <div
        style={{
          position: "relative",
          height: 48,
          borderRadius: 8,
          background: buttonColor,
          color: colors.surface,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 9,
          fontSize: 14,
          fontWeight: 650,
          boxShadow: shadows.soft,
          transform: `scale(${interpolate(progress, [0, 0.18, 1], [1, 0.97, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })})`,
        }}
      >
        {progress > 0.72 ? (
          <CheckCircle2 size={17} strokeWidth={2} />
        ) : (
          <UserCheck size={17} strokeWidth={2} />
        )}
        {progress > 0.72 ? "承認済み" : "承認"}
      </div>
    </div>
  );
}

function DecisionCard({ frame }: { frame: number }) {
  const approvalProgress = drawProgress(frame, 292, 46);
  const statusTone: StatusTone = approvalProgress > 0.66 ? "success" : "danger";
  const statusLabel =
    approvalProgress > 0.66 ? "承認を記録" : "人間承認が必要";

  return (
    <section
      style={{
        borderRadius: radii.lg,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        boxShadow: shadows.popover,
        padding: 22,
        opacity: fade(frame, 36, 26),
        transform: `translateY(${enterY(frame, 36, 30, 18, 0)}px) scale(${scaleIn(
          frame,
          36,
          30,
          0.985,
          1,
        )})`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 28 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <UserCheck size={20} color={colors.brand} strokeWidth={1.8} />
            <StatusPill tone={statusTone}>{statusLabel}</StatusPill>
          </div>
          <h1
            style={{
              margin: "18px 0 0",
              fontSize: 31,
              lineHeight: 1.06,
              fontWeight: 680,
              letterSpacing: 0,
              color: colors.fg,
            }}
          >
            {approval.title}
          </h1>
          <div
            style={{
              marginTop: 11,
              fontSize: 14,
              color: colors.muted,
              lineHeight: 1.45,
              maxWidth: 520,
            }}
          >
            この判断は公開料金、コピー、チェックアウト、受け入れ条件に影響するため、
            PMは下流タスクを一時停止する。
          </div>
        </div>
        <ApprovalButton progress={approvalProgress} />
      </div>
      <div
        style={{
          marginTop: 20,
          display: "grid",
          gridTemplateColumns: "1.35fr 0.65fr 0.65fr",
          gap: 12,
        }}
      >
        <div
          style={{
            borderRadius: radii.sm,
            border: `1px solid ${colors.border}`,
            background: colors.surface2,
            padding: "12px 13px",
          }}
        >
          <div
            style={{
              fontFamily: typography.mono,
              fontSize: 10,
              color: colors.subtle,
              marginBottom: 8,
              textTransform: "uppercase",
            }}
          >
            停止対象
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 13,
              fontWeight: 620,
            }}
          >
            {approval.blocks}
          </div>
        </div>
        <ApprovalMetric
          label="リスク"
          value={metricValueLabel[approval.risk] ?? approval.risk}
          tone={metricTone[approval.risk] ?? "neutral"}
        />
        <ApprovalMetric
          label="信頼度"
          value={metricValueLabel[approval.confidence] ?? approval.confidence}
          tone={metricTone[approval.confidence] ?? "neutral"}
        />
      </div>
      <div
        style={{
          marginTop: 14,
          borderRadius: radii.sm,
          border: `1px solid ${colors.border}`,
          background: colors.surface,
          padding: "13px 14px",
          display: "grid",
          gridTemplateColumns: "24px 1fr",
          gap: 10,
          alignItems: "center",
        }}
      >
        <AlertTriangle size={16} color={colors.warn} strokeWidth={1.8} />
        <div>
          <div style={{ fontSize: 12, color: colors.muted, marginBottom: 3 }}>
            PMの推奨
          </div>
          <div style={{ fontFamily: typography.mono, fontSize: 13, color: colors.fg }}>
            {approval.recommendation}
          </div>
        </div>
      </div>
    </section>
  );
}

function BlockerCard({
  agent,
  index,
  progress,
  frame,
}: {
  agent: (typeof agents)[number];
  index: number;
  progress: number;
  frame: number;
}) {
  const localProgress = drawProgress(frame, 322 + index * 12, 34);
  const shownProgress = Math.max(progress, localProgress * progress);
  const tone: StatusTone = shownProgress > 0.52 ? "running" : "danger";
  const status = shownProgress > 0.52 ? "running" : "blocked";
  const borderColor = interpolateColors(shownProgress, [0, 1], [colors.border, colors.running]);
  const bgColor = interpolateColors(shownProgress, [0, 1], [colors.surface, colors.runningBg]);

  return (
    <div
      style={{
        position: "relative",
        minHeight: 118,
        borderRadius: radii.md,
        border: `1px solid ${borderColor}`,
        background: bgColor,
        padding: 15,
        overflow: "hidden",
        opacity: fade(frame, 138 + index * 14, 18),
        transform: `translateY(${enterY(frame, 138 + index * 14, 24, 14, 0)}px)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          background: colors.running,
          transform: `scaleY(${shownProgress})`,
          transformOrigin: "top",
          opacity: 0.84,
        }}
      />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 999,
              background: shownProgress > 0.52 ? colors.running : colors.dangerBg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {shownProgress > 0.52 ? (
              <PlayCircle size={14} color={colors.surface} strokeWidth={2} />
            ) : (
              <LockKeyhole size={13} color={colors.danger} strokeWidth={2} />
            )}
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 650 }}>{agentLabel(agent.name)}</div>
            <div
              style={{
                marginTop: 2,
                fontFamily: typography.mono,
                fontSize: 10,
                color: colors.subtle,
              }}
            >
              {agent.role}
            </div>
          </div>
        </div>
        <StatusPill tone={tone} dot={false}>
          {statusLabel(status)}
        </StatusPill>
      </div>
      <div
        style={{
          marginTop: 13,
          fontSize: 12,
          color: colors.muted,
          lineHeight: 1.35,
        }}
      >
        {agent.task}
      </div>
      <div
        style={{
          marginTop: 12,
          height: 4,
          borderRadius: 99,
          background: colors.surface,
          overflow: "hidden",
          border: `1px solid ${colors.border}`,
        }}
      >
        <div
          style={{
            height: 4,
            width: `${Math.max(8, shownProgress * 100)}%`,
            background: shownProgress > 0.52 ? colors.running : colors.danger,
            opacity: shownProgress > 0.52 ? 0.82 : 0.55,
          }}
        />
      </div>
    </div>
  );
}

function InboxHeader({ frame }: { frame: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 24,
        opacity: fade(frame, 18, 22),
        transform: `translateY(${enterY(frame, 18, 28, 16, 0)}px)`,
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
          <ShieldAlert size={18} color={colors.danger} strokeWidth={1.8} />
          <StatusPill tone="danger">承認ゲート</StatusPill>
        </div>
        <div style={{ fontSize: 26, fontWeight: 680, lineHeight: 1.08 }}>
          人間が必要な判断だけをインボックスへ。
        </div>
      </div>
      <div
        style={{
          width: 310,
          borderRadius: radii.md,
          border: `1px solid ${colors.border}`,
          background: colors.surface2,
          padding: 14,
          fontSize: 12,
          color: colors.muted,
          lineHeight: 1.4,
        }}
      >
        PMはエージェントを進めながら、方針・リスク・影響範囲が大きい判断だけを創業者へ渡す。
      </div>
    </div>
  );
}

export function InboxApprovalScene() {
  const frame = useCurrentFrame();
  const approvalProgress = drawProgress(frame, 306, 58);
  const connectorProgress = drawProgress(frame, 318, 54);

  return (
    <AbsoluteFill
      style={{
        background: colors.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <CameraFrame scaleFrom={0.985} scaleTo={1} yFrom={10} yTo={0} duration={160}>
        <ProductWindow active="Inbox" title="創業者HQ">
          <div style={{ position: "relative", height: "100%" }}>
            <InboxHeader frame={frame} />
            <div
              style={{
                marginTop: 22,
                display: "grid",
                gridTemplateColumns: "1fr 360px",
                gap: 22,
              }}
            >
              <div>
                <DecisionCard frame={frame} />
                <div
                  style={{
                    margin: "18px 0 15px",
                    display: "grid",
                    gridTemplateColumns: "1fr 42px 1fr",
                    alignItems: "center",
                    gap: 12,
                    opacity: fade(frame, 116, 20),
                  }}
                >
                  <div style={{ height: 1, background: colors.border }} />
                  <div
                    style={{
                      width: 42,
                      height: 28,
                      borderRadius: 999,
                      border: `1px solid ${colors.border}`,
                      background: colors.surface,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <ArrowRight
                      size={15}
                      color={connectorProgress > 0.4 ? colors.running : colors.subtle}
                      strokeWidth={1.9}
                    />
                  </div>
                  <div style={{ height: 1, background: colors.border, position: "relative" }}>
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        background: colors.running,
                        transform: `scaleX(${connectorProgress})`,
                        transformOrigin: "left",
                        opacity: 0.65,
                      }}
                    />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
                  {blockers.map((agent, index) => (
                    <BlockerCard
                      key={agent.name}
                      agent={agent}
                      index={index}
                      progress={approvalProgress}
                      frame={frame}
                    />
                  ))}
                </div>
              </div>
              <div
                style={{
                  opacity: fade(frame, 92, 24),
                  transform: `translateX(${enterX(frame, 92, 30, 22, 0)}px)`,
                }}
              >
                <GuardrailTrace start={118} />
                <div
                  style={{
                    marginTop: 14,
                    borderRadius: radii.md,
                    border: `1px solid ${colors.border}`,
                    background: colors.surface,
                    padding: 16,
                  }}
                >
                  <div
                    style={{
                      fontFamily: typography.mono,
                      fontSize: 10,
                      color: colors.subtle,
                      marginBottom: 12,
                    }}
                  >
                    下流の状態
                  </div>
                  {["ライターが文案を開始", "開発の公開経路が開く", "QAテストがキューに入る"].map(
                    (item, index) => {
                      const rowProgress = drawProgress(frame, 340 + index * 13, 28);
                      return (
                        <div
                          key={item}
                          style={{
                            display: "grid",
                            gridTemplateColumns: "20px 1fr",
                            alignItems: "center",
                            gap: 8,
                            minHeight: 30,
                            opacity: fade(frame, 154 + index * 12, 14),
                          }}
                        >
                          <CheckCircle2
                            size={15}
                            color={rowProgress > 0.55 ? colors.success : colors.subtle}
                            strokeWidth={1.9}
                          />
                          <span
                            style={{
                              fontSize: 12,
                              color: rowProgress > 0.55 ? colors.fg : colors.muted,
                              fontWeight: rowProgress > 0.55 ? 620 : 460,
                            }}
                          >
                            {item}
                          </span>
                        </div>
                      );
                    },
                  )}
                </div>
              </div>
            </div>
          </div>
        </ProductWindow>
      </CameraFrame>
      <Cursor
        from={{ x: 1460, y: 186 }}
        to={{ x: 1048, y: 438 }}
        start={214}
        duration={70}
        clickFrame={292}
      />
    </AbsoluteFill>
  );
}
