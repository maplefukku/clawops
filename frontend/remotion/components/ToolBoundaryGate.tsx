import { LockKeyhole, ShieldCheck } from "lucide-react";
import { useCurrentFrame } from "remotion";
import {
  agentLabel,
  agents,
  gateLabel,
  permissionLabel,
} from "../data/demoState";
import { fade } from "../lib/animation";
import { colors, radii, typography } from "../lib/tokens";
import { StatusPill } from "./StatusPill";

export function ToolBoundaryGate({
  start = 0,
}: {
  start?: number;
}) {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        width: 352,
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        padding: 18,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        <ShieldCheck size={18} color={colors.brand} strokeWidth={1.8} />
        <div>
          <div style={{ fontSize: 14, fontWeight: 650 }}>ツール境界</div>
          <div
            style={{
              marginTop: 3,
              fontFamily: typography.mono,
              fontSize: 10,
              color: colors.subtle,
            }}
          >
            MCP対応 / サンドボックス実行
          </div>
        </div>
      </div>
      <div style={{ marginTop: 16, display: "grid", gap: 8 }}>
        {agents.map((agent, index) => {
          const approval = agent.gate.includes("approval");
          const blocked = agent.permission === "Production deploy";
          return (
            <div
              key={`${agent.name}-${agent.permission}`}
              style={{
                minHeight: 40,
                display: "grid",
                gridTemplateColumns: "18px 1fr auto",
                alignItems: "center",
                gap: 9,
                opacity: fade(frame, start + index * 11, 14),
              }}
            >
              <LockKeyhole
                size={15}
                color={approval ? colors.warn : colors.success}
                strokeWidth={1.8}
              />
              <div>
                <div style={{ fontSize: 12, color: colors.fg }}>
                  {permissionLabel(agent.permission)}
                </div>
                <div
                  style={{
                    marginTop: 2,
                    fontSize: 10,
                    color: colors.subtle,
                    fontFamily: typography.mono,
                  }}
                >
                  {agentLabel(agent.name)}エージェント
                </div>
              </div>
              <StatusPill
                tone={blocked ? "danger" : approval ? "warn" : "success"}
                dot={false}
              >
                {blocked ? "インボックスへ送る" : gateLabel(agent.gate)}
              </StatusPill>
            </div>
          );
        })}
      </div>
    </div>
  );
}
