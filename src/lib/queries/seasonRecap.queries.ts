import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import * as repo from "@/lib/repositories/seasonRecap.repo";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useAuthStore } from "@/stores/auth.store";

const useViewerId = () => useAuthStore((state) => (state.status === "authenticated" ? state.user?.id ?? null : null));

/** The signed-in member's latest season recap (keyed by account: an account switch never shows another's recap). */
export function useMySeasonRecap() {
  const viewerId = useViewerId();
  return useQuery({
    queryKey: [...queryKeys.seasonRecap.mine(), viewerId],
    queryFn: repo.getMySeasonRecap,
    enabled: viewerId !== null,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useAckSeasonRecap() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (season: number) => repo.ackSeasonRecap(season),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.seasonRecap.mine() });
      queryClient.invalidateQueries({ queryKey: queryKeys.eventAwards.mine() });
    },
  });
}

/** A member's season honours as this viewer may see them (keyed by viewer + member). */
export function useSeasonHonours(userId: string | undefined) {
  const viewerId = useViewerId();
  return useQuery({
    queryKey: [...queryKeys.seasonRecap.honours(userId ?? ""), viewerId],
    queryFn: () => repo.getSeasonHonours(userId!),
    enabled: viewerId !== null && !!userId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useSeasonTeam(season: number) {
  const viewerId = useViewerId();
  return useQuery({
    queryKey: [...queryKeys.seasonRecap.team(season), viewerId],
    queryFn: () => repo.getSeasonTeam(season),
    enabled: viewerId !== null,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}

/** True while a season recap is loading or waiting to be played: other login ceremonies wait for it. */
export function useRecapPending(): boolean {
  const { data, isLoading } = useMySeasonRecap();
  return isLoading || data?.recap?.shouldShow === true;
}
