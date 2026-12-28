const KEY = "qb.shirtGoal.";

/** The shirt a player saves for, on this device, and the balance its bar last showed. */
export interface ShirtGoal { partId: string; seenCoins: number }

/** Where storage is blocked the goal lasts for this visit. */
const visit = new Map<string, ShirtGoal | null>();

export function readGoal(userId: string): ShirtGoal | null {
  const here = visit.get(userId);
  if (here !== undefined) return here;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY + userId) ?? "null") as Partial<ShirtGoal> | null;
    if (typeof saved?.partId !== "string") return null;
    return { partId: saved.partId, seenCoins: typeof saved.seenCoins === "number" ? saved.seenCoins : 0 };
  } catch {
    return null;
  }
}

export function writeGoal(userId: string, goal: ShirtGoal | null): void {
  try {
    if (goal) localStorage.setItem(KEY + userId, JSON.stringify(goal));
    else localStorage.removeItem(KEY + userId);
    visit.delete(userId);
  } catch {
    visit.set(userId, goal);
  }
}
