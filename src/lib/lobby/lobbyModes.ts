import { DUEL_GAMES_ENABLED, ROOM_GAMES_ENABLED } from "@/lib/config";
import type { MessageKey } from "@/lib/i18n/messages";
import type { DuelGameId, LobbyGameMode, RoomGameId } from "@/lib/realtime/socket.types";

/**
 * What each friend-room mode allows. Mirrors the backend map (backend-node
 * src/modules/lobbies/lobby-modes.ts); the server stays authoritative, this only
 * decides what the room screen offers.
 */
export interface LobbyModeCapabilities {
  /** Members the room may hold (possession grows past 2 and becomes party quiz). */
  capacity: number;
  /** Members who can play it: a mode is switchable only while the room fits. */
  playable: number;
  guestAllowed: boolean;
  /** Member counts a host start accepts; null = no Start button (ranked sim drafts on ready). */
  hostStart: { min: number; max: number } | null;
  needsCategories: boolean;
  promotesToPartyQuiz: boolean;
}

export const LOBBY_MODES: Readonly<Record<LobbyGameMode, LobbyModeCapabilities>> = {
  friendly_possession: { capacity: 6, playable: 2, guestAllowed: false, hostStart: { min: 2, max: 2 }, needsCategories: true, promotesToPartyQuiz: true },
  friendly_party_quiz: { capacity: 6, playable: 6, guestAllowed: false, hostStart: { min: 2, max: 6 }, needsCategories: true, promotesToPartyQuiz: true },
  football_grid: { capacity: 2, playable: 2, guestAllowed: true, hostStart: { min: 2, max: 2 }, needsCategories: false, promotesToPartyQuiz: false },
  auction: { capacity: 3, playable: 3, guestAllowed: true, hostStart: { min: 1, max: 3 }, needsCategories: false, promotesToPartyQuiz: false },
  ranked_sim: { capacity: 6, playable: 2, guestAllowed: true, hostStart: null, needsCategories: false, promotesToPartyQuiz: true },
  duel: { capacity: 2, playable: 2, guestAllowed: true, hostStart: { min: 2, max: 2 }, needsCategories: false, promotesToPartyQuiz: false },
  room_game: { capacity: 8, playable: 8, guestAllowed: true, hostStart: { min: 2, max: 8 }, needsCategories: false, promotesToPartyQuiz: false },
};

export const ROOM_GAMES: readonly RoomGameId[] = ["aproximado", "shared_player", "name_chain", "tenable", "football_race", "codenames", "dato_falso", "conexiones", "darts501", "draft", "zone_match", "countdown", "career_path"];

/** Seats of a room game without its own cap (the room mode holds eight; only Football Codenames uses them). */
const ROOM_GAME_DEFAULT_SEATS = 6;
/** Room games with their own seat cap (mirrors the backend's ROOM_GAME_MAX_SEATS). */
const ROOM_GAME_MAX_SEATS: Partial<Record<RoomGameId, number>> = { football_race: 4, codenames: 8, conexiones: 2, zone_match: 2, countdown: 2, career_path: 2 };

/**
 * How many people a friendly auction room seats and starts with. The server decides: the legacy auction is three
 * seats (bots fill the empty ones, so one person may start); Auction 2.0 is the room itself, two to ten people.
 * `LOBBY_MODES.auction` holds the legacy numbers; a screen that knows better passes what the server said.
 */
export interface AuctionRoomSize { min: number; max: number }
export const LEGACY_AUCTION_ROOM: AuctionRoomSize = { min: 1, max: 3 };

/**
 * The auction room's size from what `GET /auction/friendly-options` answered (null while it is not known). A room
 * that already holds more than the legacy three can only be an Auction 2.0 room, whatever the answer was.
 */
export function auctionRoomSize(
  options: { enabled: boolean; maxPlayers: number } | null | undefined,
  memberCount = 0,
): AuctionRoomSize {
  if (options?.enabled && options.maxPlayers >= 2) return { min: 2, max: options.maxPlayers };
  if (!options && memberCount > LEGACY_AUCTION_ROOM.max) return { min: 2, max: Math.max(10, memberCount) };
  return LEGACY_AUCTION_ROOM;
}

/** Members a mode choice can play: a room game may seat fewer than its mode, an auction room as many as the server says. */
export function choicePlayable(choice: { gameMode: LobbyGameMode; roomGame?: RoomGameId | null }, auction?: AuctionRoomSize | null): number {
  if (choice.gameMode === "auction" && auction) return auction.max;
  const playable = LOBBY_MODES[choice.gameMode].playable;
  if (choice.gameMode !== "room_game") return playable;
  return Math.min(playable, ROOM_GAME_MAX_SEATS[choice.roomGame ?? ROOM_GAMES[0]] ?? ROOM_GAME_DEFAULT_SEATS);
}

/** Tab label, panel title and description of each room game. */
export const ROOM_GAME_LABEL_KEYS: Readonly<Record<RoomGameId, { tab: MessageKey; title: MessageKey; description: MessageKey }>> = {
  aproximado: { tab: "friend.roomTabAproximado", title: "friend.roomAproximado", description: "friend.roomGameDescription" },
  shared_player: { tab: "friend.roomTabSharedPlayer", title: "friend.roomSharedPlayer", description: "friend.roomSharedPlayerDescription" },
  name_chain: { tab: "friend.roomTabNameChain", title: "friend.roomNameChain", description: "friend.roomNameChainDescription" },
  tenable: { tab: "friend.roomTabTenable", title: "friend.roomTenable", description: "friend.roomTenableDescription" },
  football_race: { tab: "friend.roomTabFootballRace", title: "friend.roomFootballRace", description: "friend.roomFootballRaceDescription" },
  codenames: { tab: "friend.roomTabCodenames", title: "friend.roomCodenames", description: "friend.roomCodenamesDescription" },
  dato_falso: { tab: "friend.roomTabDatoFalso", title: "friend.roomDatoFalso", description: "friend.roomDatoFalsoDescription" },
  conexiones: { tab: "friend.roomTabConexiones", title: "friend.roomConexiones", description: "friend.roomConexionesDescription" },
  darts501: { tab: "friend.roomTabDarts501", title: "friend.roomDarts501", description: "friend.roomDarts501Description" },
  draft: { tab: "friend.roomTabDraft", title: "friend.roomDraft", description: "friend.roomDraftDescription" },
  countdown: { tab: "friend.roomTabCountdown", title: "friend.roomCountdown", description: "friend.roomCountdownDescription" },
  career_path: { tab: "friend.roomTabCareerPath", title: "friend.roomCareerPath", description: "friend.roomCareerPathDescription" },
  zone_match: { tab: "playSeason3.quizMatch", title: "playSeason3.quizMatch", description: "friend.roomZoneMatchDescription" },
};

/** Labels of a room game, or null for one this build does not know (a lobby set up by a newer client). */
export const roomGameLabels = (game: string | null | undefined) =>
  game && Object.hasOwn(ROOM_GAME_LABEL_KEYS, game) ? ROOM_GAME_LABEL_KEYS[game as RoomGameId] : null;

export function isRoomGameEnabled(value: unknown, enabled: readonly RoomGameId[] = ROOM_GAMES_ENABLED): value is RoomGameId {
  return ROOM_GAMES.includes(value as RoomGameId) && enabled.includes(value as RoomGameId);
}

export const DUEL_GAMES: readonly DuelGameId[] = ["buscaminas", "pistas", "ultimo", "minuto"];

/** "Buscaminas futbolero · duelo" / "Pistas futboleras · duelo" / "Último en pie futbolero · duelo". */
export const DUEL_GAME_LABEL_KEYS: Readonly<Record<DuelGameId, MessageKey>> = {
  buscaminas: "friend.duelBuscaminas",
  pistas: "friend.duelPistas",
  ultimo: "friend.duelUltimo",
  minuto: "friend.duelMinuto",
};

export function lobbyModeCapabilities(mode: LobbyGameMode | null | undefined): LobbyModeCapabilities {
  return (mode && LOBBY_MODES[mode]) || LOBBY_MODES.friendly_possession;
}

export function isDuelGameId(value: unknown): value is DuelGameId {
  return DUEL_GAMES.includes(value as DuelGameId);
}

export function isDuelGameEnabled(value: unknown, enabled: readonly DuelGameId[] = DUEL_GAMES_ENABLED): value is DuelGameId {
  return isDuelGameId(value) && enabled.includes(value);
}

export function canHostStart(mode: LobbyGameMode | null | undefined, memberCount: number, roomGame?: RoomGameId | null, auction?: AuctionRoomSize | null): boolean {
  if (mode === "auction" && auction) return memberCount >= auction.min && memberCount <= auction.max;
  const shape = lobbyModeCapabilities(mode).hostStart;
  const max = mode === "room_game" ? Math.min(shape?.max ?? 0, choicePlayable({ gameMode: mode, roomGame })) : shape?.max ?? 0;
  return shape !== null && memberCount >= shape.min && memberCount <= max;
}

/** One entry of the room's mode picker: a duel is one choice per game, and so is a room game. */
export type LobbyModeChoice = { gameMode: LobbyGameMode; duelGame: DuelGameId | null; roomGame?: RoomGameId | null };

export function modeChoiceKey(choice: LobbyModeChoice): string {
  if (choice.gameMode === "duel") return `duel:${choice.duelGame}`;
  // A room that names no game (an older server) is the first room game.
  return choice.gameMode === "room_game" ? `room_game:${choice.roomGame ?? ROOM_GAMES[0]}` : choice.gameMode;
}

/** The key of the game a lobby's stored settings name: what its mode picker marks as selected. */
export function settingsChoiceKey(settings: { gameMode: LobbyGameMode; duelGame?: DuelGameId | null; roomGame?: RoomGameId | null } | null | undefined): string {
  const gameMode = settings?.gameMode ?? "friendly_possession";
  return modeChoiceKey({
    gameMode,
    duelGame: gameMode === "duel" ? settings?.duelGame ?? null : null,
    roomGame: gameMode === "room_game" ? settings?.roomGame ?? null : null,
  });
}

/** Generic friend rooms start in Kick Off when that game is offered. Explicit game links take precedence. */
export function defaultFriendGame() {
  return isRoomGameEnabled("zone_match") ? { gameMode: "room_game", roomGame: "zone_match" } as const : {};
}

/** Localized names shared by live presence and public room cards. */
export const gameNames: Record<string, MessageKey> = {
  friendly_possession: "playSeason3.quizMatch",
  friendly_party_quiz: "friend.partyQuiz",
  football_grid: "friend.footballGrid",
  auction: "friend.auction",
  ranked_sim: "playSeason3.ranked",
  ...DUEL_GAME_LABEL_KEYS,
  ...Object.fromEntries(Object.entries(ROOM_GAME_LABEL_KEYS).map(([id, labels]) => [id, labels.title])),
};
