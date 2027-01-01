import { apiFetch } from "@/lib/api/client";
import { expectedUserHeaders } from "@/lib/auth/expectedUser";
import type { paths } from "@/types/api.generated";

type UpdateMeBody =
  NonNullable<
    paths["/api/v1/users/me"]["put"]["requestBody"]
  >["content"]["application/json"];

export function getMe() {
  return apiFetch("get", "/api/v1/users/me");
}

/** `expectedUser`: the account the change is for; the server refuses (409 account_mismatch) if another one signs it. */
export function updateMe(payload: UpdateMeBody, signal?: AbortSignal, expectedUser?: string) {
  return apiFetch("put", "/api/v1/users/me", {
    body: payload,
    signal,
    ...(expectedUser ? { headers: expectedUserHeaders(expectedUser) } : {}),
  });
}

export function resetOwnOnboarding() {
  return apiFetch("post", "/api/v1/users/me/reset-onboarding");
}

export function getWeekendLeagueCurrent() {
  return apiFetch("get", "/api/v1/weekend-league/current");
}

export interface WlStandingsEntry {
  user_id: string; nickname: string | null; avatar_url: string | null;
  country: string | null; tier: string; rank: number; points: number;
  advanced: boolean;
}
export interface WlStandingsResponse {
  tournament_id: string | null;
  game_index: number | null;
  entries: WlStandingsEntry[];
}
export function getWeekendLeagueStandings(): Promise<WlStandingsResponse> {
  // Path not yet in api.generated.ts (regenerate on the next openapi pass).
  return apiFetch("get", "/api/v1/weekend-league/standings" as never) as Promise<WlStandingsResponse>;
}

export interface WlHallOfFameEdition {
  week_key: string;
  entrants: number;
  podium: Array<{ rank: number; nickname: string | null; avatar_url: string | null; points: number }>;
}
export interface WlHallOfFameEntry {
  nickname: string | null; avatar_url: string | null;
  gold: number; silver: number; bronze: number; finals_played: number;
}
export interface WlHallOfFameResponse {
  editions: WlHallOfFameEdition[];
  all_time: WlHallOfFameEntry[];
}
export interface OrshabatobaHistoryResponse {
  next: { episode: number; event_date: string };
  editions: Array<{
    episode: number;
    event_date: string;
    players: number;
    podium: Array<{ rank: number; nickname: string | null; avatar_url: string | null; points: number }>;
  }>;
}
/** Past ორშაბათობა show nights + the next one (public, same for everyone). */
export function getOrshabatobaHistory(): Promise<OrshabatobaHistoryResponse> {
  // Path not yet in api.generated.ts (regenerate on the next openapi pass).
  return apiFetch("get", "/api/v1/weekend-league/orshabatoba/history" as never) as Promise<OrshabatobaHistoryResponse>;
}
export interface OrshabatobaLeaderboardResponse {
  episode: number;
  event_date: string;
  rows: Array<{ rank: number; nickname: string | null; avatar_url: string | null; points: number; is_you: boolean }>;
}
/** One past ორშაბათობა show night's full leaderboard (public; marks the signed-in caller's row). */
export function getOrshabatobaLeaderboard(episode: number): Promise<OrshabatobaLeaderboardResponse> {
  return apiFetch("get", `/api/v1/weekend-league/orshabatoba/history/${episode}` as never) as Promise<OrshabatobaLeaderboardResponse>;
}
/** A solo quiz about the podcast: one attempt, questions handed out one at a time on the server's clock. */
export interface PodcastQuizOverview {
  slug: string; title: string; total: number; seconds: number; players: number;
  you: { answered: number; correct: number; time_ms: number; done: boolean; results: boolean[]; rank: number | null } | null;
}
export interface PodcastQuizQuestion {
  index: number; total: number; kind: "choice" | "true_false" | "typed" | "number" | "order"; prompt: string;
  options: string[] | null; clues: string[] | null; unit: string | null; left_ms: number;
}
export type PodcastQuizAnswer = number | boolean | string | number[] | null;
export interface PodcastQuizClip { youtube?: string; url?: string; start: number; end: number }
export interface PodcastQuizResult {
  index: number; correct: boolean; timed_out: boolean; answer: PodcastQuizAnswer;
  solution: { text: string; right: number | boolean | null; order: number[] | null; episode: number; clip: PodcastQuizClip | null };
  right_share: number | null;
  you: NonNullable<PodcastQuizOverview["you"]>;
}
export interface PodcastQuizBoardRow { rank: number; nickname: string | null; avatar_url: string | null; correct: number; time_ms: number; is_you: boolean }
export interface PodcastQuizBoard { players: number; rows: PodcastQuizBoardRow[]; me: PodcastQuizBoardRow | null }
export function getPodcastQuiz(slug: string): Promise<PodcastQuizOverview> {
  // Paths not yet in api.generated.ts (regenerate on the next openapi pass).
  return apiFetch("get", `/api/v1/podcast-quiz/${slug}` as never) as Promise<PodcastQuizOverview>;
}
export function getPodcastQuizBoard(slug: string): Promise<PodcastQuizBoard> {
  return apiFetch("get", `/api/v1/podcast-quiz/${slug}/leaderboard` as never) as Promise<PodcastQuizBoard>;
}
/** Opening and answering name their player: the server refuses them from any other account (a repeat sent after the sign-in changed). */
export function openPodcastQuizQuestion(slug: string, ownerId: string | null, index: number): Promise<PodcastQuizQuestion> {
  return apiFetch("post", `/api/v1/podcast-quiz/${slug}/question` as never, { body: { index }, headers: expectedUserHeaders(ownerId) } as never) as Promise<PodcastQuizQuestion>;
}
/** Sent again after a lost reply, it returns the first result and changes nothing. */
export function answerPodcastQuiz(slug: string, ownerId: string | null, index: number, answer: PodcastQuizAnswer): Promise<PodcastQuizResult> {
  return apiFetch("post", `/api/v1/podcast-quiz/${slug}/answer` as never, { body: { index, answer }, headers: expectedUserHeaders(ownerId) } as never) as Promise<PodcastQuizResult>;
}
export function getWeekendLeagueHallOfFame(): Promise<WlHallOfFameResponse> {
  // Path not yet in api.generated.ts (regenerate on the next openapi pass).
  return apiFetch("get", "/api/v1/weekend-league/hall-of-fame" as never) as Promise<WlHallOfFameResponse>;
}

export function getWeekendLeagueQp() {
  return apiFetch("get", "/api/v1/weekend-league/qp");
}

export function enterWeekendLeague() {
  return apiFetch("post", "/api/v1/weekend-league/enter");
}

export function checkinWeekendLeague() {
  return apiFetch("post", "/api/v1/weekend-league/checkin");
}

export interface WlHostStartResponse {
  started: boolean;
  reason: "ok" | "already_started" | "not_enough_players" | "not_open" | "questions_updating" | "questions_invalid" | "wrong_event";
  kickoff_at_ms: number | null;
  registered: number;
}
/** Host-run event (Orshabatoba): the named host account starts the game for everyone. */
export function hostStartWeekendLeague(tournamentId: string): Promise<WlHostStartResponse> {
  // Scoped to the event on screen, so a stale tap can never start a different one.
  return apiFetch("post", "/api/v1/weekend-league/host-start" as never, { body: { tournament_id: tournamentId } } as never) as Promise<WlHostStartResponse>;
}
