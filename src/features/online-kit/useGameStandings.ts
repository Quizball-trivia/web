"use client";

import { useEffect, useMemo, useState } from "react";
import { rankLayerBoardOf, leaderboardGame, slugOfRankKey } from "@/features/leaderboard/boards";
import { useRankDiscovery } from "@/features/leaderboard/rankLayerBoards";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { API_BASE_URL, SEASON_3_ENABLED } from "@/lib/config";
import { useAuthStore } from "@/stores/auth.store";
import type { components } from "@/types/api.generated";
import { ONLINE_GAMES } from "./onlineGames";
import type { GameStanding } from "./OnlineGameDialog";

type Standings = Record<string, GameStanding | null>;

/** Quiz Match and Tic Tac Toe, while the rank layer lists them: their rank-layer key by slug. */
const REPLACED = ["match", "mini-football-grid"].map((slug) => leaderboardGame(slug));

const authorized = (token: string) => ({ headers: { Authorization: `Bearer ${token}` }, credentials: "include" as const });

/**
 * A read whose answer belongs to another account (the session moved on, or back, while the store's viewer stayed) is
 * tried again after these pauses, then given up until the viewer changes.
 */
let retryDelaysMs: readonly number[] = [500, 1500, 3000];
/** Tests only. */
export const setStandingsRetryForTests = (delays: readonly number[] | null): void => { retryDelaysMs = delays ?? [500, 1500, 3000]; };

/** Reads until `belongs` accepts the answer or the retries are used up (null then); stops as soon as `alive` turns false. */
async function readForViewer<T>(read: () => Promise<T>, belongs: (value: T) => boolean, alive: () => boolean): Promise<T | null> {
  for (let attempt = 0; ; attempt++) {
    const value = await read();
    if (!alive()) return null;
    if (belongs(value)) return value;
    if (attempt >= retryDelaysMs.length) return null;
    await new Promise((resolve) => setTimeout(resolve, retryDelaysMs[attempt]));
    if (!alive()) return null;
  }
}

/** `userId`: whose standing the server read (the session's account, which can differ from the store's mid-switch). */
type OwnStanding = GameStanding & { userId?: string };

async function fetchOwnStanding(gameId: string, token: string): Promise<OwnStanding | null | undefined> {
  const res = await fetch(`${API_BASE_URL}/api/v1/rank/games/${gameId}/me`, {
    ...authorized(token),
    signal: AbortSignal.timeout?.(10_000),
  });
  // A successful null means no matches. A failed read must leave the
  // game's existing profile rank available as a fallback.
  return res.ok ? ((await res.json()) as OwnStanding | null) : undefined;
}

/**
 * The signed-in player's own standing in every game whose ranked queue is open, by slug (null: no ranked match yet).
 * Empty with the flag off, for a backend that lists no game, or when not `enabled`; only the games open now are shown.
 */
function useOwnStandings(enabled: boolean, rankedTabsOnly = false) {
  const [attempt, setAttempt] = useState(0);
  const { games: rankGames, retry: retryDiscovery } = useRankDiscovery();
  const viewerId = useAuthStore((state) => (state.status === "authenticated" ? state.user?.id ?? null : null));
  const games = useMemo(() => [
    ...ONLINE_GAMES.filter((g) => !rankedTabsOnly && rankGames?.includes(g.id)).map((g) => ({ id: g.id as string, slug: g.slug })),
    ...REPLACED.flatMap((game) => {
      const key = rankLayerBoardOf(game, rankGames);
      return key && game ? [{ id: key as string, slug: game.slug }] : [];
    }),
  ], [rankGames, rankedTabsOnly]);
  // Kept with the account they were read for: after an account switch nothing shows until that account's own reads are in.
  const [standings, setStandings] = useState<{ viewerId: string; value: Standings; games: typeof games; attempt: number } | null>(null);
  useEffect(() => {
    if (!enabled || !viewerId || games.length === 0) return;
    let alive = true;
    void (async () => {
      const read = async () => {
        const token = await getSupabaseAccessToken();
        return token ? Promise.all(games.map((g) => fetchOwnStanding(g.id, token).catch(() => undefined))) : null;
      };
      // Read for another account (the session and the store disagree for a moment): never kept; read again shortly.
      const values = await readForViewer(read, (v) => !v || v.every((s) => s == null || s.userId === viewerId), () => alive).catch(() => null);
      if (alive) {
        const value: Standings = {};
        values?.forEach((standing, i) => {
          if (standing !== undefined) value[games[i].slug] = standing;
        });
        setStandings({ viewerId, games, value, attempt });
      }
    })();
    return () => { alive = false; };
  }, [enabled, games, viewerId, attempt]);
  const visible = useMemo(() => {
    if (!enabled || !viewerId || standings?.viewerId !== viewerId || games.length === 0) return NO_STANDINGS;
    // A game whose queue closed since the read is gone at once; one that opened shows once its read is in.
    const shown = games.filter((g) => g.slug in standings.value);
    return shown.length === Object.keys(standings.value).length ? standings.value : Object.fromEntries(shown.map((g) => [g.slug, standings.value[g.slug] ?? null]));
  }, [enabled, viewerId, standings, games]);
  // Empty while discovering the boards is different from a completed read
  // with no Season 3 standings. Only the latter may fall back to legacy RP.
  const pending = enabled && !!viewerId && (rankGames === null ||
    (games.length > 0 && (standings?.viewerId !== viewerId || standings.games !== games || standings.attempt !== attempt)));
  const failed = games.some(game => !(game.slug in visible));
  const retryRead = failed ? () => setAttempt(n => n + 1) : undefined;
  const unavailable = (slug: string) => enabled && !!viewerId && (!!retryDiscovery || (games.some(g => g.slug === slug) && !(slug in visible)));
  const matchUnavailable = unavailable("match");
  const gridUnavailable = unavailable("mini-football-grid");
  return { games: visible, pending, matchUnavailable, gridUnavailable, retry: enabled && viewerId ? retryDiscovery ?? retryRead : undefined };
}

export function useGameStandings(enabled: boolean): Standings {
  return useOwnStandings(enabled).games;
}

const NO_STANDINGS: Standings = {};

/** `viewerId`: the caller the server decided this answer for. */
export type UserGamesResponse = components["schemas"]["UserGamesResponse"] & { viewerId: string };
export type Visibility = UserGamesResponse["visibility"];

/** Another player's per-game standings (GET /rank/users/:id/games); null when it cannot be read (signed out, switched off). */
export async function fetchUserStandings(userId: string, season?: number): Promise<UserGamesResponse | null> {
  const token = await getSupabaseAccessToken();
  if (!token) return null;
  const query = season === undefined ? "" : `?season=${season}`;
  const res = await fetch(`${API_BASE_URL}/api/v1/rank/users/${encodeURIComponent(userId)}/games${query}`, authorized(token));
  return res.ok ? ((await res.json()) as UserGamesResponse) : null;
}

/** By slug: the games this web build draws (a key it does not know is left out). */
export function standingsBySlug(games: UserGamesResponse["games"]): Standings {
  const out: Standings = {};
  for (const standing of games) {
    const slug = slugOfRankKey(standing.game);
    if (slug) out[slug] = standing;
  }
  return out;
}

export interface ProfileStandings {
  pending?: boolean;
  matchUnavailable?: boolean;
  gridUnavailable?: boolean;
  retry?: () => void;
  games: Standings;
  /** The owner keeps their Stats (and so their ranks) to friends or to themself: what they chose; null when shown. */
  hidden: Visibility | null;
}

const EMPTY: ProfileStandings = { games: {}, hidden: null };

/**
 * A profile's per-game standings: the player's own (as `useGameStandings`), or another player's through their Stats
 * visibility. Empty with the Season 3 flag off. Another player's answer belongs to the viewer it was read for: after a
 * sign-out or an account switch nothing is shown until the new viewer's own answer is in.
 */
export function useProfileStandings(userId: string, isSelf: boolean, rankedTabsOnly = false): ProfileStandings {
  const own = useOwnStandings(SEASON_3_ENABLED && isSelf, rankedTabsOnly);
  const viewerId = useAuthStore((state) => (state.status === "authenticated" ? state.user?.id ?? null : null));
  const key = viewerId && userId ? `${viewerId}:${userId}` : null;
  const [other, setOther] = useState<{ key: string; value: ProfileStandings } | null>(null);
  useEffect(() => {
    if (!SEASON_3_ENABLED || isSelf || !key || !viewerId) return;
    let alive = true;
    const read = () => fetchUserStandings(userId).catch(() => null);
    // An answer decided for another account is never kept or shown; it is read again shortly.
    void readForViewer(read, (res) => !res || res.viewerId === viewerId, () => alive).then((res) => {
      if (!alive || (res && res.viewerId !== viewerId)) return;
      const value = !res ? EMPTY : res.visible ? { games: standingsBySlug(res.games), hidden: null } : { games: {}, hidden: res.visibility };
      setOther({ key, value });
    });
    return () => { alive = false; };
  }, [key, userId, isSelf, viewerId]);
  if (isSelf) return own.pending ? { ...EMPTY, pending: true } : {
    games: own.games, hidden: null, retry: own.retry,
    matchUnavailable: own.matchUnavailable || undefined,
    gridUnavailable: own.gridUnavailable || undefined,
  };
  return key && other?.key === key ? other.value : EMPTY;
}
