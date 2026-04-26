import type { FounderInboxItem } from "./mock-pm-state";

const RISK_WEIGHT = { high: 3, medium: 2, low: 1 } as const;

export function pickTopDecision(
  items: FounderInboxItem[],
): FounderInboxItem | null {
  const candidates = items.filter(
    (i) => i.type === "decision" && i.status === "open",
  );
  if (candidates.length === 0) return null;
  return [...candidates].sort((a, b) => {
    const dr = RISK_WEIGHT[b.risk] - RISK_WEIGHT[a.risk];
    if (dr !== 0) return dr;
    const ad = a.due_at ? new Date(a.due_at).getTime() : Infinity;
    const bd = b.due_at ? new Date(b.due_at).getTime() : Infinity;
    return ad - bd;
  })[0]!;
}

export function pickInitialInboxItem(
  items: FounderInboxItem[],
): FounderInboxItem | null {
  const top = pickTopDecision(items);
  if (top) return top;
  return items.find((i) => i.status === "open") ?? items[0] ?? null;
}
