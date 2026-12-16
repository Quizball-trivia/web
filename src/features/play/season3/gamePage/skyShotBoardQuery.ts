import { loadSkyShotStreak, skyShotApi } from "@/features/sky-shot/skyShot.game";
import { releaseDay } from "@/features/wordgames/daily/wordDaily.logic";

export function skyShotBoardQuery(userId: string | undefined, locale: string) {
  return {
    queryKey: ["sky-shot", "daily-board", userId ?? "guest", locale],
    // The API default can point to an earlier puzzle. Recompute today on each refresh.
    queryFn: () => skyShotApi.leaderboard(releaseDay(), locale),
    staleTime: 15_000,
    retry: 1,
  };
}

export function skyShotStreakQuery(userId: string | undefined, locale: string) {
  return {
    queryKey: ["sky-shot", "streak", userId, locale, releaseDay()],
    queryFn: () => loadSkyShotStreak(locale),
    enabled: !!userId,
    staleTime: 30_000,
  };
}
