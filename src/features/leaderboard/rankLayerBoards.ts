"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchRankState, lastRankState } from "@/features/online-kit/useRankState";
import { ApiError } from "@/lib/api/api";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { API_BASE_URL, SEASON_3_ENABLED } from "@/lib/config";
import type { BoardScope } from "@/lib/domain/leaderboard";
import { toLeaderboardEntry, toUserRank } from "@/lib/mappers/leaderboard.mapper";
import type { BoardRankResponse, LeaderboardApiResponse } from "@/lib/repositories/leaderboard.repo";
import { useAuthStore } from "@/stores/auth.store";
import type { RankLayerBoard } from "./boards";

const NONE: readonly string[] = [];

/**
 * The rank-layer games the backend lists now (open season, ranked switch, room kill switch). Null until it has answered;
 * empty with the Season 3 flag off, with no open season, or when the state cannot be read (the legacy tables stay).
 */
export function useRankGames(): readonly string[] | null {
  const [games, setGames] = useState<readonly string[] | null>(() => {
    if (!SEASON_3_ENABLED) return NONE;
    // A return visit starts from the last answer instead of the skeleton.
    const last = lastRankState();
    return last && (last.season ? last.games : NONE);
  });
  useEffect(() => {
    if (!SEASON_3_ENABLED) return;
    let alive = true;
    const read = () => void fetchRankState().then((state) => {
      if (!alive) return;
      const next = state?.season ? state.games : NONE;
      setGames((current) => (current && current.length === next.length && next.every((g) => current.includes(g)) ? current : next));
    });
    read();
    // A page left open follows the switch (the answer is cached for 30 s).
    const onVisible = () => { if (document.visibilityState === "visible") read(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { alive = false; document.removeEventListener("visibilitychange", onVisible); };
  }, []);
  return games;
}

async function requestJson<T>(path: string): Promise<T> {
  const token = await getSupabaseAccessToken();
  const res = await fetch(`${API_BASE_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, credentials: "include" });
  if (!res.ok) throw new ApiError("Request failed", res.status, await res.json().catch(() => null));
  return res.json() as Promise<T>;
}

function scopeParams(scope: BoardScope): URLSearchParams {
  const params = new URLSearchParams({ scope: scope.kind });
  if (scope.kind === "country") params.set("country", scope.country);
  if (scope.kind === "club") params.set("club", scope.club);
  return params;
}

const scopeKey = (scope: BoardScope) => (scope.kind === "global" ? "global" : scope.kind === "country" ? `country:${scope.country}` : `club:${scope.club}`);

export async function getRankLayerBoard(key: RankLayerBoard, scope: BoardScope, limit = 50) {
  const params = scopeParams(scope);
  params.set("limit", String(limit));
  params.set("offset", "0");
  return (await requestJson<LeaderboardApiResponse>(`/api/v1/rank/games/${key}/board?${params}`)).entries;
}

export async function getRankLayerBoardRank(key: RankLayerBoard, scope: BoardScope) {
  return requestJson<BoardRankResponse | null>(`/api/v1/rank/games/${key}/board/me?${scopeParams(scope)}`);
}

/** A replacing rank-layer table (the same rows as `useBoard`). */
export function useRankLayerBoard(key: RankLayerBoard | null, scope: BoardScope, currentUserId: string | undefined, enabled: boolean) {
  const sessionKnown = useAuthStore((state) => state.status !== "loading");
  return useQuery({
    queryKey: ["leaderboard", "rank-layer", key, scopeKey(scope), currentUserId ?? ""],
    queryFn: async () => (await getRankLayerBoard(key!, scope)).map((entry) => toLeaderboardEntry(entry, currentUserId)),
    enabled: sessionKnown && enabled && !!key,
  });
}

/** The viewer's row on a replacing rank-layer table (the same shape as `useBoardRank`). */
export function useRankLayerBoardRank(key: RankLayerBoard | null, scope: BoardScope, userId: string | undefined, enabled: boolean) {
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: ["leaderboard", "rank-layer-me", key, scopeKey(scope), userId ?? ""],
    queryFn: async () => {
      const data = await getRankLayerBoardRank(key!, scope);
      return data ? { entry: toUserRank(data), nextTarget: data.nextTarget ?? null } : null;
    },
    enabled: isAuthenticated && !!userId && enabled && !!key,
  });
}
