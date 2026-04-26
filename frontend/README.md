# ClawOps

ClawOps is an Autonomous PM OS for Human x AI project operations.

The main demo flow is goal-first:

- Demo route: `/goals/goal-paid-beta-launch` - active Goal command center
- `/work` - Mission, Task Contract, Assignment progress
- `/inbox` - human-required decisions and approvals
- `/pm` - PM conversation and replanning surface
- `/agents`, `/runs`, `/approvals`, `/governance`, `/health` - advanced audit and recovery views

## Run Locally

```bash
pnpm install
pnpm dev:local
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

Local live route: [http://127.0.0.1:3000/health](http://127.0.0.1:3000/health).

If another device in the same Tailscale tailnet needs access:

```bash
pnpm dev:tailnet
```

Useful local checks:

```bash
pnpm access:doctor
pnpm access:status
```

PM Agent artifact persistence check:

```bash
pnpm verify:pm-agent
```

The first pass runs `production_deploy` against the local dev server and writes
the artifact IDs to `.clawops/pm-agent-persistence-manifest.json`. After
restarting the dev server, run:

```bash
pnpm verify:pm-agent -- --second-pass
```

The second pass only reads back the saved trace, snapshot, vector-memory,
approval, and Goal links over HTTP.

## Data Source

Vercel deployments intentionally use mock data. The public demo route is
`/goals/goal-paid-beta-launch`, with PM planning, Goal, and Inbox centered on
mock PM OS state.

Local development can use live OpenClaw data when `~/.openclaw/openclaw.json`
exists. The app reads OpenClaw state read-only for Agents, Runs, Health, and
Sync, and checks the local Gateway at:

```bash
OPENCLAW_GATEWAY_URL=http://127.0.0.1:18789
```

Data modes shown in the UI:

- `mock` - Vercel/public demo data.
- `live` - local OpenClaw read-only data for Agents, Runs, Health, and Sync.
- `fallback` - mock PM OS state while local live data is unavailable.

Override data mode locally with:

```bash
CLAWOPS_DATA_MODE=mock
CLAWOPS_DATA_MODE=live
```

## Submission Checks

Run these before handing off:

```bash
pnpm lint
pnpm exec tsc --noEmit --incremental false --pretty false
pnpm build
```

Current known limitation: there is no `pnpm test` script yet. The handoff quality
gate is lint, TypeScript, production build, and a smoke check of the primary demo
routes.

## Notes

- `/goals/new` is a structured Goal Definition prototype. The ready demo path is
  the seeded paid-beta Goal.
- Production deploy, external send, payments, destructive actions, and privileged
  agent creation are represented as approval-gated flows.
- Advanced OpenClaw runtime inspection remains available, but the product center
  is Goal -> PM plan -> Work -> Inbox.
