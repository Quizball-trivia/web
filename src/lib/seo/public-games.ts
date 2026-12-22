import type { Locale } from "@/lib/i18n/locale";
import { GAME_PAGES, type GamePageCopy } from "./game-pages";
import * as links from "./public-game-links";
import type { PublicGameGroup, PublicGameLink } from "./public-game-links";

/**
 * The public games with their page texts, for the server-rendered marketing pages. Client code and the middleware use
 * public-game-links.ts: importing this file there would send every page text, in every language, to the browser.
 */
export {
  campaignLocaleOf, cardHref, dailyCollectionPath, engineEmitsEvents, FULL_GAME_DEMO_SLUGS, guestCardHref, isFullGameDemo,
  isPublishedIn, PUBLIC_GAME_META, publicGamePath, publicPagePathFor, publishedLocalesOf, quizHubHref, SIGN_IN_PATH,
} from "./public-game-links";
export type { CardDestination, GuestStrategy, PublicGameGroup, PublicGameLink, PublicGameMeta } from "./public-game-links";

export interface PublicGame extends PublicGameLink {
  copy: Record<Locale, GamePageCopy>;
}

const COPY_BY_SLUG = new Map(GAME_PAGES.map((entry) => [entry.slug, entry.copy]));

/** Every manifest entry joined with its copy. A missing copy entry is a build error, not a silent drop. */
export const PUBLIC_GAMES: PublicGame[] = links.PUBLIC_GAMES.map((game) => {
  const copy = COPY_BY_SLUG.get(game.slug);
  if (!copy) throw new Error(`public-games: no copy for "${game.slug}" in game-pages.ts`);
  return { ...game, copy };
});

const BY_SLUG = new Map(PUBLIC_GAMES.map((game) => [game.slug, game]));
const withCopy = (game: PublicGameLink | null): PublicGame | null => (game ? BY_SLUG.get(game.slug) ?? null : null);
const allWithCopy = (games: PublicGameLink[]): PublicGame[] => games.map((game) => BY_SLUG.get(game.slug)!);

/** Modes with indexable pages in every locale. */
export const PUBLISHED_PUBLIC_GAMES = PUBLIC_GAMES.filter((game) => game.page);

export const findPublicGameBySlug = (slug: string): PublicGame | null => withCopy(links.findPublicGameBySlug(slug));
export const findPublicGameByModeId = (modeId: string): PublicGame | null => withCopy(links.findPublicGameByModeId(modeId));
export const findPublicGameForCard = (card: { slug: string; dailyType?: string | null }): PublicGame | null => withCopy(links.findPublicGameForCard(card));
/** Resolves a localized URL (folder must match the locale) to a PUBLISHED game, else null → 404. */
export const findPublishedGame = (locale: Locale, folder: string, slug: string): PublicGame | null => withCopy(links.findPublishedGame(locale, folder, slug));
export const homepageCards = (group: PublicGameGroup): PublicGame[] => allWithCopy(links.homepageCards(group));
export const relatedPublishedGames = (game: PublicGameLink): PublicGame[] => allWithCopy(links.relatedPublishedGames(game));
