"use client";

import { useQuery } from "@tanstack/react-query";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import { fetchRewards, type NextGoal, type RewardsState } from "./rewards.api";

export const REWARDS_QUERY_KEY = ["rewards", "me"] as const;

/** The member's Matchday, calendar and streak (null for guests, while off, or until it loads). */
export function useRewardsState(): RewardsState | null {
  const authStatus = useAuthStore((state) => state.status);
  const { data } = useQuery({
    queryKey: REWARDS_QUERY_KEY,
    queryFn: () => fetchRewards(),
    staleTime: 30_000,
    enabled: SEASON_3_ENABLED && authStatus === "authenticated",
  });
  return SEASON_3_ENABLED && authStatus === "authenticated" ? data ?? null : null;
}

type Translate = (key: never, params?: Record<string, string | number>) => string;

/** The one next-goal line (PROGRESSION §2.3). */
export function nextGoalText(t: Translate, goal: NextGoal): string {
  const tr = t as unknown as (key: string, params?: Record<string, string | number>) => string;
  switch (goal.kind) {
    case "placement":
      return tr("rewards.goalPlacement", { count: goal.left });
    case "matchday_today":
      return tr("rewards.goalMatchdayToday", { number: goal.number, coins: goal.coins });
    case "calendar":
      return tr(goal.helplines > 0 ? "rewards.goalCalendarHelpline" : "rewards.goalCalendar", { number: goal.number, coins: goal.coins });
    case "streak":
      return tr(goal.helplines > 0 ? "rewards.goalStreakHelpline" : "rewards.goalStreak", { days: goal.days, coins: goal.coins });
  }
}
