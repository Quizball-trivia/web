"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchUserStandings, standingsBySlug } from "@/features/online-kit/useGameStandings";
import { SEASON_3_ENABLED } from "@/lib/config";
import { useRankedProfile } from "@/lib/queries/ranked.queries";
import { useAuthStore } from "@/stores/auth.store";
import { OWN_BEST_RANK_KEY } from "./ownBestRankKey";
import { profileRanks, type ProfileGameRanks, type ProfileRanks } from "./rankRows";

/** The signed-in player's best rank in any game, for previews of their own card (one read however many show it). */
export function useOwnBestRank(): ProfileRanks["best"] {
  return useOwnBestRankState().best;
}

/** The signed-in player's own Season 3 standing in every open ranked game, by slug; undefined until it is read. */
export function useOwnStandings(): ProfileGameRanks | undefined {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  return useQuery({
    queryKey: [...OWN_BEST_RANK_KEY, userId ?? "none"],
    enabled: SEASON_3_ENABLED && !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const read = await fetchUserStandings(userId!);
      // (Not an empty answer: it would show a ranked player as unranked until the next read.)
      if (read?.viewerId !== userId) throw new Error("standings not read");
      return standingsBySlug(read!.games);
    },
  }).data;
}

/** The same best rank, and whether it is known yet: a failed or unfinished read is not "unranked". */
export function useOwnBestRankState(): { best: ProfileRanks["best"]; known: boolean } {
  const userId = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const { data: ranked } = useRankedProfile({ enabled: !!userId });
  const data = useOwnStandings();
  if (!userId) return { best: null, known: true };
  if (SEASON_3_ENABLED && !data) return { best: null, known: false };
  // (Last season's points are no Elo: Season 3 shows only its own ranks.)
  return { best: profileRanks(SEASON_3_ENABLED ? null : ranked ?? null, null, null, data ?? {}).best, known: true };
}
