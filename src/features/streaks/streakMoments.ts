import { isStreakState, type RewardsState, type StreakState } from "@/features/rewards/rewards.api";
import type { StreakMomentData } from "./StreakMoment";

/** The moment a finish earns: the daily Sky Shot completion (a milestone when it reached one). Null otherwise. */
export function momentForFinish(state: RewardsState): StreakMomentData | null {
  const streak = state.finish?.streak;
  if (!streak?.extended || !isStreakState(state.streak)) return null;
  const receipts = state.finish?.receipts ?? [];
  const paid = receipts.filter((r) => r.kind === "streak" || r.kind === "streak_30");
  // The day's own coins (a backend from before the streak paid by the day sends neither).
  const dayCoins = streak.coins ?? receipts.filter((r) => r.kind === "streak" && r.detail.daily).reduce((n, r) => n + r.coins, 0);
  const pay = state.streak.pay && dayCoins > 0 ? { ...state.streak.pay, coins: dayCoins } : null;
  return {
    kind: streak.milestone ? "milestone" : "extended",
    days: streak.days,
    rule: state.streak.rule,
    week: state.streak.week,
    revealDay: streak.day,
    freezes: state.streak.freezes,
    freezesMax: state.streak.freezesMax,
    reward: streak.milestone
      ? { coins: paid.reduce((n, r) => n + r.coins, 0), freeze: streak.freezeEarned }
      : null,
    pay,
  };
}

/** A Play-page notice to show once: a freeze just saved the streak, or the streak was lost. */
export function noticeFor(streak: StreakState): { key: string; data: StreakMomentData } | null {
  if (streak.lost && streak.days === 0) {
    return {
      key: `lost:${streak.lost.lostDay}`,
      data: {
        kind: "lost", days: streak.lost.days, rule: streak.rule, week: streak.week, freezes: streak.freezes, freezesMax: streak.freezesMax,
        until: streak.lost.repairUntil, lost: { canRepair: streak.lost.canRepair, pending: streak.lost.pending, repairCoins: streak.lost.repairCoins },
      },
    };
  }
  if (streak.saved && streak.days > 0) {
    return {
      key: `saved:${streak.saved.days.join(",")}`,
      data: {
        kind: "saved", days: streak.days, rule: streak.rule, week: streak.week, freezes: streak.freezes, freezesMax: streak.freezesMax, freezeCoins: streak.freezeCoins,
        revealDay: streak.saved.days[streak.saved.days.length - 1], savedCount: streak.saved.days.length,
      },
    };
  }
  return null;
}

const SEEN_KEY = "quizball:streak:seen";

export function seen(key: string): boolean {
  try {
    return (JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]") as string[]).includes(key);
  } catch {
    return false;
  }
}

export function markSeen(key: string): void {
  try {
    const list = (JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]") as string[]).filter((k) => k !== key);
    localStorage.setItem(SEEN_KEY, JSON.stringify([...list, key].slice(-40)));
  } catch { /* storage blocked: the notice may show again */ }
}

export function newRequestId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16));
}
