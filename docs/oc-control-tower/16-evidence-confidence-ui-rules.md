# 16 Evidence Confidence UI Rules

## Purpose

This document defines how source confidence and correlation confidence appear in the UI.

## Confidence Levels

```text
exact     explicit ID or direct source event
derived   deterministic join by path/time/id
inferred  heuristic join
conflict  sources disagree
unknown   insufficient evidence
```

## Display Rules

| Confidence | UI Treatment | Approval Impact |
| --- | --- | --- |
| exact | normal display | allowed if policy permits |
| derived | dotted underline + tooltip | allowed for low/medium risk |
| inferred | warning icon + "inferred relation" | cannot approve red action |
| conflict | red conflict badge + source comparison | cannot approve privileged action |
| unknown | gray unknown badge | cannot approve privileged action |

## Relationship-Level Confidence

Confidence must be shown per relationship.

Example:

```text
event -> session: exact
event -> run: inferred
run -> task: derived
approval -> event: exact
```

Do not summarize these into one object-level confidence without detail.

## Claim UI

Every claim must show:

```text
claim text
confidence
confidence reason
evidence count
conflicting evidence count
derived by
redaction status
```

Example:

```text
Claim: Research Agent used web_search.
Confidence: exact
Reason: session.tool event from Gateway subscription
Evidence: src_gateway_event_123
```

## Run Inspector Rules

The Run Inspector must organize data as:

```text
What happened?
Why did it happen?
What did it touch?
What governed it?
What is uncertain?
Raw evidence
```

Uncertainty section must list:

- inferred correlations
- conflicts
- missing source records
- stale source state
- redaction blocks

## Approval UI Rules

Approval cards must include:

```text
before / after
allowed / requested
configured capability / effective capability / observed capability
draft / final action
expected side effect / actual side effect
confidence of critical relationships
```

Approval cannot proceed when:

- policy is unknown for red/black action
- critical correlation is conflict/unknown
- red action relies on inferred relationship
- redaction failed for required evidence
- evidence refs are missing

## Global Header Rules

Every page header shows:

```text
Gateway status
OpenClaw version
Current mode
last sync time
unresolved conflicts count
pending approvals count
high-risk events count
redaction mode
data freshness
```

Data freshness display:

```text
Live state: 10s ago
File evidence: 8m ago
OTel: unavailable
Correlation: partial
```
