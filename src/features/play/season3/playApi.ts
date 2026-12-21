import { API_BASE_URL } from "@/lib/config";
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { expectedUserHeaders, isAccountMismatch } from "@/lib/auth/expectedUser";
import { anySignal, timeoutSignal } from "@/lib/timeoutSignal";

/** Backend `src/modules/play` (members only). Typed here until the API types are regenerated. */
export interface ServerFavourites {
  games: string[];
  /** Null until this account first saved a list. */
  updatedAt: string | null;
}

export interface DoneToday {
  day: string;
  games: string[];
  /** Finished games that keep a day of their own (Guess the Goal), with that day. */
  ownDay?: Array<{ game: string; day: string }>;
}

export const DONE_TODAY_QUERY_KEY = ["play", "done-today"] as const;

export class PlayApiError extends Error {
  constructor(public readonly status: number, public readonly code: string | null = null) { super(`play api ${status}`); }
  /** The server has Play sync switched off: the page keeps favourites in the browser and shows no server data. */
  get syncOff(): boolean { return this.status === 404; }
  /** The session now belongs to another account than the one the request was made for. */
  get accountMismatch(): boolean { return isAccountMismatch(this.status, this.code); }
}

/** Every call names the account it is made for (`owner`); the server refuses it once another account is signed in. */
async function call<T>(path: string, owner: string, init: RequestInit = {}): Promise<T> {
  const token = await getSupabaseAccessToken().catch(() => null);
  if (!token) throw new PlayApiError(401);
  const response = await fetch(`${API_BASE_URL}/api/v1/play${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...expectedUserHeaders(owner),
    },
    // A caller's own signal (React Query cancels a query nobody shows any more) as well as the time limit.
    signal: init.signal ? anySignal([init.signal, timeoutSignal(10_000)]) : timeoutSignal(10_000),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { code?: unknown } | null;
    throw new PlayApiError(response.status, typeof body?.code === "string" ? body.code : null);
  }
  return (await response.json()) as T;
}

export const fetchFavourites = (owner: string) => call<ServerFavourites>("/favourites", owner);
/** `onlyIfNew`: a browser's one-time import, refused (409) once the account has saved a list. */
export const saveFavourites = (owner: string, games: readonly string[], opts: { onlyIfNew?: boolean } = {}) =>
  call<ServerFavourites>("/favourites", owner, {
    method: "PUT",
    body: JSON.stringify(opts.onlyIfNew ? { games, onlyIfNew: true } : { games }),
  });
export const fetchDoneToday = (owner: string) => call<DoneToday>("/done-today", owner);

/** Backend `play.history.*`: the member's record in one game, by its card slug. */
export type HistoryMode = "solo" | "online" | "friends";
export type HistoryStatKey = "lives" | "darts" | "secs" | "exact" | "longest" | "rights" | "perfects" | "solved" | "answers" | "picks" | "misses" | "wins";
export type HistoryLetter = "W" | "D" | "L";

export interface HistoryPlayer {
  id: string | null;
  /** Null for a player with no name (an Auction bot) or a deleted account. */
  name: string | null;
  deleted: boolean;
  avatarUrl: string | null;
  avatarCustomization: unknown;
  points: number | null;
  place: number | null;
}

export interface SoloHistoryEntry {
  at: string;
  day: string | null;
  value: number | null;
  max: number | null;
  stat: number | null;
  success: boolean | null;
}

export interface SoloHistory {
  plays: number;
  average: number | null;
  best: number | null;
  max: number | null;
  successes: number | null;
  bestStat: number | null;
  last: Array<number | null>;
  trend: number | null;
  recent: SoloHistoryEntry[];
}

export interface VersusHistoryEntry {
  id: string;
  at: string;
  outcome: "win" | "loss" | "draw" | null;
  walkedOut: boolean;
  place: number | null;
  seats: number;
  points: number | null;
  opponents: HistoryPlayer[];
}

export interface VersusHistory {
  plays: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number | null;
  currentStreak: number;
  bestStreak: number;
  last: Array<HistoryLetter | null>;
  recent: VersusHistoryEntry[];
}

export interface GameHistory {
  game: string;
  /** The ways to play this game keeps a record of. */
  supports: HistoryMode[];
  /** The ways the member has played it. */
  modes: HistoryMode[];
  stat: { key: HistoryStatKey; better: "high" | "low" } | null;
  solo: SoloHistory | null;
  online: VersusHistory | null;
  friends: (VersusHistory & { rival: { player: HistoryPlayer; wins: number; draws: number; losses: number } | null }) | null;
  /** Ways to play counted over their latest 500 plays only. */
  capped: HistoryMode[];
}

export const gameHistoryQueryKey = (owner: string, slug: string) => ["play", "history", owner, slug] as const;
export const fetchGameHistory = (owner: string, slug: string, signal?: AbortSignal) => call<GameHistory>(`/history/${encodeURIComponent(slug)}`, owner, signal ? { signal } : {});
