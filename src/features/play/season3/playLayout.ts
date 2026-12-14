import { DAILY_RUN_SLUGS } from "@/features/play/playCards";
import { isSolo, playsWithFriends } from "./gameKinds";
import type { Season3Card } from "./season3Cards";

/** The main ranked games, in the order of the Play page's first row (owner 12-14). */
export const RANKED_SLUGS: readonly string[] = ["match", "auction", "mini-football-grid"];
/** The one daily challenge the Play page puts forward, next to the streak. */
export const DAILY_CHALLENGE_SLUG = "sky-shot";
/** "All games" opens with these, in this order; every other game follows in the order it already had. */
export const GAMES_FIRST_SLUGS: readonly string[] = ["football-draft", "football-darts-501"];
/** The friends room has its own section (one card that opens the room), so its mode card is not listed again. */
export const FRIENDLY_SLUG = "friendly";

/**
 * The Play page's blocks, top to bottom (owner 12-14): ranked, friendly (a single card, not a list, so it has no
 * block here), all games, daily challenge, other games.
 */
export interface PlayLayout {
  ranked: Season3Card[];
  /** The full games that are not ranked. */
  games: Season3Card[];
  /** The daily challenge (Sky Shot) first, then the other daily challenges. */
  daily: Season3Card[];
  /** The small ones: the coin mini-games and one-screen minis. */
  other: Season3Card[];
}

/** A daily challenge: Sky Shot, or a game of a daily challenge type (one a day, the same for everyone). */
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
  const challenge = open.filter((card) => card.slug === DAILY_CHALLENGE_SLUG);
  const daily = [...challenge, ...open.filter((card) => isDailyChallenge(card) && card.slug !== DAILY_CHALLENGE_SLUG)];
  const other = open.filter((card) => !isDailyChallenge(card) && isMiniGame(card));
  const main = open.filter((card) => !isDailyChallenge(card) && !isMiniGame(card));
  const first = GAMES_FIRST_SLUGS.map((slug) => main.find((card) => card.slug === slug)).filter(present);
  const games = [...first, ...main.filter((card) => !first.includes(card))];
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
  if (card.group === "online" || onlineSlugs?.has(card.slug)) badges.push("online");
  if (playsWithFriends(card.slug)) badges.push("friends");
  if (isSolo(card.slug) || card.slug === DAILY_CHALLENGE_SLUG) badges.push("solo");
  // A daily: a daily challenge type, or a game kept as one run per member and day.
  if (card.mode?.dailyType || DAILY_RUN_SLUGS.has(card.slug) || card.slug === DAILY_CHALLENGE_SLUG) badges.push("daily");
  return badges;
}
