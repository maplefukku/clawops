import type { CSSProperties, ReactNode } from "react";
import { colors, radii, shadows, typography } from "../lib/tokens";

const navItems = [
  { key: "Goals", label: "ゴール" },
  { key: "Inbox", label: "インボックス" },
  { key: "Work", label: "作業" },
  { key: "Agents", label: "エージェント" },
  { key: "PM", label: "PM" },
  { key: "Evidence", label: "証跡" },
];

const sidebarItems = ["進行中ゴール", "要判断", "進行中", "レビュー", "記憶"];

export function ProductWindow({
  children,
  active = "Goals",
  title = "創業者HQ",
  subtitle = "自律PM OS",
  style,
}: {
  children: ReactNode;
  active?: string;
  title?: string;
  subtitle?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        width: 1480,
        height: 860,
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: radii.lg,
        boxShadow: shadows.window,
        overflow: "hidden",
        color: colors.fg,
        ...style,
      }}
    >
      <div
        style={{
          height: 54,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: `1px solid ${colors.border}`,
          background: "rgba(255, 255, 255, 0.86)",
          padding: "0 18px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", gap: 7 }}>
            {["#ff6b61", "#f5bd4f", "#61c555"].map((color) => (
              <span
                key={color}
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: 99,
                  background: color,
                  opacity: 0.86,
                }}
              />
            ))}
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.1 }}>
              {title}
            </div>
            <div style={{ color: colors.subtle, fontSize: 10, lineHeight: 1.3 }}>
              {subtitle}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          {navItems.map((item) => {
            const isActive = active === item.key;
            return (
              <div
                key={item.key}
                style={{
                  height: 30,
                  borderRadius: 6,
                  padding: "0 10px",
                  display: "flex",
                  alignItems: "center",
                  fontSize: 12,
                  color: isActive ? colors.fg : colors.muted,
                  background: isActive ? colors.surface2 : "transparent",
                  border: isActive
                    ? `1px solid ${colors.border}`
                    : "1px solid transparent",
                }}
              >
                {item.label}
              </div>
            );
          })}
        </div>
        <div
          style={{
            fontFamily: typography.mono,
            fontSize: 11,
            color: colors.subtle,
          }}
        >
          pm-runtime.live
        </div>
      </div>
      <div style={{ height: 806, display: "flex" }}>
        <aside
          style={{
            width: 220,
            borderRight: `1px solid ${colors.border}`,
            background: colors.surface2,
            padding: "22px 18px",
          }}
        >
          <div
            style={{
              fontSize: 11,
              color: colors.subtle,
              fontFamily: typography.mono,
              marginBottom: 18,
            }}
          >
            CLAWOPS
          </div>
          {sidebarItems.map((label, index) => (
            <div
              key={label}
              style={{
                height: 36,
                display: "flex",
                alignItems: "center",
                gap: 9,
                padding: "0 9px",
                borderRadius: 7,
                marginBottom: 4,
                background: index === 0 ? colors.surface : "transparent",
                border:
                  index === 0
                    ? `1px solid ${colors.border}`
                    : "1px solid transparent",
                fontSize: 12,
                color: index === 0 ? colors.fg : colors.muted,
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 99,
                  background: index === 0 ? colors.brand : colors.borderStrong,
                }}
              />
              {label}
            </div>
          ))}
        </aside>
        <main style={{ flex: 1, padding: 28 }}>{children}</main>
      </div>
    </div>
  );
}
