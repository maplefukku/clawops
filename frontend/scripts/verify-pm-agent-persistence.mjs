#!/usr/bin/env node

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const defaultManifestPath = join(
  projectRoot,
  ".clawops",
  "pm-agent-persistence-manifest.json",
);

const requiredLinkGroups = [
  { label: "mission", key: "mission_ids" },
  { label: "task", key: "task_contract_ids" },
  { label: "assignment", key: "assignment_ids" },
  { label: "decision", key: "decision_ids" },
  { label: "evidence", key: "evidence_refs" },
];

function parseArgs(argv) {
  const flags = new Map();
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i];
    if (!item.startsWith("--")) continue;
    const [rawKey, inlineValue] = item.slice(2).split("=", 2);
    const key = rawKey.trim();
    if (!key) continue;
    if (inlineValue !== undefined) {
      flags.set(key, inlineValue);
    } else if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
      flags.set(key, argv[i + 1]);
      i += 1;
    } else {
      flags.set(key, "true");
    }
  }
  return flags;
}

function boolFlag(flags, key, envKey = null) {
  const value = flags.get(key) ?? (envKey ? process.env[envKey] : undefined);
  return value === "true" || value === "1" || value === "";
}

function stringFlag(flags, key, fallback, envKey = null) {
  return flags.get(key) ?? (envKey ? process.env[envKey] : undefined) ?? fallback;
}

function normalizeBaseUrl(value) {
  return value.replace(/\/+$/, "");
}

function endpoint(baseUrl, path, params = {}) {
  const url = new URL(path, `${baseUrl}/`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

function stableJson(value) {
  if (Array.isArray(value)) return value.map(stableJson);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, stableJson(value[key])]),
  );
}

function uniqueSorted(values) {
  return Array.from(
    new Set(
      (values ?? [])
        .filter((value) => typeof value === "string")
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  ).sort();
}

function linkGroupValues(linkedRecords, key) {
  if (!linkedRecords || typeof linkedRecords !== "object") return [];
  return uniqueSorted(linkedRecords[key]);
}

function extractGoalLinkedRecords(goalData) {
  const deliverableEvidence = (goalData?.deliverables ?? []).flatMap((deliverable) => [
    deliverable?.deliverable_id,
    ...(deliverable?.evidence_refs ?? []),
  ]);
  const requirementEvidence = (goalData?.requirements ?? []).flatMap(
    (requirement) => requirement?.evidence_refs ?? [],
  );
  const decisionEvidence = (goalData?.pending_decisions ?? []).flatMap(
    (decision) => decision?.evidence_refs ?? [],
  );

  return {
    goal_id: goalData?.goal?.goal_id,
    mission_ids: uniqueSorted(
      (goalData?.missions ?? []).map((mission) => mission?.mission_id),
    ),
    task_contract_ids: uniqueSorted(
      (goalData?.task_contracts ?? []).map((task) => task?.task_contract_id),
    ),
    assignment_ids: uniqueSorted(
      (goalData?.assignments ?? []).map((assignment) => assignment?.assignment_id),
    ),
    decision_ids: uniqueSorted(
      (goalData?.pending_decisions ?? []).map((decision) => decision?.inbox_item_id),
    ),
    evidence_refs: uniqueSorted([
      ...deliverableEvidence,
      ...requirementEvidence,
      ...decisionEvidence,
    ]),
  };
}

function firstMissingExpected(actual, expected) {
  const actualSet = new Set(actual);
  return expected.filter((item) => !actualSet.has(item));
}

function addLinkedRecordFailures(failures, label, linkedRecords, expectedLinks = null) {
  if (!linkedRecords || typeof linkedRecords !== "object") {
    failures.push(`${label}: linked_records missing`);
    return;
  }

  const expectedGoalId = expectedLinks?.goal_id;
  if (expectedGoalId && linkedRecords.goal_id !== expectedGoalId) {
    failures.push(`${label}: missing goal link ${expectedGoalId}`);
  } else if (!expectedGoalId && !linkedRecords.goal_id) {
    failures.push(`${label}: missing goal links`);
  }

  for (const group of requiredLinkGroups) {
    const actual = linkGroupValues(linkedRecords, group.key);
    if (actual.length === 0) {
      failures.push(`${label}: missing ${group.label} links`);
      continue;
    }

    const expected = expectedLinks ? linkGroupValues(expectedLinks, group.key) : [];
    const missing = firstMissingExpected(actual, expected);
    for (const id of missing) {
      failures.push(`${label}: missing ${group.label} link ${id}`);
    }
  }
}

function findStepOutputLinkedRecords(trace) {
  const buildContext = (trace?.steps ?? []).find((step) => step?.step === "build_context");
  return buildContext?.output?.linked_records ?? null;
}

function approvalLinkedRecords(approval) {
  const linkedRecordIds = uniqueSorted(approval?.linked_record_ids);
  return {
    goal_id: approval?.linked_goal_id ?? approval?.goal_id ?? null,
    mission_ids:
      uniqueSorted(approval?.linked_mission_ids).length > 0
        ? uniqueSorted(approval?.linked_mission_ids)
        : linkedRecordIds.filter((id) => id.startsWith("mission-")),
    task_contract_ids:
      uniqueSorted(approval?.linked_task_contract_ids).length > 0
        ? uniqueSorted(approval?.linked_task_contract_ids)
        : linkedRecordIds.filter((id) => id.startsWith("task-")),
    assignment_ids:
      uniqueSorted(approval?.linked_assignment_ids).length > 0
        ? uniqueSorted(approval?.linked_assignment_ids)
        : linkedRecordIds.filter((id) => id.startsWith("assignment-")),
    decision_ids:
      uniqueSorted(approval?.linked_decision_ids).length > 0
        ? uniqueSorted(approval?.linked_decision_ids)
        : linkedRecordIds.filter((id) => id.startsWith("inbox-")),
    evidence_refs: uniqueSorted(approval?.evidence_refs),
  };
}

function extractApprovalId(runData) {
  const draft =
    runData?.planned_action?.approval_draft ??
    runData?.approval_draft ??
    runData?.approval ??
    null;
  const boundaryStep = (runData?.steps ?? []).find(
    (step) => step?.step === "human_review_required",
  );

  return (
    runData?.approval_id ??
    runData?.approval_ids?.[0] ??
    runData?.planned_action?.approval_id ??
    draft?.approval_id ??
    draft?.draft_id ??
    boundaryStep?.output?.approval_id ??
    boundaryStep?.output?.approval_draft_id ??
    null
  );
}

function extractRunArtifacts(runData) {
  return {
    run_id: runData?.run_id ?? null,
    goal_id: runData?.goal_id ?? null,
    trace_id: runData?.trace_id ?? null,
    snapshot_id: runData?.snapshot_id ?? null,
    memory_id: runData?.memory_id ?? runData?.memory_record_ids?.[0] ?? null,
    approval_id: extractApprovalId(runData),
    action_type: runData?.action_type ?? null,
    status: runData?.status ?? null,
    expected_links: runData?.context?.linked_records ?? null,
  };
}

async function requestJson(url, options = {}) {
  const timeoutMs = Number(process.env.PM_AGENT_VERIFY_REQUEST_TIMEOUT_MS ?? 20_000);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        accept: "application/json",
        ...(options.body ? { "content-type": "application/json" } : {}),
        ...(options.headers ?? {}),
      },
      signal: controller.signal,
    });
    const text = await response.text();
    let body = null;
    if (text.trim()) {
      try {
        body = JSON.parse(text);
      } catch {
        throw new Error(`${url} returned non-JSON response (${response.status})`);
      }
    }
    if (!response.ok) {
      const code = body?.error?.code ? ` ${body.error.code}` : "";
      const message = body?.error?.message ? `: ${body.error.message}` : "";
      throw new Error(`${url} failed with HTTP ${response.status}${code}${message}`);
    }
    return body;
  } finally {
    clearTimeout(timeout);
  }
}

async function waitForServer(baseUrl) {
  const timeoutMs = Number(process.env.PM_AGENT_VERIFY_SERVER_TIMEOUT_MS ?? 30_000);
  const deadline = Date.now() + timeoutMs;
  let lastError = null;

  while (Date.now() < deadline) {
    try {
      await requestJson(endpoint(baseUrl, "/api/health"));
      return;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  throw new Error(
    `local dev server is not reachable at ${baseUrl}. Start it with pnpm dev:local. Last error: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`,
  );
}

async function postPMAgentRun(baseUrl, input) {
  const response = await requestJson(endpoint(baseUrl, "/api/pm-agent/run"), {
    method: "POST",
    body: JSON.stringify(input),
  });
  return response?.data;
}

async function readTrace(baseUrl, artifacts) {
  const response = await requestJson(
    endpoint(baseUrl, "/api/pm-agent/traces", {
      run_id: artifacts.run_id,
      goal_id: artifacts.goal_id,
      limit: 50,
    }),
  );
  return (response?.data ?? []).find((trace) => trace?.trace_id === artifacts.trace_id) ?? null;
}

async function readSnapshot(baseUrl, artifacts) {
  const response = await requestJson(
    endpoint(baseUrl, "/api/pm-agent/snapshots", {
      run_id: artifacts.run_id,
      goal_id: artifacts.goal_id,
      limit: 50,
    }),
  );
  return (
    (response?.data ?? []).find(
      (snapshot) => snapshot?.snapshot_id === artifacts.snapshot_id,
    ) ?? null
  );
}

async function readMemory(baseUrl, artifacts) {
  const response = await requestJson(endpoint(baseUrl, "/api/pm-agent/vector-memory/search"), {
    method: "POST",
    body: JSON.stringify({
      goal_id: artifacts.goal_id,
      query: `${artifacts.goal_id} ${artifacts.action_type ?? "production_deploy"} ${
        artifacts.status ?? "human_review_required"
      }`,
      limit: 50,
    }),
  });
  return (response?.data ?? []).find((memory) => memory?.memory_id === artifacts.memory_id) ?? null;
}

async function readApproval(baseUrl, artifacts) {
  try {
    const response = await requestJson(
      endpoint(baseUrl, `/api/approvals/${encodeURIComponent(artifacts.approval_id)}`),
    );
    return response?.data ?? null;
  } catch (error) {
    const response = await requestJson(endpoint(baseUrl, "/api/approvals"));
    const approval =
      (response?.data ?? []).find(
        (item) =>
          item?.approval_id === artifacts.approval_id ||
          item?.draft_id === artifacts.approval_id,
      ) ?? null;
    if (approval) return approval;
    throw error;
  }
}

async function readGoal(baseUrl, artifacts) {
  const response = await requestJson(
    endpoint(baseUrl, `/api/goals/${encodeURIComponent(artifacts.goal_id)}`),
  );
  return response?.data ?? null;
}

function validateArtifactIds(failures, artifacts) {
  for (const key of ["run_id", "goal_id", "trace_id", "snapshot_id", "memory_id", "approval_id"]) {
    if (!artifacts[key]) failures.push(`run: missing ${key}`);
  }
}

async function runReadbackChecks(baseUrl, artifacts) {
  const failures = [];
  validateArtifactIds(failures, artifacts);
  if (failures.length > 0) {
    return { failures, readbacks: {} };
  }

  const [traceResult, snapshotResult, memoryResult, approvalResult, goalResult] =
    await Promise.allSettled([
      readTrace(baseUrl, artifacts),
      readSnapshot(baseUrl, artifacts),
      readMemory(baseUrl, artifacts),
      readApproval(baseUrl, artifacts),
      readGoal(baseUrl, artifacts),
    ]);

  const readbacks = {
    trace: traceResult.status === "fulfilled" ? traceResult.value : null,
    snapshot: snapshotResult.status === "fulfilled" ? snapshotResult.value : null,
    memory: memoryResult.status === "fulfilled" ? memoryResult.value : null,
    approval: approvalResult.status === "fulfilled" ? approvalResult.value : null,
    goal: goalResult.status === "fulfilled" ? goalResult.value : null,
  };

  if (traceResult.status === "rejected") {
    failures.push(`trace_readback: ${traceResult.reason.message}`);
  } else if (!readbacks.trace) {
    failures.push(`trace_readback: missing trace ${artifacts.trace_id}`);
  }

  if (snapshotResult.status === "rejected") {
    failures.push(`snapshot_readback: ${snapshotResult.reason.message}`);
  } else if (!readbacks.snapshot) {
    failures.push(`snapshot_readback: missing snapshot ${artifacts.snapshot_id}`);
  }

  if (memoryResult.status === "rejected") {
    failures.push(`memory_readback: ${memoryResult.reason.message}`);
  } else if (!readbacks.memory) {
    failures.push(`memory_readback: missing memory ${artifacts.memory_id}`);
  }

  if (approvalResult.status === "rejected") {
    failures.push(`approval_readback: ${approvalResult.reason.message}`);
  } else if (!readbacks.approval) {
    failures.push(`approval_readback: missing approval ${artifacts.approval_id}`);
  }

  if (goalResult.status === "rejected") {
    failures.push(`goal_readback: ${goalResult.reason.message}`);
  } else if (!readbacks.goal) {
    failures.push(`goal_readback: missing goal ${artifacts.goal_id}`);
  }

  const expectedLinks = artifacts.expected_links;
  addLinkedRecordFailures(failures, "expected_links", expectedLinks);
  addLinkedRecordFailures(
    failures,
    "trace.build_context",
    findStepOutputLinkedRecords(readbacks.trace),
    expectedLinks,
  );
  addLinkedRecordFailures(
    failures,
    "snapshot.linked_records",
    readbacks.snapshot?.linked_records,
    expectedLinks,
  );
  addLinkedRecordFailures(
    failures,
    "memory.metadata.linked_records",
    readbacks.memory?.metadata?.linked_records,
    expectedLinks,
  );
  addLinkedRecordFailures(
    failures,
    "approval.links",
    approvalLinkedRecords(readbacks.approval),
    expectedLinks,
  );
  addLinkedRecordFailures(
    failures,
    "goal.records",
    extractGoalLinkedRecords(readbacks.goal),
    expectedLinks,
  );

  return { failures, readbacks };
}

async function writeManifest(manifestPath, manifest) {
  await mkdir(dirname(manifestPath), { recursive: true });
  await writeFile(
    manifestPath,
    `${JSON.stringify(stableJson(manifest), null, 2)}\n`,
    "utf8",
  );
}

async function readManifest(manifestPath) {
  const raw = await readFile(manifestPath, "utf8");
  return JSON.parse(raw);
}

function printResult(result) {
  console.log("PM Agent persistence verification");
  console.log(`mode: ${result.mode}`);
  console.log(`base_url: ${result.base_url}`);
  console.log(`goal_id: ${result.artifacts.goal_id ?? "missing"}`);
  console.log(`run_id: ${result.artifacts.run_id ?? "missing"}`);
  console.log(`trace_id: ${result.artifacts.trace_id ?? "missing"}`);
  console.log(`snapshot_id: ${result.artifacts.snapshot_id ?? "missing"}`);
  console.log(`memory_id: ${result.artifacts.memory_id ?? "missing"}`);
  console.log(`approval_id: ${result.artifacts.approval_id ?? "missing"}`);

  if (result.manifest_path) console.log(`manifest: ${result.manifest_path}`);

  if (result.failures.length === 0) {
    console.log("status: ok");
    console.log("checks:");
    for (const check of [
      "trace_readback",
      "snapshot_readback",
      "memory_readback",
      "approval_readback",
      "goal_linked_records",
    ]) {
      console.log(`  ok ${check}`);
    }
    if (result.mode === "first-pass") {
      console.log("restart_check: rerun with --second-pass after restarting the dev server");
    }
    return;
  }

  console.log("status: failed");
  console.log("missing:");
  for (const failure of result.failures.sort()) {
    console.log(`  - ${failure}`);
  }
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  const baseUrl = normalizeBaseUrl(
    stringFlag(flags, "base-url", "http://127.0.0.1:3000", "PM_AGENT_VERIFY_BASE_URL"),
  );
  const manifestPath = stringFlag(
    flags,
    "manifest",
    defaultManifestPath,
    "PM_AGENT_VERIFY_MANIFEST",
  );
  const secondPass = boolFlag(flags, "second-pass", "PM_AGENT_VERIFY_SECOND_PASS");
  const goalId = stringFlag(
    flags,
    "goal-id",
    "goal-paid-beta-launch",
    "PM_AGENT_VERIFY_GOAL_ID",
  );
  const actionType = stringFlag(
    flags,
    "action-type",
    "production_deploy",
    "PM_AGENT_VERIFY_ACTION_TYPE",
  );
  const intent = stringFlag(
    flags,
    "intent",
    "verify pm agent artifact persistence for restart",
    "PM_AGENT_VERIFY_INTENT",
  );

  await waitForServer(baseUrl);

  let artifacts;
  if (secondPass) {
    const manifest = await readManifest(manifestPath);
    artifacts = {
      ...manifest.artifacts,
      run_id: flags.get("run-id") ?? manifest.artifacts?.run_id ?? null,
      goal_id: flags.get("goal-id") ?? manifest.artifacts?.goal_id ?? null,
      trace_id: flags.get("trace-id") ?? manifest.artifacts?.trace_id ?? null,
      snapshot_id: flags.get("snapshot-id") ?? manifest.artifacts?.snapshot_id ?? null,
      memory_id: flags.get("memory-id") ?? manifest.artifacts?.memory_id ?? null,
      approval_id: flags.get("approval-id") ?? manifest.artifacts?.approval_id ?? null,
    };
  } else {
    const runData = await postPMAgentRun(baseUrl, {
      goal_id: goalId,
      intent,
      action_type: actionType,
    });
    artifacts = extractRunArtifacts(runData);
  }

  const { failures } = await runReadbackChecks(baseUrl, artifacts);
  const result = {
    mode: secondPass ? "second-pass" : "first-pass",
    base_url: baseUrl,
    manifest_path: manifestPath,
    artifacts,
    failures,
  };

  if (!secondPass && failures.length === 0) {
    await writeManifest(manifestPath, {
      artifacts,
      base_url: baseUrl,
      verification: "pm-agent-persistence",
    });
  }

  printResult(result);
  process.exitCode = failures.length === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error("PM Agent persistence verification");
  console.error("status: failed");
  console.error(`error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
