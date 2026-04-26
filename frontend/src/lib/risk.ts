import type { RiskTier } from "@/types/enums";

export const RISK_LABEL: Record<RiskTier, string> = {
  green: "低",
  yellow: "中",
  orange: "注意",
  red: "高",
  black: "重大",
};

export const RISK_COLOR_VAR: Record<RiskTier, string> = {
  green: "var(--color-risk-green)",
  yellow: "var(--color-risk-yellow)",
  orange: "var(--color-risk-orange)",
  red: "var(--color-risk-red)",
  black: "var(--color-risk-black)",
};

export const RISK_RANK: Record<RiskTier, number> = {
  green: 0,
  yellow: 1,
  orange: 2,
  red: 3,
  black: 4,
};

export const INBOX_RISK_TIER: Record<"low" | "medium" | "high", RiskTier> = {
  low: "green",
  medium: "yellow",
  high: "red",
};
