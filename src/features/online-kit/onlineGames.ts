import { SEASON_3_ENABLED } from "@/lib/config";

/**
 * Room games with a ranked 1v1 queue on the web. `id` is the room game's id (what the queue and the room speak);
 * `slug` is the game's name in routes and on the leaderboard. A game appears to players only under the Season 3 flag
 * AND while the backend's release state lists it (useRankState): the list here is what this build can draw.
 */
export interface OnlineGameEntry {
  id: string;
  slug: string;
  /** The game's own page (where "Play ranked" lives and where Exit leads). */
  home: string;
  /** The queue's address when the slug is not a name for a URL (`/online/<route>`). */
  route?: string;
  /** An unranked table of several seats (Football Treble): open with Season 3, outside the ranked release state. */
  table?: boolean;
}

export const ONLINE_GAMES: readonly OnlineGameEntry[] = [
  { id: "tenable", slug: "tenable", home: "/football-tenable" },
  { id: "shared_player", slug: "shared-player", home: "/ortak-futbolcu" },
  { id: "draft", slug: "football-draft", home: "/football-draft" },
  { id: "aproximado", slug: "daily-statSniper", route: "closest-wins", home: "/play" },
  { id: "dato_falso", slug: "dato-falso-futbolero", route: "odd-one-out", home: "/dato-falso-futbolero" },
  { id: "name_chain", slug: "name-chain", home: "/son-harfle" },
  { id: "conexiones", slug: "conexiones-futboleras", route: "connections", home: "/conexiones-futboleras" },
  { id: "football_race", slug: "football-horserace", route: "horserace", home: "/horserace" },
  { id: "pistas", slug: "pistas", route: "clues", home: "/pistas" },
  { id: "ultimo", slug: "ultimo", home: "/ultimo" },
  { id: "buscaminas", slug: "buscaminas", route: "minesweeper", home: "/buscaminas" },
  { id: "minuto", slug: "minuto", route: "what-minute", home: "/minuto" },
  { id: "countdown", slug: "daily-countdown", route: "countdown", home: "/play" },
  { id: "career_path", slug: "daily-careerPath", route: "career-path", home: "/play" },
  { id: "darts501", slug: "football-darts-501", home: "/football-darts-501" },
  { id: "football_treble", slug: "football-treble", home: "/football-treble", table: true },
];

export const onlineGameBySlug = (slug: string | null | undefined): OnlineGameEntry | null => (SEASON_3_ENABLED ? ONLINE_GAMES.find((g) => g.slug === slug || g.route === slug) ?? null : null);
export const onlineGameById = (id: string | null | undefined): OnlineGameEntry | null => (SEASON_3_ENABLED ? ONLINE_GAMES.find((g) => g.id === id) ?? null : null);
export const onlineQueuePath = (game: OnlineGameEntry): string => `/online/${game.route ?? game.slug}`;

/** Marks a room match as one this screen's queue found (the room screen then offers "find new opponent"). */
export const ONLINE_QUEUED_MATCH_KEY = "quizball:online-queued-match";
