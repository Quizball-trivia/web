"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queries/queryKeys";
import { getDailyComebackState } from "@/lib/repositories/dailyChallenges.repo";
import { useAuthStore } from "@/stores/auth.store";

/**
 * The backend reports the streak as it will stand once today is played (`projectedStreakDays`). Until a daily is
 * done today, the streak the player holds right now is one day shorter.
 */
export function currentDailyStreak(projectedStreakDays: number, playedToday: boolean): number {
  return Math.max(0, playedToday ? projectedStreakDays : projectedStreakDays - 1);
}

/** The member's daily streak (days in a row with a daily done); null for guests or until it loads. */
export function useDailyStreak(playedToday: boolean | null): number | null {
  const authStatus = useAuthStore((state) => state.status);
  const { data } = useQuery({
    queryKey: queryKeys.dailyChallenges.comeback(),
    queryFn: getDailyComebackState,
    staleTime: 30_000,
    enabled: authStatus === "authenticated",
  });
  if (authStatus !== "authenticated" || !data || playedToday == null) return null;
  return currentDailyStreak(data.projectedStreakDays, playedToday);
}
