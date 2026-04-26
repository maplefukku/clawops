import type { Confidence, RiskTier } from "@/types/enums";

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  exact: "確定",
  derived: "根拠から判断",
  inferred: "推定",
  conflict: "根拠が矛盾",
  unknown: "不明",
};

export const CONFIDENCE_DESCRIPTION: Record<Confidence, string> = {
  exact: "一次ソースから直接確認できています。",
  derived: "関連する根拠から決定的なルールで導出しています。",
  inferred: "一次ソース確認なしの推定関係です。",
  conflict: "ソース同士が矛盾しています。手動確認が必要です。",
  unknown: "この主張を確立する根拠が不足しています。",
};

const APPROVAL_BLOCKING: Record<Confidence, boolean> = {
  exact: false,
  derived: false,
  inferred: true,
  conflict: true,
  unknown: true,
};

export function blocksApproval(
  confidence: Confidence,
  risk: RiskTier,
): boolean {
  if (risk === "red" || risk === "black") {
    return APPROVAL_BLOCKING[confidence];
  }
  return false;
}

export function blockReason(confidence: Confidence): string {
  if (confidence === "inferred")
    return "関係が推定のまま高リスク操作は承認できません。";
  if (confidence === "conflict")
    return "根拠が競合している高リスク操作は承認できません。";
  if (confidence === "unknown")
    return "根拠が不明な高リスク操作は承認できません。";
  return "";
}
