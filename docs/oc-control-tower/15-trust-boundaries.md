# 15 Trust Boundaries

## Purpose

This document defines what the system trusts, partially trusts, and does not trust.

## Trusted

Trusted components are still audited, but the system may use them as control-plane authorities.

```text
Control Tower backend process
Control Tower SQLite after integrity check
Gateway response after auth/pairing
policy evaluator code
redaction engine code
```

## Partially Trusted

Partially trusted data can inform UI and decisions but needs source confidence, hash, and conflict handling.

```text
.openclaw files
Gateway logs
OTel spans/metrics/logs
workspace files
skills metadata
task stores
cron run files
memory DB metadata
session indexes
```

Rules:

- preserve source references
- store hashes
- mark parse errors
- do not silently overwrite conflicting sources
- do not display sensitive payloads without redaction

## Untrusted

Untrusted content is never evidence by itself.

```text
raw user/channel messages
agent-generated summaries
web content
plugin-provided descriptions
tool output text
LLM output
inferred correlations
raw markdown in workspaces
```

Rules:

- render as inert content
- sanitize before display
- label summaries as summaries
- require evidence refs for claims
- do not approve red actions based only on untrusted content

## Evidence vs Summary

Agent-generated summaries are not evidence.

They are navigation aids to evidence.

```text
summary: "Research Agent found 5 sources"
evidence: source records, URLs, tool call result, artifact hash
```

## Boundary Diagram

```text
Untrusted Inputs
  user/channel messages
  web content
  tool output
  agent summaries
        ↓
Partially Trusted Evidence
  session JSONL
  logs
  OTel
  workspace files
  task stores
        ↓
Trusted Processing
  Control Tower backend
  redaction
  policy evaluator
  correlation engine
        ↓
UI Claims
  claims with confidence
  evidence refs
  conflicts
  redaction state
```

## Boundary Rules

1. UI never reads `.openclaw` directly.
2. UI never receives raw unredacted payload by default.
3. Backend never mutates `.openclaw` in P0.
4. Gateway mutation requires Operator Mode.
5. PM Agent cannot cross into approval authority.
6. Inferred correlation cannot be hidden as fact.
7. Raw evidence access requires reason and audit.

## Approval Trust Rule

Privileged approval is blocked when critical inputs are not trustworthy enough.

```text
red action + inferred critical relationship = cannot approve
red action + conflict = cannot approve
red action + unknown policy = approval_required or blocked
black action = blocked
```
