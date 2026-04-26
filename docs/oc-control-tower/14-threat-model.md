# 14 Threat Model

## Purpose

This document defines threats against OpenClaw Control Tower and `.openclaw Inspector`.

The system observes and controls privileged agents. It therefore becomes part of the security boundary.

## Assets

Control Tower protects:

- Gateway token and pairing state
- normalized event database
- source records
- raw evidence references
- redacted evidence
- audit logs
- approval decisions
- approval idempotency keys
- policy bundles
- policy snapshots
- workspace/config/skill/memory snapshots
- evidence export bundles

## Trust Assumption

Control Tower must not trust content just because it came from OpenClaw.

OpenClaw transcripts, tool outputs, web content, plugin descriptions, workspace markdown, and agent-generated summaries may all contain hostile or misleading content.

## Threats From OpenClaw Inputs

### Prompt Injection From User Or Channel

Risk:

- raw inbound messages may instruct the Inspector UI or PM Agent to misrepresent evidence
- transcript content may include markdown/script-like payloads

Controls:

- treat transcripts as untrusted data
- sanitize markdown
- display as data, not executable UI
- never treat agent-generated summaries as evidence

### Malicious Skill Or Plugin

Risk:

- skill metadata may lie about behavior
- skill content may include shell/network behavior
- plugin-provided descriptions may be prompt-injection payloads

Controls:

- store source/version/hash
- risk-score supply chain separately
- require review for install/update
- show configured/effective/observed capability differences

### Stale Local Files

Risk:

- disk-only agent directories look active
- stale task DB rows show false running tasks

Controls:

- classify stale/unknown explicitly
- prefer Gateway for live state
- preserve conflicts
- never silently merge stale records

### Compromised Workspace Instruction

Risk:

- `AGENTS.md`, `SOUL.md`, `TOOLS.md`, `HEARTBEAT.md`, or `MEMORY.md` changes alter behavior

Controls:

- snapshot hashes
- show diff before/around high-risk runs
- link runs to nearest snapshots

### Credential Leakage Through Logs

Risk:

- transcripts/logs/tool args may contain tokens

Controls:

- redaction before display
- credential paths hash-only
- raw access requires reason and audit
- redaction failure blocks display/export

### Browser Session Abuse

Risk:

- browser automation may carry authenticated context

Controls:

- model browser sessions as resources
- classify as orange/red depending on auth context
- show side effects and externality

### Host Shell Abuse

Risk:

- shell commands can escape workspace and modify host

Controls:

- distinguish sandbox exec from host exec
- model exec policy snapshots
- host exec defaults to approval_required or blocked

### Approval UI Deception

Risk:

- vague approval cards cause humans to approve unknown effects

Controls:

- show before/after
- show expected side effects
- show configured/effective/observed capability
- block red approvals if key correlation is inferred/conflict/unknown

### Correlation Mistake

Risk:

- UI claims the wrong run/session/task relationship

Controls:

- persist correlation_edges
- show confidence per relationship
- allow superseding edges
- preserve old inferred edges

### Operator Over-Approval

Risk:

- repeated clicks or broad approvals cause unintended execution

Controls:

- no bulk approve
- idempotency keys
- constraints schema
- audit each attempt

### PM Agent Overreach

Risk:

- PM Agent tries to approve, change policy, or hide evidence

Controls:

- PM Agent cannot call approval decision endpoints
- PM Agent output is proposal-only
- privileged endpoints require human/operator actor

## Threats Against Control Tower Itself

### Backend Path Traversal

Controls:

- canonical path validation
- configured root allowlist
- symlink not followed by default

### Malicious JSONL Payload

Controls:

- line-level safe parse
- parser errors as source records
- no raw payload in error UI

### Markdown/XSS Rendering

Controls:

- sanitize markdown
- render user/agent content as inert text unless explicitly trusted
- content security policy in web UI

### Gateway Token Leakage

Controls:

- backend-only token storage
- no localStorage token
- redact config/auth material

### Approval Endpoint CSRF Or Misuse

Controls:

- local CSRF protection where browser session exists
- idempotency key
- operator role
- audit before/after command

### Local Network Exposure

Controls:

- localhost bind by default
- explicit external bind warning
- Health page exposure check

### Evidence Bundle Exfiltration

Controls:

- redacted export by default
- export audit
- raw encrypted export opt-in only in future modes

## Security Acceptance Criteria

P0 must pass:

- symlink escape fixture
- malformed JSONL fixture
- redaction secret fixture
- redaction failure fixture
- approval idempotency fixture
- PM Agent endpoint denial fixture
- Gateway-down file-only fixture
