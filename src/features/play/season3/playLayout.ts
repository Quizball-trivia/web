import { DAILY_RUN_SLUGS } from "@/features/play/playCards";
import { isSolo, playsWithFriends } from "./gameKinds";
import type { Season3Card } from "./season3Cards";

/** The main ranked games, in the order of the Play page's first row (owner 12-14). */
export const RANKED_SLUGS: readonly string[] = ["match", "auction", "mini-football-grid"];
/** The one daily challenge the Play page puts forward, next to the streak. */
export const DAILY_CHALLENGE_SLUG = "sky-shot";
/** The library opens with these, in this order; every other game follows in the order it already had. */
export const LIBRARY_FIRST_SLUGS: readonly string[] = ["football-draft", "football-darts-501"];

export interface PlayLayout {
  ranked: Season3Card[];
  /** Null when the daily challenge game is not on the page (flagged off or cut). */
  daily: Season3Card | null;
  library: Season3Card[];
}

/** Splits the page's cards into its three blocks. A card is in exactly one of them. */
export function layoutPlayCards(cards: readonly Season3Card[]): PlayLayout {
  const bySlug = (slug: string) => cards.find((card) => card.slug === slug);
  const present = (card: Season3Card | undefined): card is Season3Card => Boolean(card);
  const ranked = RANKED_SLUGS.map(bySlug).filter(present);
  const daily = bySlug(DAILY_CHALLENGE_SLUG) ?? null;
  const placed = new Set([...ranked.map((card) => card.slug), ...(daily ? [daily.slug] : [])]);
  const first = LIBRARY_FIRST_SLUGS.map(bySlug).filter(present).filter((card) => !placed.has(card.slug));
  const firstSlugs = new Set(first.map((card) => card.slug));
  const rest = cards.filter((card) => !placed.has(card.slug) && !firstSlugs.has(card.slug));
  return { ranked, daily, library: [...first, ...rest] };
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
