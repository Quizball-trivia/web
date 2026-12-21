"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "@/contexts/LocaleContext";
import { skyShotStreakQuery } from "@/features/play/season3/gamePage/skyShotBoardQuery";
import { rewardsQueryKey, useRewardsState } from "@/features/rewards/useRewards";
import { releaseDay } from "@/features/wordgames/daily/wordDaily.logic";
import { useAuthStore } from "@/stores/auth.store";

/**
 * The player's one streak (the Longshot streak), read the same way everywhere on Play. The rewards state carries it
 * when rewards are on; otherwise the Longshot streak endpoint does.
 */
export function usePlayerStreak(enabled = true) {
  const { locale } = useLocale();
  const client = useQueryClient();
  const id = useAuthStore((state) => state.user?.id);
  const on = enabled && !!id;
  const { data: sky } = useQuery({ ...skyShotStreakQuery(id, locale), enabled: on });
  const rewards = useRewardsState();
  const day = releaseDay();
  // Rewards are cached by account, while the daily challenge resets at midnight in Buenos Aires.
  const cached = on && rewards?.streak.rule === "sky_shot" ? rewards.streak : null;
  const staleDay = !!cached?.today && cached.today !== day;
  useEffect(() => {
    // Every reader of the streak asks; one refresh serves them all.
    if (staleDay && id) void client.invalidateQueries({ queryKey: rewardsQueryKey(id) }, { cancelRefetch: false });
  }, [client, day, id, staleDay]);
  const member = staleDay ? null : cached;
  // A finished Longshot can reach the Longshot endpoint before the rewards state catches up, so the higher count wins.
  return {
    day,
    member,
    known: on && (!!member || !!sky),
    days: on ? Math.max(member?.days ?? 0, sky?.current ?? 0) : 0,
    playedToday: !!sky?.playedToday || (member?.today === day && !!member.countedToday),
  };
}
