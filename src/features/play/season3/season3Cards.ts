import { findDemoMode, modeText, type DemoModeCard } from "@/features/demos/demoModes";
import { modeSearchTexts } from "@/features/play/playCards";
import type { GameTexts } from "@/features/demos/texts/types";
import { kindOf, type GameKind } from "./gameKinds";

/** The online modes the Play screen opens through their own dialogs (see usePlayModeFlows). */
export type OnlineModeId = "ranked" | "friendly" | "grid" | "auction" | "codenames";

export const ONLINE_MODE_SLUG: Record<OnlineModeId, string> = {
  ranked: "match",
  friendly: "friendly",
  grid: "mini-football-grid",
  auction: "auction",
  codenames: "football-codenames",
};

export interface OnlineCardInput {
  id: OnlineModeId;
  title: string;
  description: string;
}

/** Season 3 games with a page of their own instead of a catalog mode or an online dialog (Football Treble, Football Chess). */
export interface PageCardInput {
  slug: string;
  title: string;
  description: string;
  href: string;
  /** Not playable yet: the page is a preview and the card says "Soon". */
  soon?: boolean;
}

export interface Season3Card {
  slug: string;
  kind: GameKind;
  title: string;
  description: string;
  isNew: boolean;
  group: "online" | "daily" | "coins" | "page";
  /** Catalog cards: the mode they link to. */
  mode?: DemoModeCard;
  /** Online cards: the dialog they open. */
  online?: OnlineModeId;
  /** Page cards: the game's own page. */
  href?: string;
  /** Page cards: a preview of a game still to come. */
  soon?: boolean;
  /** Today's daily of this game is done (members only). */
  dailyDone: boolean;
  /** Coins today's daily still pays; null when unknown, done or not a daily with a reward. */
  dailyCoins: number | null;
  searchTexts: string[];
}

export interface BuildCardsInput {
  online: OnlineCardInput[];
  /** Season 3 page cards; they follow the online cards. */
  pages?: PageCardInput[];
  dailyModes: DemoModeCard[];
  coinModes: DemoModeCard[];
  newSlugs: readonly string[];
  /** The games' texts in the language on screen (useGameTexts). */
  texts?: GameTexts;
  isDailyCompleted: (mode: DemoModeCard) => boolean;
  /** The reward of a daily type, from the member's daily list; undefined for guests or before it loads. */
  coinRewardFor: (mode: DemoModeCard) => number | undefined;
}

/**
 * Every card on the Season 3 Play page, in page order: the online modes first, then the page cards, then the daily
 * games and the coin games in the server's order. A game that is both (Codenames) appears once, as its online card.
 */
export function buildSeason3Cards({ online, pages = [], dailyModes, coinModes, newSlugs, texts, isDailyCompleted, coinRewardFor }: BuildCardsInput): Season3Card[] {
  const codenames = findDemoMode(ONLINE_MODE_SLUG.codenames);
  const onlineCards: Season3Card[] = online.map((entry) => {
    const slug = ONLINE_MODE_SLUG[entry.id];
    return {
      slug,
      kind: kindOf(slug),
      title: entry.title,
      description: entry.description,
      isNew: newSlugs.includes(slug),
      group: "online",
      online: entry.id,
      // Codenames' daily board is its card's only daily; Tic Tac Toe's card is the live match, its daily has its own page.
      dailyDone: entry.id === "codenames" && codenames !== undefined && isDailyCompleted(codenames),
      dailyCoins: null,
      searchTexts: [entry.title, entry.description, slug],
    };
  });
  const pageCards: Season3Card[] = pages.map((entry) => ({
    slug: entry.slug,
    kind: kindOf(entry.slug),
    title: entry.title,
    description: entry.description,
    isNew: !entry.soon,
    group: "page",
    href: entry.href,
    soon: entry.soon ?? false,
    dailyDone: false,
    dailyCoins: null,
    searchTexts: [entry.title, entry.description, entry.slug],
  }));
  const taken = new Set([...onlineCards, ...pageCards].map((card) => card.slug));
  const catalogCard = (group: "daily" | "coins") => (mode: DemoModeCard): Season3Card => {
    const dailyDone = isDailyCompleted(mode);
    const reward = mode.dailyType ? coinRewardFor(mode) : undefined;
    return {
      slug: mode.slug,
      kind: kindOf(mode.slug),
      ...modeText(mode, texts),
      isNew: newSlugs.includes(mode.slug),
      group,
      mode,
      dailyDone,
      dailyCoins: !dailyDone && reward && reward > 0 ? reward : null,
      searchTexts: modeSearchTexts(mode, texts),
    };
  };
  const fresh = (mode: DemoModeCard) => !taken.has(mode.slug);
  return [
    ...onlineCards,
    ...pageCards,
    ...dailyModes.filter(fresh).map(catalogCard("daily")),
    ...coinModes.filter(fresh).map(catalogCard("coins")),
  ];
}

/** Coins still to earn from today's dailies; null when no reward is known (guests, list not loaded). */
export function coinsLeftToday(cards: Season3Card[]): number | null {
  const rewards = cards.map((card) => card.dailyCoins).filter((coins): coins is number => coins != null);
  return rewards.length ? rewards.reduce((sum, coins) => sum + coins, 0) : null;
}
