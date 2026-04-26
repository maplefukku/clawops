export const colors = {
  bg: "#fbfbfa",
  surface: "#ffffff",
  surface2: "#f7f7f5",
  surface3: "#f1f1ef",
  border: "#e5e5e5",
  borderStrong: "#d4d4d4",
  fg: "#242424",
  muted: "#666666",
  subtle: "#9a9a9a",
  brand: "#1f1f1f",
  success: "#2f9e68",
  successBg: "#edf8f2",
  info: "#2563eb",
  infoBg: "#eef5ff",
  running: "#4f46e5",
  runningBg: "#f0efff",
  warn: "#b7791f",
  warnBg: "#fff7e6",
  danger: "#c53030",
  dangerBg: "#fff0f0",
  critical: "#262626",
  criticalBg: "#f0f0ef",
  line: "rgba(36, 36, 36, 0.14)",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radii = {
  sm: 5,
  md: 8,
  lg: 10,
  xl: 14,
};

export const shadows = {
  window: "0 22px 60px rgba(0, 0, 0, 0.1)",
  popover: "0 12px 30px rgba(0, 0, 0, 0.1)",
  soft: "0 8px 22px rgba(0, 0, 0, 0.06)",
};

export const typography = {
  sans:
    '"Geist", "Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  mono:
    '"Geist Mono", "SF Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

export type StatusTone =
  | "neutral"
  | "info"
  | "success"
  | "warn"
  | "danger"
  | "running"
  | "critical";

export const statusTokens: Record<
  StatusTone,
  { bg: string; fg: string; ring: string; dot: string }
> = {
  neutral: {
    bg: colors.surface2,
    fg: colors.muted,
    ring: colors.border,
    dot: colors.subtle,
  },
  info: {
    bg: colors.infoBg,
    fg: colors.info,
    ring: "rgba(37, 99, 235, 0.2)",
    dot: colors.info,
  },
  success: {
    bg: colors.successBg,
    fg: colors.success,
    ring: "rgba(47, 158, 104, 0.24)",
    dot: colors.success,
  },
  warn: {
    bg: colors.warnBg,
    fg: colors.warn,
    ring: "rgba(183, 121, 31, 0.24)",
    dot: colors.warn,
  },
  danger: {
    bg: colors.dangerBg,
    fg: colors.danger,
    ring: "rgba(197, 48, 48, 0.22)",
    dot: colors.danger,
  },
  running: {
    bg: colors.runningBg,
    fg: colors.running,
    ring: "rgba(79, 70, 229, 0.2)",
    dot: colors.running,
  },
  critical: {
    bg: colors.criticalBg,
    fg: colors.critical,
    ring: "rgba(38, 38, 38, 0.2)",
    dot: colors.critical,
  },
};
