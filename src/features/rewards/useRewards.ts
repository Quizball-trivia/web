"use client";

import { useQuery } from "@tanstack/react-query";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import { ACCOUNT_MISMATCH, fetchRewards, type NextGoal, type RewardsState } from "./rewards.api";

/** Another account signed the request: nothing is cached for the viewer, and asking again cannot help. */
class RewardsAccountMismatch extends Error {}

/** Prefix of every account's rewards state: invalidate with it; read and write with `rewardsQueryKey(viewer)`. */
export const REWARDS_QUERY_KEY = ["rewards", "me"] as const;
export const rewardsQueryKey = (viewerId: string) => [...REWARDS_QUERY_KEY, viewerId] as const;

/** The signed-in account whose rewards state is shown (undefined for guests and while signing in). */
export function useRewardsViewer(): string | undefined {
  return useAuthStore((state) => (state.status === "authenticated" ? state.user?.id : undefined));
}

/** The member's Matchday, calendar and streak (null for guests, while off, or until it loads). Cached per account. */
export function useRewardsState(): RewardsState | null {
  const viewer = useRewardsViewer();
  const { data } = useQuery({
    queryKey: rewardsQueryKey(viewer ?? ""),
    queryFn: async () => {
      const state = await fetchRewards(undefined, viewer ?? "");
      if (state === ACCOUNT_MISMATCH) throw new RewardsAccountMismatch();
      return state;
    },
    retry: (failures, error) => !(error instanceof RewardsAccountMismatch) && failures < 1,
    staleTime: 30_000,
    enabled: SEASON_3_ENABLED && viewer !== undefined,
  });
  return SEASON_3_ENABLED && viewer !== undefined ? data ?? null : null;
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
