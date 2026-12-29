import { onlineGameBySlug } from "@/features/online-kit/onlineGames";
import { playPopularityKey, type PlayOrder } from "../playCatalog";
import { DAILY_RUN_SLUGS } from "@/features/play/playCards";
import { isSolo, playsWithFriends } from "./gameKinds";
import type { Season3Card } from "./season3Cards";

/** The main ranked games, in the order of the Play page's first row. */
export const RANKED_SLUGS: readonly string[] = ["match", "auction", "mini-football-grid", "tenable", "sky-shot", "football-darts-501"];
/** Draft lives in Daily, while Sky Shot also has a shortcut there. */
const DAILY_CHALLENGE_SLUG = "football-draft";
/** "All games" opens with these, in this order; every other game follows in the order it already had. */
export const GAMES_FIRST_SLUGS: readonly string[] = ["football-treble", "football-chess", "shared-player", "daily-statSniper"];
/** The friends room has its own section (one card that opens the room), so its mode card is not listed again. */
export const FRIENDLY_SLUG = "friendly";

/**
 * The Play page's blocks, top to bottom: ranked, friendly (a single card, not a list, so it has no
 * block here), all games, daily challenge, other games.
 */
export interface PlayLayout {
  ranked: Season3Card[];
  /** The full games that are not ranked. */
  games: Season3Card[];
  /** The daily challenge (Football Draft) first, then the other daily challenges. */
  daily: Season3Card[];
  /** The small ones: the coin mini-games and one-screen minis. */
  other: Season3Card[];
}

/** Keep the curated order for equal counts and when popularity is unavailable. */
export function orderPlayList<T extends { slug: string }>(cards: readonly T[], favourites: readonly string[], weeklyPlayers: PlayOrder["weeklyPlayers"]) {
  const pinned = new Set(favourites);
  const reach = (card: T) => weeklyPlayers?.[playPopularityKey(card.slug)] ?? 0;
  return [...cards].sort((a, b) =>
    Number(pinned.has(b.slug)) - Number(pinned.has(a.slug)) || reach(b) - reach(a),
  );
}

/** Share the Sky Shot card without duplicating it in search or the library. */
export function featuredDailies(layout: PlayLayout): Season3Card[] {
  return [
    layout.ranked.find((card) => card.slug === "sky-shot"),
    layout.daily.find((card) => card.slug === DAILY_CHALLENGE_SLUG),
  ].filter((card): card is Season3Card => Boolean(card));
}

/** A daily challenge: Football Draft, or a game of a daily challenge type (one a day, the same for everyone). */
function isDailyChallenge(card: Season3Card): boolean {
  return card.slug === DAILY_CHALLENGE_SLUG || Boolean(card.mode?.dailyType);
}

/** A small game: played for coins, or a one-screen mini. */
function isMiniGame(card: Season3Card): boolean {
  return card.group === "coins" || card.slug.startsWith("mini-") || card.slug.startsWith("lab-");
}

/** Splits the page's cards into its blocks. A card is in exactly one of them (the friends room's mode card in none). */
export function layoutPlayCards(cards: readonly Season3Card[]): PlayLayout {
  const bySlug = (slug: string) => cards.find((card) => card.slug === slug);
  const present = (card: Season3Card | undefined): card is Season3Card => Boolean(card);
  const ranked = RANKED_SLUGS.map(bySlug).filter(present);
  const placed = new Set([...ranked.map((card) => card.slug), FRIENDLY_SLUG]);
  const open = cards.filter((card) => !placed.has(card.slug));
  const first = GAMES_FIRST_SLUGS.map((slug) => open.find((card) => card.slug === slug)).filter(present);
  const remaining = open.filter((card) => !first.includes(card));
  const challenge = remaining.filter((card) => card.slug === DAILY_CHALLENGE_SLUG);
  const daily = [...challenge, ...remaining.filter((card) => isDailyChallenge(card) && card.slug !== DAILY_CHALLENGE_SLUG)];
  const other = remaining.filter((card) => !isDailyChallenge(card) && isMiniGame(card));
  const main = remaining.filter((card) => !isDailyChallenge(card) && !isMiniGame(card));
  const games = [...first, ...main];
  return { ranked, games, daily, other };
}

/** How a game can be played, shown as badges on its card. */
export type CardBadge = "online" | "friends" | "solo" | "daily";

/**
 * A card's badges, in display order. `onlineSlugs`: the games whose ranked queue is open now (members only), on top
 * of the online modes that always match you with an opponent.
 */
export function cardBadges(card: Season3Card, onlineSlugs?: ReadonlySet<string>): CardBadge[] {
  if (card.soon) return [];
  const badges: CardBadge[] = [];
  // A table game (Football Treble) is always open online: it has no ranked queue to wait for.
  if (card.group === "online" || onlineSlugs?.has(card.slug) || onlineGameBySlug(card.slug)?.table) badges.push("online");
  if (playsWithFriends(card.slug)) badges.push("friends");
  if (isSolo(card.slug) || card.slug === "sky-shot") badges.push("solo");
  // A daily: a daily challenge type, or a game kept as one run per member and day.
  if (card.mode?.dailyType || DAILY_RUN_SLUGS.has(card.slug) || card.slug === "sky-shot" || card.slug === "mini-guess-the-goal") badges.push("daily");
  return badges;
}
