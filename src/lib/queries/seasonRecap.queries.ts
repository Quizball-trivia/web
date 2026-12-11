import { useCallback, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { create } from "zustand";

import * as repo from "@/lib/repositories/seasonRecap.repo";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useAuthStore } from "@/stores/auth.store";

const useViewerId = () => useAuthStore((state) => (state.status === "authenticated" ? state.user?.id ?? null : null));

const DISMISSED_KEY = "quizball:season-recap-dismissed";
const readDismissed = (): Record<string, true> => {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.sessionStorage.getItem(DISMISSED_KEY) ?? "{}") as Record<string, true>;
  } catch {
    return {};
  }
};

/**
 * The recap's local state, per account and season (`<viewer>:<season>`): dismissed (ended or skipped here, even if
 * the acknowledgement has not reached the server yet — kept for the browser session) and a replay asked for from the
 * profile. A switch to another account never inherits either.
 */
export const useRecapState = create<{
  dismissed: Record<string, true>;
  replay: string | null;
  dismiss: (key: string) => void;
  play: (key: string) => void;
  stop: () => void;
}>((set) => ({
  dismissed: readDismissed(),
  replay: null,
  dismiss: (key) => set((s) => {
    const dismissed = { ...s.dismissed, [key]: true as const };
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(dismissed));
    } catch {
      // Private mode: kept in memory only.
    }
    return { dismissed, replay: s.replay === key ? null : s.replay };
  }),
  play: (key) => set({ replay: key }),
  stop: () => set({ replay: null }),
}));
export const recapKey = (viewer: string, season: number) => `${viewer}:${season}`;

/** The signed-in member's latest season recap, read for that account only (keyed by it). */
export function useMySeasonRecap() {
  const viewerId = useViewerId();
  return useQuery({
    queryKey: [...queryKeys.seasonRecap.mine(), viewerId],
    queryFn: () => repo.getMySeasonRecap(viewerId!),
    enabled: viewerId !== null,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

/** Acknowledges a recap for the account it was shown to; retried, so a lost request does not replay it. */
export function useAckSeasonRecap() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ season, owner }: { season: number; owner: string }) => repo.ackSeasonRecap(season, owner),
    retry: 3,
    retryDelay: (n) => 1000 * 2 ** n,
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

/**
 * True while this account's recap is loading, waiting to be played (not dismissed here) or being replayed: the other
 * login ceremonies (event awards, Weekend League rewards) wait for it.
 */
export function useRecapPending(): boolean {
  const viewerId = useViewerId();
  const { data, isLoading } = useMySeasonRecap();
  const dismissed = useRecapState((s) => s.dismissed);
  const replay = useRecapState((s) => s.replay);
  if (!viewerId) return false;
  if (isLoading) return true;
  const recap = data?.recap;
  if (!recap) return false;
  const key = recapKey(viewerId, recap.season);
  return (recap.shouldShow && !dismissed[key]) || replay === key;
}

/**
 * The clock in steps of `everyMs` (deadlines such as the recap window end by themselves). 0 on the server. The
 * snapshot is rounded to the step, so it stays the same between ticks.
 */
export function useNow(everyMs = 60_000): number {
  const subscribe = useCallback((tick: () => void) => {
    const id = window.setInterval(tick, everyMs);
    return () => window.clearInterval(id);
  }, [everyMs]);
  return useSyncExternalStore(subscribe, () => Math.floor(Date.now() / everyMs) * everyMs, () => 0);
}
