# ClawOps v2 — 1-Page TL;DR

## Thesis

v2 is not a dashboard. Founder HQ for a mixed human + AI org.
PM agent is chief of staff: triages everything, surfaces only what needs the founder.
One chat surface; all agent work underneath.

## 4 Screens

- `/home` — Morning brief. What changed. What needs you. Max 7 lines.
- `/inbox` — Human-required: approvals, decisions, escalations. Act or dismiss.
- `/work` — Mission + task tree. Progress and ownership. No raw logs.
- `/pm` — Chat with PM agent. Redirect, reprioritize, cancel, ask.

## PM Agent's Job

- observe — reads tasks, sessions, approval queue, confidence layers
- classify — auto / human_required / deferred
- triage — decides or delegates; escalates only on 7 conditions below
- act — delegate, create inbox item, pause/resume mission

## v1 Inspector UI

Moved to `/advanced/*`. Audit/recovery layer. All 4 screens stay functional.

## Phase Plan

- **A**: 4 founder screens with mock data. v1 migrated to `/advanced/*`. Deploy Vercel.
  PM chat uses `lib/mock-pm-state.ts`. No OpenClaw needed.
- **B**: `founder-pm` agent live in OpenClaw. Route handlers proxy to gateway when
  `OPENCLAW_GATEWAY_URL` set. Live data for `/inbox` and `/work`. Falls back to mock +
  "PM offline" banner if gateway unreachable. Local-only.

## Decision Policy (escalation)

PM asks the human only when:

1. Irreversible external side-effect (deploy, send, delete, charge)
2. Confidence is `conflict` or `unknown` on any relevant artifact
3. Risk tier is `critical` on any task in the path
4. PM attempted same task 2+ times without success
5. Action requires credentials the PM does not hold
6. Sub-agent refuses or returns unhandled error
7. Founder has set a manual hold on the mission or task

If none match, PM decides or delegates. No asking the human as a shortcut.
