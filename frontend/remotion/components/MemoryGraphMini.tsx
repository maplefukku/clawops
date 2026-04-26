import { useCurrentFrame } from "remotion";
import { memoryEdges, memoryNodes } from "../data/demoState";
import { drawProgress, fade } from "../lib/animation";
import { colors, radii, typography } from "../lib/tokens";

const getNode = (id: string) => {
  const node = memoryNodes.find((item) => item.id === id);
  if (!node) {
    throw new Error(`Missing memory graph node: ${id}`);
  }
  return node;
};

export function MemoryGraphMini({
  start = 0,
}: {
  start?: number;
}) {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        width: 560,
        height: 350,
        borderRadius: radii.md,
        border: `1px solid ${colors.border}`,
        background: colors.surface,
        position: "relative",
        overflow: "hidden",
        padding: 16,
      }}
    >
      <div style={{ position: "relative", zIndex: 2 }}>
        <div style={{ fontSize: 14, fontWeight: 650 }}>Memory Graph</div>
        <div
          style={{
            marginTop: 3,
            fontFamily: typography.mono,
            fontSize: 10,
            color: colors.subtle,
          }}
        >
          GraphRAG-ready relationships
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.75,
        }}
      >
        {memoryEdges.map(([fromId, toId], index) => {
          const from = getNode(fromId);
          const to = getNode(toId);
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const length = Math.sqrt(dx * dx + dy * dy);
          const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
          const lineProgress = drawProgress(frame, start + 18 + index * 14, 22);
          return (
            <div
              key={`${fromId}-${toId}`}
              style={{
                position: "absolute",
                left: from.x + 46,
                top: from.y + 58,
                width: length,
                height: 1,
                transformOrigin: "0 0",
                transform: `rotate(${angle}deg) scaleX(${lineProgress})`,
                background: index >= 3 ? colors.brand : colors.borderStrong,
                opacity: index >= 3 ? 0.38 : 0.7,
              }}
            />
          );
        })}
        {memoryNodes.map((node, index) => {
          const isPath = ["decision", "evidence", "writer", "qa"].includes(node.id);
          return (
            <div
              key={node.id}
              style={{
                position: "absolute",
                left: node.x,
                top: node.y + 32,
                minWidth: 104,
                height: 38,
                borderRadius: 999,
                border: `1px solid ${isPath ? colors.brand : colors.border}`,
                background: isPath ? colors.criticalBg : colors.surface2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "0 12px",
                fontSize: 11,
                color: isPath ? colors.fg : colors.muted,
                fontWeight: isPath ? 620 : 500,
                opacity: fade(frame, start + index * 10, 16),
              }}
            >
              {node.label}
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          left: 18,
          right: 18,
          bottom: 16,
          borderTop: `1px solid ${colors.border}`,
          paddingTop: 12,
          display: "grid",
          gap: 5,
          fontSize: 11,
          color: colors.muted,
        }}
      >
        <div>
          Query: <span style={{ color: colors.fg }}>Why is launch blocked?</span>
        </div>
        <div>
          {"Path: pricing decision -> competitor scan -> writer unblocked -> QA waits"}
        </div>
      </div>
    </div>
  );
}
