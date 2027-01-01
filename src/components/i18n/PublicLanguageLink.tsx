import { isLocale, type Locale } from "@/lib/i18n/locale";
import { decodeLocalizedPath, swapCampaignLocalePath } from "@/features/campaign-quiz/campaignQuiz.routes";
import { DAILY_COLLECTION_SLUG, PUBLIC_GAMES_FOLDER, dailyCollectionPath, gamePagePath, gamePageSlug, isSeoPageLocale } from "@/lib/seo/game-page-routes";
import { BROWSER_TOYS } from "@/lib/seo/browser-toys";
import { PUBLIC_GAMES, isPublishedIn } from "@/lib/seo/public-game-links";

// Swap the leading /:locale segment of the current path with the target locale.
function swapLocale(pathname: string, target: Locale): string {
  // Quiz pages offer a language in their switcher only when the quiz has that edition.
  const campaignPath = swapCampaignLocalePath(pathname, target);
  if (campaignPath) return campaignPath;
  const segments = decodeLocalizedPath(pathname).split("/").filter(Boolean);
  // A small game exists in its own language only: elsewhere, that language's games.
  if (BROWSER_TOYS.some((toy) => toy.path === `/${segments.join("/")}` && toy.locale !== target)) return `/${target}`;
  // Public game pages have translated folders and slugs (/es/juegos-de-futbol/subasta).
  if (segments.length === 3 && isLocale(segments[0])) {
    const source = segments[0];
    if (segments[1] === PUBLIC_GAMES_FOLDER[source]) {
      if (segments[2] === DAILY_COLLECTION_SLUG[source]) return isSeoPageLocale(target) ? dailyCollectionPath(target) : `/${target}`;
      const game = PUBLIC_GAMES.find((entry) => gamePageSlug(entry, source) === segments[2]);
      if (game) return isPublishedIn(game, target) ? gamePagePath(game, target) : `/${target}`;
    }
  }
  if (segments.length === 0 || !isLocale(segments[0])) {
    return `/${target}`;
  }
  segments[0] = target;
  return `/${segments.join("/")}`;
}

/** The same page in another language. Loaded with the menu, because it needs the full catalogue of pages. */
export function publicLanguageHref(pathname: string, queryString: string, code: Locale): string {
  const path = swapLocale(pathname, code);
  return queryString ? `${path}?${queryString}` : path;
}
