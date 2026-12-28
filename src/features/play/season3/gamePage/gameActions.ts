import { onlineGameBySlug, onlineQueuePath } from "@/features/online-kit/onlineGames";
import { leaderboardGame, type LeaderboardMode } from "@/features/leaderboard/boards";
import { hrefFor } from "@/features/play/playCards";
import { DUEL_GAMES_ENABLED, RANKED_V2_ENABLED, ROOM_GAMES_ENABLED, ZONE_BOT_ENABLED } from "@/lib/config";
import { isDuelGameEnabled, isRoomGameEnabled } from "@/lib/lobby/lobbyModes";
import type { DuelGameId, RoomGameId } from "@/lib/realtime/socket.types";
import type { Season3Card } from "../season3Cards";

/** The ways into a game from its page, in the order they show: online, with friends, then today's daily or a solo game. */
export type GameActionKind = "zone" | "online" | "friends" | "daily" | "play";

export interface GameAction {
  kind: GameActionKind;
  href: string;
  /** Today's daily is done: the button shows "Done today" and does nothing. */
  done?: boolean;
}

/** Where Quiz Match starts for a member: the queue under the Ranked 2.0 flags (as /ranked2), else the Play page's ranked flow. */
const QUIZ_MATCH_HREF = RANKED_V2_ENABLED && ZONE_BOT_ENABLED ? "/ranked2" : "/play?mode=ranked";

/** Where a member's search starts for each ranked game. */
export const ONLINE_HREF: Readonly<Record<string, string>> = {
  match: QUIZ_MATCH_HREF,
  "mini-football-grid": "/tic-tac-toe?source=matchmaking&pack=european",
  auction: "/auction",
};

/** The duel id of a daily mini-game whose friend duel is on (buscaminas, pistas, ultimo, minuto). */
const DUEL_ID: Record<string, string> = { buscaminas: "buscaminas", pistas: "pistas", ultimo: "ultimo", minuto: "minuto" };

export interface GameActionContext {
  /** Slugs whose ranked online queue is open now (useOpenOnlineSlugs). */
  openOnline: ReadonlySet<string>;
  roomGames?: readonly RoomGameId[];
  duelGames?: readonly DuelGameId[];
}

/**
 * What a member can do with one game, the same destinations as the Play page's dialogs: Quiz Match's queue and friend
 * hub, Tic Tac Toe and Auction's matchmaking and private rooms, the online kit's queue and room, a daily's own route.
 */
export function gameActions(card: Season3Card, { openOnline, roomGames = ROOM_GAMES_ENABLED, duelGames = DUEL_GAMES_ENABLED }: GameActionContext): GameAction[] {
  const actions: GameAction[] = [];
  const kit = onlineGameBySlug(card.slug);
  const add = (kind: GameActionKind, href: string | null | undefined, done = false) => {
    if (href && !actions.some((action) => action.kind === kind)) actions.push(done ? { kind, href, done } : { kind, href });
  };

  switch (card.online) {
    case "ranked":
      add("online", ONLINE_HREF.match);
      if (ZONE_BOT_ENABLED && process.env.NEXT_PUBLIC_NATIVE_ZONE_QUEUE === "1") add("zone", "/ranked2");
      add("friends", isRoomGameEnabled("zone_match", roomGames) ? "/friend/room/new?room=zone_match" : "/play/friend");
      break;
    case "grid":
      add("online", ONLINE_HREF["mini-football-grid"]);
      add("friends", "/friend/room/new?game=football_grid");
      add("play", "/daily-grid");
      break;
    case "auction":
      add("online", ONLINE_HREF.auction);
      add("friends", "/friend/room/new?game=auction");
      break;
    case "codenames":
      add("friends", isRoomGameEnabled("codenames", roomGames) ? "/friend/room/new?room=codenames" : null);
      // Always a link: the Codenames screen also holds its practice modes and the day's result (the card shows Daily done).
      add("play", "/codenames");
      break;
  }

  if (kit) {
    if (openOnline.has(kit.slug) || (kit.table && isRoomGameEnabled(kit.id, roomGames))) add("online", onlineQueuePath(kit));
    if (isRoomGameEnabled(kit.id, roomGames)) add("friends", `/friend/room/new?room=${kit.id}`);
  }
  const duel = DUEL_ID[kit?.id ?? card.slug];
  if (duel && isDuelGameEnabled(duel, duelGames)) add("friends", `/friend/room/new?duel=${duel}`);

  // A table game (Football Treble) is online or with friends only: its page is no third way to play.
  if (card.href && !kit?.table) add("play", card.href);
  if (card.mode) add(card.slug === "sky-shot" ? "daily" : "play", hrefFor(card.mode), card.dailyDone);
  return actions;
}

/** The game's table on the leaderboard, if it has one now (a rank-layer table only while its queue is open). */
export function gameBoard(slug: string, openOnline: ReadonlySet<string>): LeaderboardMode | null {
  const game = leaderboardGame(slug);
  if (!game?.board) return null;
  return !game.rankKey || openOnline.has(game.slug) ? game.board : null;
}

export const gamePagePath = (slug: string) => `/play/game/${encodeURIComponent(slug)}`;
