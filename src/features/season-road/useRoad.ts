"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/api";
import { expectedUserHeaders, isAccountMismatch } from "@/lib/auth/expectedUser";
import { SEASON_ROAD_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import { roadProgress, toRoadModel, type RoadModel, type RoadView } from "./model";
import { TYPICAL_XP_PER_GAME, type RoadProgress } from "./road";

/** Prefix of every account's Road: invalidate with it; read with `roadQueryKey(viewer)`. */
export const ROAD_QUERY_KEY = ["season-road", "me"] as const;
export const roadQueryKey = (viewer: string) => [...ROAD_QUERY_KEY, viewer] as const;

/** `owner`: the account the read is for; the server refuses it (409 account_mismatch) if another one signs it. */
export const fetchRoad = (owner: string) => apiFetch("get", "/api/v1/season-road/me", { headers: expectedUserHeaders(owner) });

const codeOf = (error: ApiError) => {
  const data = error.data as { code?: string; error?: { code?: string } } | null;
  return data?.code ?? data?.error?.code ?? null;
};
/** The request was signed for another account than the one it was started for. */
export const accountChanged = (error: unknown) => error instanceof ApiError && isAccountMismatch(error.status, codeOf(error));

/** DEV ONLY (/dev pages): a server-shaped Road drawn instead of the server's (devRoad.ts). */
export const RoadFixtureContext = createContext<RoadView | null>(null);
export const useRoadFixture = () => useContext(RoadFixtureContext) !== null;

export interface RoadState {
  /** The member's Road (null: a guest, still loading, switched off, or this season has none). */
  road: RoadModel | null;
  progress: RoadProgress | null;
  /** Signed in: guests get the sign-up pitch, never a Road. */
  member: boolean;
  /** The account whose Road this is. */
  viewer: string | undefined;
  /** The session or the Road is still being read: draw a placeholder. */
  loading: boolean;
  /** The Road is not available to this member (Season 3 off, the server's switch off, no Road this season). */
  off: boolean;
  serverDisabled?: boolean;
  /** The read failed (not a refusal): offer a retry. */
  failed: boolean;
  xpPerGame: number;
  retry: () => void;
}

const refused = (error: unknown) => error instanceof ApiError && (error.status === 401 || error.status === 403);
const noRetry = (error: unknown) => refused(error) || accountChanged(error);

/**
 * The signed-in member's Season Road from the server (XP, level, thresholds, every reward's state, the pass), cached
 * per account: one account's Road is never served to another. Guests have none.
 */
export function useRoad(): RoadState {
  const fixture = useContext(RoadFixtureContext);
  const status = useAuthStore((s) => s.status);
  const viewer = useAuthStore((s) => (s.status === "authenticated" ? s.user?.id : undefined));
  const on = SEASON_ROAD_ENABLED && viewer !== undefined && fixture === null;
  const query = useQuery({
    queryKey: roadQueryKey(viewer ?? ""),
    queryFn: ({ queryKey }) => fetchRoad(queryKey[2]),
    enabled: on,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    retry: (count, error) => !noRetry(error) && count < 2,
  });
  const view = fixture ?? (on ? query.data : undefined);
  const road = useMemo(() => (view?.enabled ? toRoadModel(view) : null), [view]);
  const progress = useMemo(() => (road ? roadProgress(road) : null), [road]);
  const { refetch } = query;
  const retry = useCallback(() => void refetch(), [refetch]);
  if (fixture) {
    return { road, progress, member: true, viewer: viewer ?? "dev", loading: false, off: road === null, failed: false, xpPerGame: TYPICAL_XP_PER_GAME, retry };
  }
  const member = SEASON_ROAD_ENABLED && status === "authenticated";
  const loading = SEASON_ROAD_ENABLED && (status === "loading" || (on && query.isLoading));
  const off = !SEASON_ROAD_ENABLED || (member && (refused(query.error) || (view !== undefined && road === null)));
  return {
    road: on ? road : null,
    progress: on ? progress : null,
    member,
    viewer,
    loading,
    off,
    serverDisabled: member && view?.enabled === false && !query.isError,
    // A read another account signed is dropped, not a failure: the signed-in account's own read follows.
    failed: on && query.isError && !noRetry(query.error) && !query.data,
    xpPerGame: TYPICAL_XP_PER_GAME,
    retry,
  };
}
