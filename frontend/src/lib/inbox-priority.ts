import type { FounderInboxItem } from "./mock-pm-state";

const RISK_WEIGHT = { high: 3, medium: 2, low: 1 } as const;
const TYPE_WEIGHT: Record<FounderInboxItem["type"], number> = {
  escalation: 70,
  blocked: 65,
  approval: 60,
  decision: 55,
  review: 40,
  human_task: 25,
  fyi: 0,
};

function dueWeight(item: FounderInboxItem): number {
  if (!item.due_at) return 0;
  const hours = (new Date(item.due_at).getTime() - Date.now()) / 3_600_000;
  if (hours <= 0) return 60;
  if (hours <= 4) return 50;
  if (hours <= 24) return 35;
  if (hours <= 48) return 15;
  return 0;
}

export function inboxPriorityScore(item: FounderInboxItem): number {
  const statusWeight =
    item.status === "open" ? 100 : item.status === "waiting_on_pm" ? 40 : -100;
  return (
    statusWeight +
    TYPE_WEIGHT[item.type] +
    RISK_WEIGHT[item.risk] * 20 +
    dueWeight(item) +
    Math.min(item.blocks.length, 5) * 8
  );
}

export function sortInboxItemsByPriority(
  items: FounderInboxItem[],
): FounderInboxItem[] {
  return [...items].sort((a, b) => {
    const score = inboxPriorityScore(b) - inboxPriorityScore(a);
    if (score !== 0) return score;
    const ad = a.due_at ? new Date(a.due_at).getTime() : Infinity;
    const bd = b.due_at ? new Date(b.due_at).getTime() : Infinity;
    if (ad !== bd) return ad - bd;
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });
}

export function pickTopDecision(
  items: FounderInboxItem[],
): FounderInboxItem | null {
  const candidates = items.filter((i) => i.type !== "fyi" && i.status === "open");
  if (candidates.length === 0) return null;
  return sortInboxItemsByPriority(candidates)[0]!;
}

export function pickInitialInboxItem(
  items: FounderInboxItem[],
): FounderInboxItem | null {
  const top = pickTopDecision(items);
  if (top) return top;
  return sortInboxItemsByPriority(items)[0] ?? null;
}
