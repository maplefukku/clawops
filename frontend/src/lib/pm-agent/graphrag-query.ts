import {
  buildGoalMemoryGraph,
  findBlockers,
  findRelatedEvidence,
  type PMMemoryGraphNode,
  type PMMemoryNodeType,
} from "@/lib/pm-memory-graph";
import type {
  PMAgentGraphRAGHit,
  PMAgentGraphRAGResult,
} from "@/lib/pm-agent/types";

function tokenize(value: string): string[] {
  return Array.from(
    new Set(
      value
        .toLowerCase()
        .replace(/[_-]+/g, " ")
        .replace(/[^a-z0-9_ -]+/g, " ")
        .split(/\s+/)
        .map((token) => token.trim())
        .filter((token) => token.length >= 2),
    ),
  );
}

function evidenceRefsForNode(node: PMMemoryGraphNode): string[] {
  const refs = node.metadata?.evidence_refs;
  const fromMetadata = Array.isArray(refs)
    ? refs.filter((ref): ref is string => typeof ref === "string")
    : [];
  if (node.type === "evidence") {
    return Array.from(new Set([node.id, ...fromMetadata]));
  }
  return Array.from(new Set(fromMetadata));
}

function nodeText(node: PMMemoryGraphNode): string {
  return [
    node.id,
    node.type,
    node.label,
    node.summary ?? "",
    node.status ?? "",
    node.priority ?? "",
    node.risk_tier ?? "",
    JSON.stringify(node.metadata ?? {}),
  ].join(" ");
}

function scoreNode(input: {
  node: PMMemoryGraphNode;
  queryTokens: string[];
  subjectId?: string;
}): PMAgentGraphRAGHit {
  const textTokens = new Set(tokenize(nodeText(input.node)));
  const matchedTokens = input.queryTokens.filter((token) => textTokens.has(token));
  const reasons: string[] = [];
  let score = matchedTokens.length;

  if (matchedTokens.length > 0) {
    reasons.push(`Matched query tokens: ${matchedTokens.join(", ")}`);
  }

  if (input.subjectId && input.node.id === input.subjectId) {
    score += 5;
    reasons.push("Exact subject match.");
  }

  if (input.node.type === "decision" || input.node.type === "evidence") {
    score += 1;
    reasons.push(`Relevant ${input.node.type} node.`);
  }

  return {
    node: input.node,
    score,
    reasons,
    evidence_refs: evidenceRefsForNode(input.node),
  };
}

function answerFromHits(goalId: string, query: string, hits: PMAgentGraphRAGHit[]) {
  const top = hits.slice(0, 3);
  if (top.length === 0) {
    return `No deterministic GraphRAG match was found for "${query}" on ${goalId}.`;
  }

  const summaries = top.map((hit) => `${hit.node.type}:${hit.node.id} (${hit.node.label})`);
  return `Deterministic GraphRAG answer for ${goalId}: ${summaries.join(
    "; ",
  )}. Use the returned hits and evidence_refs for the supporting records.`;
}

export function queryPMAgentGraphRAG(input: {
  goalId: string;
  query: string;
  subjectId?: string;
  nodeTypes?: PMMemoryNodeType[];
  limit?: number;
}): PMAgentGraphRAGResult | null {
  const graph = buildGoalMemoryGraph(input.goalId);
  if (!graph) return null;

  const nodeTypeSet = input.nodeTypes ? new Set(input.nodeTypes) : null;
  const queryTokens = tokenize(input.query);
  const limit = Math.min(Math.max(input.limit ?? 8, 1), 50);
  const hits = graph.nodes
    .filter((node) => !nodeTypeSet || nodeTypeSet.has(node.type))
    .map((node) =>
      scoreNode({
        node,
        queryTokens,
        subjectId: input.subjectId,
      }),
    )
    .filter((hit) => hit.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.node.type.localeCompare(b.node.type) ||
        a.node.id.localeCompare(b.node.id),
    )
    .slice(0, limit);

  const relatedEvidence = input.subjectId ? findRelatedEvidence(input.subjectId) : [];

  return {
    goal_id: input.goalId,
    query: input.query,
    answer: answerFromHits(input.goalId, input.query, hits),
    graph: {
      metadata: graph.metadata,
      node_count: graph.nodes.length,
      edge_count: graph.edges.length,
    },
    hits,
    blockers: findBlockers(input.goalId),
    related_evidence: relatedEvidence,
  };
}
