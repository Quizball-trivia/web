import { KA_COUNTRIES } from "@/lib/i18n/kaCountries";
import type { BoardScope, BoardView } from "@/lib/domain/leaderboard";
import { clubs, getClub, type Club } from "@/lib/clubs";
import { normalizeCountryCode } from "@/lib/geo/countryCode";
import { SEASON_3_ENABLED } from "@/lib/config";

/** Player totals per board stay hidden until the boards are bigger (owner, 2026-10-16). */
export const SHOW_PLAYER_COUNTS = false;

/** Boards of the Season 3 per-game rank layer (one per ranked game, read from /api/v1/rank). */
export const GAME_BOARD_MODES = ["tenable", "shared_player", "draft", "darts501", "aproximado", "minuto", "buscaminas", "dato_falso", "name_chain", "conexiones", "football_race", "pistas", "ultimo", "countdown", "career_path"] as const;
export type GameBoardMode = (typeof GAME_BOARD_MODES)[number];
export const isGameBoard = (mode: string | null | undefined): mode is GameBoardMode => (GAME_BOARD_MODES as readonly string[]).includes(mode ?? "");

export type LeaderboardMode = "ranked" | "auction" | "ticTacToe" | GameBoardMode;

const MODES: readonly LeaderboardMode[] = ["ranked", "auction", "ticTacToe"];

export interface LeaderboardGame {
  /** Play-page slug: art, name and link. */
  slug: string;
  /** The table that exists today; null until the game's ranked table starts. */
  board: LeaderboardMode | null;
  /** A rank-layer table: shown only while the backend lists this game's ranked queue as open (its room game id). */
  rankKey?: string;
  /** A legacy table the rank layer takes over: while the backend lists this game, its table replaces `board`'s. */
  rankLayer?: RankLayerBoard;
}

/** Rank-layer games whose legacy table stays until their ranked queue opens: Quiz Match (zone match), Tic Tac Toe (Grid) and Auction. */
export type RankLayerBoard = "zone_match" | "football_grid" | "auction";

/** Season 3 game selector: Quiz Match, then the ranked waves in rollout order, Auction last. */
export const LEADERBOARD_GAMES: readonly LeaderboardGame[] = [
  { slug: "match", board: "ranked", rankLayer: "zone_match" },
  { slug: "tenable", board: "tenable", rankKey: "tenable" },
  { slug: "mini-football-grid", board: "ticTacToe", rankLayer: "football_grid" },
  { slug: "shared-player", board: "shared_player", rankKey: "shared_player" },
  { slug: "football-draft", board: "draft", rankKey: "draft" },
  { slug: "football-darts-501", board: "darts501", rankKey: "darts501" },
  { slug: "daily-statSniper", board: "aproximado", rankKey: "aproximado" },
  { slug: "minuto", board: "minuto", rankKey: "minuto" },
  { slug: "buscaminas", board: "buscaminas", rankKey: "buscaminas" },
  { slug: "dato-falso-futbolero", board: "dato_falso", rankKey: "dato_falso" },
  { slug: "name-chain", board: "name_chain", rankKey: "name_chain" },
  { slug: "football-horserace", board: "football_race", rankKey: "football_race" },
  { slug: "conexiones-futboleras", board: "conexiones", rankKey: "conexiones" },
  { slug: "pistas", board: "pistas", rankKey: "pistas" },
  { slug: "ultimo", board: "ultimo", rankKey: "ultimo" },
  { slug: "daily-countdown", board: "countdown", rankKey: "countdown" },
  { slug: "daily-careerPath", board: "career_path", rankKey: "career_path" },
  { slug: "auction", board: "auction", rankLayer: "auction" },
];

/** The leaderboard and profile ranks share the same three tables. */
export const RANKED_GAMES = LEADERBOARD_GAMES.filter(({ board }) => board && MODES.includes(board));
export const RANKED_SLUGS = RANKED_GAMES.map(({ slug }) => slug);

export function rankedSelection(slug: string | null): string | null {
  return slug && RANKED_SLUGS.includes(slug) ? slug : null;
}

export const DEFAULT_LEADERBOARD_GAME = "match";

export function leaderboardGame(slug: string | null | undefined): LeaderboardGame | null {
  return LEADERBOARD_GAMES.find((game) => game.slug === slug) ?? null;
}

/**
 * The rank-layer table that replaces a game's legacy one now: only under the Season 3 flag, once the backend's rank state
 * (`rankGames`, null until known) lists the game, and only for the live season (a finished season stays the legacy one).
 */
export function rankLayerBoardOf(game: LeaderboardGame | null, rankGames: readonly string[] | null, archivedSeason = false, season3 = SEASON_3_ENABLED): RankLayerBoard | null {
  if (!season3 || !game?.rankLayer || archivedSeason || !rankGames) return null;
  return rankGames.includes(game.rankLayer) ? game.rankLayer : null;
}

/** The play slug of a rank-layer game key (a room game's id, or a replacing table's key); null for a game not listed here. */
export function slugOfRankKey(key: string): string | null {
  return LEADERBOARD_GAMES.find((game) => game.rankKey === key || game.rankLayer === key)?.slug ?? null;
}

export function gameForMode(mode: LeaderboardMode): string {
  return LEADERBOARD_GAMES.find((game) => game.board === mode)?.slug ?? DEFAULT_LEADERBOARD_GAME;
}

/** The game a link names: `?game=` first, then an older `?mode=` link; null when it names none. */
export function parseGameParam(params: URLSearchParams): string | null {
  const game = leaderboardGame(params.get("game"));
  if (game) return game.slug;
  const mode = params.get("mode");
  return MODES.includes(mode as LeaderboardMode) ? gameForMode(mode as LeaderboardMode) : null;
}

const displayNames = new Map<string, Intl.DisplayNames | null>();

/** Country name in the UI language; falls back to the bare code. */
export function countryLabel(code: string, locale: string): string {
  if (locale === "ka" && KA_COUNTRIES[code.toUpperCase()]) return KA_COUNTRIES[code.toUpperCase()]!;
  if (!displayNames.has(locale)) {
    try {
      displayNames.set(locale, new Intl.DisplayNames([locale, "en"], { type: "region" }));
    } catch {
      displayNames.set(locale, null);
    }
  }
  return displayNames.get(locale)?.of(code.toUpperCase()) ?? code.toUpperCase();
}

/** Hidden catalogue entries that are another club's duplicate; their board is the public club's (backend alias seed). */
const CLUB_TWINS: Record<string, string> = {
  "wl-basaksehir": "istanbul-basaksehir",
  "wl-bayer-leverkusen": "bayer-04-leverkusen",
  "wl-benfica": "sl-benfica",
  "wl-besiktas": "besiktas",
  "wl-bordeaux": "fc-girondins-de-bordeaux",
  "wl-espanyol": "rcd-espanyol",
  "wl-fenerbahce": "fenerbahce",
  "wl-fiorentina": "acf-fiorentina",
  "wl-galatasaray": "galatasaray",
  "wl-hamburger-sv": "hamburger-sv",
  "wl-internazionale": "inter-milan",
  "wl-kaiserslautern": "1-fc-kaiserslautern",
  "wl-lille": "losc-lille",
  "wl-lyon": "olympique-lyonnais",
  "wl-marseille": "olympique-de-marseille",
  "wl-nice": "ogc-nice",
  "wl-osasuna": "ca-osasuna",
  "wl-rennes": "stade-rennais-fc",
  "wl-trabzonspor": "trabzonspor",
  "wl-vfl-wolfsburg": "wl-wolfsburg",
  "wl-zaragoza": "real-zaragoza",
};

/** Every club a fan can pick; boards of other clubs appear once they have scoring players. */
export const BOARD_CLUB_IDS: readonly string[] = clubs.filter((club) => !club.hidden && !club.restrictedToUserId).map((club) => club.id);

/** A board's club: catalogue id or stored name. Owner-restricted clubs never get a public board. */
export function clubOf(value: string | null | undefined): Club | null {
  const found = getClub(value);
  const club = found && CLUB_TWINS[found.id] ? getClub(CLUB_TWINS[found.id]) : found;
  return club && !club.restrictedToUserId ? club : null;
}

export function sameScope(a: BoardScope, b: BoardScope): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === "country" && b.kind === "country") return a.country === b.country;
  if (a.kind === "club" && b.kind === "club") return a.club === b.club;
  return true;
}

export interface BoardParams {
  mode: LeaderboardMode;
  scope: BoardScope | null;
  view: BoardView;
}

/** `/leaderboard?mode=ranked&board=club&club=fc-barcelona&view=standings` */
export function parseBoardParams(params: URLSearchParams): BoardParams {
  const modeParam = params.get("mode");
  const mode = MODES.includes(modeParam as LeaderboardMode) ? (modeParam as LeaderboardMode) : "ranked";
  const view: BoardView = params.get("view") === "standings" ? "standings" : "players";
  const board = params.get("board");
  let scope: BoardScope | null = null;
  if (board === "global") scope = { kind: "global" };
  if (board === "country") {
    const country = normalizeCountryCode(params.get("country"))?.toUpperCase();
    if (country) scope = { kind: "country", country };
  }
  if (board === "club") {
    const club = clubOf(params.get("club"));
    if (club) scope = { kind: "club", club: club.id };
  }
  return { mode, scope, view: scope && scope.kind !== "global" ? view : "players" };
}

/** With a Season 3 `game`, the link names the game instead of the mode. */
export function boardSearch({ mode, scope, view }: BoardParams, game?: string): string {
  const params = new URLSearchParams();
  if (game) params.set("game", game);
  else if (mode !== "ranked") params.set("mode", mode);
  if (scope && scope.kind !== "global") {
    params.set("board", scope.kind);
    if (scope.kind === "country") params.set("country", scope.country);
    if (scope.kind === "club") params.set("club", scope.club);
    if (view === "standings") params.set("view", "standings");
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}
