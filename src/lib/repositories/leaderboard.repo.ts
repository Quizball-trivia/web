import { API_BASE_URL } from "@/lib/config";
import type { Flair } from '@/features/flair/api';
import { getSupabaseAccessToken } from "@/lib/auth/supabase";
import { ApiError } from "@/lib/api/api";
import type { BoardScope, LeaderboardType } from "@/lib/domain/leaderboard";
import type { AvatarCustomization } from "@/types/game";

// Ranked sends RP, Auction sends AP, and Football Tic Tac Toe sends TP. One
// response type serves all three boards so the shared podium/table UI can map
// the active mode's score into `rankPoints`.
export interface LeaderboardEntryResponse {
  userId: string;
  rank: number;
  username: string;
  avatarUrl: string | null;
  avatarCustomization: AvatarCustomization | null;
  /** Season 3 flair (absent: switched off). */
  flair?: Flair | null;
  rp?: number;
  auctionPoints?: number;
  ticTacToePoints?: number;
  tier?: string;
  country: string | null;
  trend?: 'up' | 'down' | 'same';
  trendValue?: number;
}

export interface LeaderboardApiResponse {
  entries: LeaderboardEntryResponse[];
}

export interface LeaderboardSeasonResponse {
  id: string;
  seasonNumber: number;
  startedAt: string;
  endedAt: string | null;
}

export interface LeaderboardSeasonsApiResponse {
  seasons: LeaderboardSeasonResponse[];
  currentSeasonNumber: number;
}

export interface UserRankResponse {
  userId: string;
  username: string;
  avatarUrl: string | null;
  avatarCustomization: AvatarCustomization | null;
  /** Season 3 flair (absent: switched off). */
  flair?: Flair | null;
  country: string | null;
  rp?: number;
  auctionPoints?: number;
  ticTacToePoints?: number;
  tier?: string;
  rank: number;
  total: number;
  trend?: 'up' | 'down' | 'same';
  trendValue?: number;
}

async function requestJson<T>(path: string): Promise<T> {
  const token = await getSupabaseAccessToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: "include",
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError("Request failed", res.status, data);
  }
  return res.json();
}

function scopeFromType(type: LeaderboardType): string {
  if (type === "country") return "country";
  return "global";
}

export async function getLeaderboard(
  type: LeaderboardType = "global",
  limit = 50,
  offset = 0,
  season?: string,
) {
  const scope = scopeFromType(type);
  const seasonParam = season ? `&season=${encodeURIComponent(season)}` : "";
  const data = await requestJson<LeaderboardApiResponse>(
    `/api/v1/ranked/leaderboard?scope=${scope}&limit=${limit}&offset=${offset}${seasonParam}`
  );
  return { data: data.entries, error: null };
}

export async function getUserRank(type: LeaderboardType = "global", season?: string) {
  const scope = scopeFromType(type);
  const seasonParam = season ? `&season=${encodeURIComponent(season)}` : "";
  const data = await requestJson<UserRankResponse | null>(
    `/api/v1/ranked/leaderboard/me?scope=${scope}${seasonParam}`
  );
  return { data, error: null };
}

/**
 * Auction leaderboard — same response shape as the ranked board, but ranked by
 * Auction Points. `rp` carries the AP total (the backend mirrors the ranked
 * contract field-for-field), so the existing mappers and row components apply
 * unchanged.
 */
export async function getAuctionLeaderboard(
  type: LeaderboardType = "global",
  limit = 50,
  offset = 0,
) {
  const scope = scopeFromType(type);
  const data = await requestJson<LeaderboardApiResponse>(
    `/api/v1/auction/leaderboard?scope=${scope}&limit=${limit}&offset=${offset}`
  );
  return { data: data.entries, error: null };
}

export async function getAuctionUserRank(type: LeaderboardType = "global") {
  const scope = scopeFromType(type);
  const data = await requestJson<UserRankResponse | null>(
    `/api/v1/auction/leaderboard/me?scope=${scope}`
  );
  return { data, error: null };
}

export async function getTicTacToeLeaderboard(
  type: LeaderboardType = "global",
  limit = 50,
  offset = 0,
) {
  const scope = scopeFromType(type);
  const data = await requestJson<LeaderboardApiResponse>(
    `/api/v1/football-grid/leaderboard?scope=${scope}&limit=${limit}&offset=${offset}`
  );
  return { data: data.entries, error: null };
}

export async function getTicTacToeUserRank(type: LeaderboardType = "global") {
  const scope = scopeFromType(type);
  const data = await requestJson<UserRankResponse | null>(
    `/api/v1/football-grid/leaderboard/me?scope=${scope}`
  );
  return { data, error: null };
}

export async function getLeaderboardSeasons() {
  const data = await requestJson<LeaderboardSeasonsApiResponse>(
    "/api/v1/ranked/leaderboard/seasons"
  );
  return { data, error: null };
}

/** "tenable": a Season 3 per-game board (rank layer); more games join as their ranked queues ship. */
export type BoardMode = "ranked" | "auction" | "ticTacToe" | "tenable" | "shared_player" | "draft" | "darts501" | "aproximado" | "minuto" | "buscaminas" | "dato_falso" | "name_chain" | "conexiones" | "football_race" | "pistas" | "ultimo" | "countdown" | "career_path";

const BOARD_PATHS: Record<BoardMode, string> = {
  ranked: "/api/v1/ranked/leaderboard",
  auction: "/api/v1/auction/leaderboard",
  ticTacToe: "/api/v1/football-grid/leaderboard",
  tenable: "/api/v1/rank/games/tenable/board",
  shared_player: "/api/v1/rank/games/shared_player/board",
  draft: "/api/v1/rank/games/draft/board",
  darts501: "/api/v1/rank/games/darts501/board",
  aproximado: "/api/v1/rank/games/aproximado/board",
  minuto: "/api/v1/rank/games/minuto/board",
  buscaminas: "/api/v1/rank/games/buscaminas/board",
  dato_falso: "/api/v1/rank/games/dato_falso/board",
  name_chain: "/api/v1/rank/games/name_chain/board",
  conexiones: "/api/v1/rank/games/conexiones/board",
  football_race: "/api/v1/rank/games/football_race/board",
  pistas: "/api/v1/rank/games/pistas/board",
  ultimo: "/api/v1/rank/games/ultimo/board",
  countdown: "/api/v1/rank/games/countdown/board",
  career_path: "/api/v1/rank/games/career_path/board",
};
const LEGACY_BOARDS: readonly BoardMode[] = ["ranked", "auction", "ticTacToe"];

function boardParams(scope: BoardScope): URLSearchParams {
  const params = new URLSearchParams({ scope: scope.kind });
  if (scope.kind === "country") params.set("country", scope.country);
  if (scope.kind === "club") params.set("club", scope.club);
  return params;
}

/** Any board of any mode: the world, a country, or one club's fans. */
export async function getBoard(mode: BoardMode, scope: BoardScope, limit = 50, offset = 0, season?: string) {
  const params = boardParams(scope);
  params.set("limit", String(limit));
  params.set("offset", String(offset));
  if (season && mode === "ranked") params.set("season", season);
  const data = await requestJson<LeaderboardApiResponse>(`${BOARD_PATHS[mode]}?${params}`);
  return data.entries;
}

export interface BoardRankResponse extends UserRankResponse {
  nextTarget?: { username: string; rank: number; gap: number } | null;
}

/** The viewer's place on a board; null when they are not on it. */
export async function getBoardRank(mode: BoardMode, scope: BoardScope, season?: string) {
  const params = boardParams(scope);
  if (season && mode === "ranked") params.set("season", season);
  return requestJson<BoardRankResponse | null>(`${BOARD_PATHS[mode]}/me?${params}`);
}

export interface StandingsApiResponse {
  standings: Array<{
    key: string;
    rank: number;
    players: number;
    score: number;
    topPlayer: { username: string; points: number } | null;
  }>;
  viewer: { mine: string; slot: number | null; gap: number | null; points: number | null } | null;
}

/** Nations or clubs ranked by their top 10 players. */
export async function getStandings(mode: BoardMode, kind: "country" | "club"): Promise<StandingsApiResponse> {
  // Per-game boards have no nation or club standings yet.
  if (!LEGACY_BOARDS.includes(mode)) return { standings: [], viewer: null };
  return requestJson<StandingsApiResponse>(`/api/v1/leaderboards/standings?mode=${mode}&kind=${kind}`);
}
