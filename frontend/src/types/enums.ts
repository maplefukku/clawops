export const RISK_TIERS = ["green", "yellow", "orange", "red", "black"] as const;
export type RiskTier = (typeof RISK_TIERS)[number];

export const CONFIDENCE_LEVELS = [
  "exact",
  "derived",
  "inferred",
  "conflict",
  "unknown",
] as const;
export type Confidence = (typeof CONFIDENCE_LEVELS)[number];

export const RUN_STATUSES = [
  "queued",
  "running",
  "succeeded",
  "failed",
  "cancelled",
  "blocked",
] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

export const AGENT_STATUSES = [
  "active",
  "idle",
  "stale",
  "archived",
  "unknown",
] as const;
export type AgentStatus = (typeof AGENT_STATUSES)[number];

export const APPROVAL_STATUSES = [
  "pending",
  "approved",
  "approved_with_constraints",
  "denied",
  "expired",
] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const POLICY_DECISIONS = [
  "allow",
  "allow_with_constraints",
  "require_approval",
  "deny",
] as const;
export type PolicyDecisionKind = (typeof POLICY_DECISIONS)[number];

export const EVENT_TYPES = [
  "tool_call",
  "model_call",
  "policy_check",
  "approval_request",
  "approval_decided",
  "side_effect",
  "artifact_created",
  "snapshot_taken",
  "error",
  "info",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const APPROVAL_SCOPES = [
  "once",
  "task",
  "session",
  "agent",
  "action_type",
  "resource",
  "time_limited",
] as const;
export type ApprovalScope = (typeof APPROVAL_SCOPES)[number];
