# 24 Simplified UI Task Register

## Goal

ClawOps の通常利用画面を、監視ダッシュボードから「今日の一手を出す PM OS」に変える。

Primary IA:

```text
Today
  one human action
  quiet progress

Work
  exceptions only

Ask
  steer PM

More
  secondary and advanced surfaces
```

## Feedback Loop

```text
Design task
  -> implement smallest slice
  -> run lint/type/build check where practical
  -> inspect UI in browser
  -> tighten copy/layout
  -> update this register
```

## Tasks

| ID | Task | Scope | Status | Acceptance |
| --- | --- | --- | --- | --- |
| SUI-01 | Simplify navigation | App shell, sidebar, mobile nav, root redirect | Done | Primary nav shows Today, Work, Ask, More. Advanced items are secondary. |
| SUI-02 | Reframe Home as Today | `/home` and decision card | Done | First screen answers "Do I need to act today?" with one action and quiet progress. |
| SUI-03 | Reframe Work as exceptions | `/work` | Done | Default view shows blocked, waiting, overdue, or review-needed work only. |
| SUI-04 | Reframe PM as Ask | `/pm` | Done | User sees one prompt surface plus simple suggested PM commands. |
| SUI-05 | Add More surface | `/more` | Done | Secondary routes remain reachable without crowding normal navigation. |
| SUI-06 | Verification pass | lint/build/browser | Done with unrelated TS blockers | No obvious layout breakage, TS/lint issues addressed or documented. |
| SUI-07 | Visual-first feedback pass | `/home`, `/work` | Done | Goal progress and work exceptions are understood through visual signals before numbers or text. |

## Microtasks

### SUI-01

- [x] Reduce desktop primary nav to Today, Work, Ask.
- [x] Move Goals, Inbox, Agents, Autonomy, Org, Deliverables, Advanced into More.
- [x] Replace mobile horizontal nav with a compact bottom nav.
- [x] Send `/` to `/home`.
- [x] Reduce founder top bar chrome.

### SUI-02

- [x] Remove dashboard-style brief sections from `/home`.
- [x] Keep active goal, progress, one decision, and quiet running list.
- [x] Let the primary decision action complete the recommended option when possible.
- [x] Keep fallback for "nothing needs you".

### SUI-03

- [x] Replace default task table with an exception list.
- [x] Include blocked, waiting on human, overdue, and review-needed work.
- [x] Keep everything-else-is-on-track empty state.
- [x] Preserve links to deeper assignment or PM explanation.

### SUI-04

- [x] Make the input the hero control.
- [x] Add suggested commands for status, blocked work, replan, risk reduction, priority change, pause.
- [x] Keep focused inbox context when arriving from Today.
- [x] Keep draft-action confirmation flow.

### SUI-05

- [x] Create `/more`.
- [x] Group secondary product routes.
- [x] Group advanced/audit routes.

### SUI-07

- [x] Remove visible progress percentage from Today.
- [x] Add visual goal progress rail and milestones.
- [x] Add action-state signal glyph to Today decision card.
- [x] Add visual exception map to Work.
- [x] Use icon/dot/rail indicators before explanatory text in Work.

## Feedback Notes

- Nav review found `/health` should use `/advanced/health`; fixed in sidebar and More.
- Nav review found `More` active state could double-highlight on desktop; fixed by limiting parent active behavior to mobile.
- Nav review found mobile safe-area spacing risk; fixed with `env(safe-area-inset-bottom)`.
- User feedback: the simplified UI should be visual-first, not number/text-first. Added visual progress, state glyphs, and work exception map.

### SUI-06

- [x] Run lint.
- [x] Run build or type-equivalent check.
- [x] Start local dev server.
- [x] Inspect Today, Work, Ask, More on local browser.
- [x] Record remaining risks.

Verification notes:

- Targeted lint passed for changed UI files.
- `pnpm exec tsc --noEmit --pretty false` is blocked by existing errors in assignments, inbox, InboxDetail, TimelineList, and inbox-priority. No errors pointed at the simplified UI files.
- Browser smoke check passed for `/`, `/home`, `/work`, `/pm`, and `/more` on the local dev server.
