export const AGENT_LABEL: Record<string, string> = {
  "clawops-writer": "ライター",
  "clawops-dev": "開発",
  "clawops-qa": "QA",
  "clawops-research": "リサーチ",
  "clawops-ops": "運用",
};

export function agentDisplayName(id: string): string {
  return AGENT_LABEL[id] ?? id.replace(/^clawops-/, "");
}

export function formatAgentList(ids: string[], separator = " / "): string {
  return ids.map(agentDisplayName).join(separator);
}

export function pickAgentBlocks(blocks: string[]): string[] {
  return blocks.filter((b) => b.startsWith("clawops-")).map(agentDisplayName);
}
