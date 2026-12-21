import type { DuelGameId, RoomGameId } from "@/lib/realtime/socket.types";
/** Analytics only. Native replaces this module with its runtime platform. */
export const CLIENT_PLATFORM = 'web' as const;

function nonBlank(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : fallback;
}

export const API_BASE_URL = nonBlank(
  process.env.NEXT_PUBLIC_API_URL,
  "http://localhost:8001",
);

/**
 * Master switch for phone / OTP sign-in. When on, the phone tab/OTP UI appears
 * in the auth modal AND the availability hook probes the backend (phone auth is
 * further gated to Georgian users server-side via GeoIP). When off, the phone
 * UI is hidden entirely and no backend probe runs.
 *
 * ON for now — being tested on staging. Flip to `false` to hide.
 */
export const PHONE_AUTH_ENABLED = true;

/** Guest friend lobbies (play Tic Tac Toe / Auction / Ranked sim with a friend without an account). Off = no route or socket change for guests. */
export const GUEST_LOBBIES_ENABLED = process.env.NEXT_PUBLIC_GUEST_LOBBIES === "true" || process.env.NEXT_PUBLIC_GUEST_LOBBIES === "1";
/** Zone match (Ranked 2.0 beta): a host alone may start a practice match against the server bot. */
export const ZONE_BOT_ENABLED = process.env.NEXT_PUBLIC_ZONE_BOT === "true" || process.env.NEXT_PUBLIC_ZONE_BOT === "1";
/** Ranked 2.0 beta entry (the Play screen's Ranked card routes to the zone-match queue). */
export const RANKED_V2_ENABLED = process.env.NEXT_PUBLIC_RANKED_V2 === "true" || process.env.NEXT_PUBLIC_RANKED_V2 === "1";
/** Season 3 Play page (game grid by kind, favourites, previews) in place of today's mode screen. Off unless NEXT_PUBLIC_SEASON_3=1. */
export const SEASON_3_ENABLED = process.env.NEXT_PUBLIC_SEASON_3 === "1";
/**
 * Season 3 features that are not finished (owner 12-21): hidden from every screen, on staging too, so staging matches
 * what goes to production. Each is off unless its own variable is "1" (and Season 3 is on); the server has a matching
 * switch (SEASON3_STICKERS_ENABLED, SEASON3_CRATES_ENABLED, SEASON3_ROAD_ENABLED, SEASON3_FOOTBALL_CHESS_ENABLED) that
 * must be on as well.
 */
const season3Feature = (value: string | undefined) => SEASON_3_ENABLED && value === "1";
/** Shmanini: sticker packs in the Store, the album, cards and packs after a game. */
export const STICKERS_ENABLED = season3Feature(process.env.NEXT_PUBLIC_S3_STICKERS);
/** Cup Draw: the Store's crates (a random item for coins). */
export const CUP_DRAW_ENABLED = season3Feature(process.env.NEXT_PUBLIC_S3_CUP_DRAW);
/** Season Road and Season Pass: Season XP, levels, level rewards, the pass. */
export const SEASON_ROAD_ENABLED = season3Feature(process.env.NEXT_PUBLIC_S3_SEASON_ROAD);
/** Football Chess: its Play card and search result, its game page, its public pages and /football-chess. */
export const FOOTBALL_CHESS_ENABLED = season3Feature(process.env.NEXT_PUBLIC_S3_FOOTBALL_CHESS);
const ALL_ROOM_GAMES: readonly RoomGameId[] = ["aproximado", "shared_player", "name_chain", "tenable", "football_race", "codenames", "dato_falso", "conexiones", "darts501", "draft", "zone_match", ...(SEASON_3_ENABLED ? (["countdown", "career_path", "football_treble"] as const) : [])];
const ROOM_GAMES_DISABLED = (process.env.NEXT_PUBLIC_ROOM_GAMES_DISABLED ?? "").split(",").map((game) => game.trim());
/** Room games (2–6 players) offered in friend rooms: all of them, minus NEXT_PUBLIC_ROOM_GAMES_DISABLED (as the backend's room.config.ts). */
export const ROOM_GAMES_ENABLED: readonly RoomGameId[] = ALL_ROOM_GAMES.filter((game) => !ROOM_GAMES_DISABLED.includes(game));

/**
 * Daily mini-games offered as a friend duel ("Jugar con un amigo"), comma-separated, e.g. "buscaminas,pistas,ultimo".
 * Mirrors the backend kill switch DUEL_GAMES_ENABLED; empty = no duel rooms offered.
 */
export const DUEL_GAMES_ENABLED: readonly DuelGameId[] = (process.env.NEXT_PUBLIC_DUEL_GAMES ?? "")
  .split(",")
  .map((game) => game.trim())
  .filter((game): game is DuelGameId => game === "buscaminas" || game === "pistas" || game === "ultimo" || game === "minuto");
