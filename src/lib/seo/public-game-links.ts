import type { Locale } from "@/lib/i18n/locale";
import { campaignHubPath, campaignPublicSlug, type CampaignQuizLocale } from "@/features/campaign-quiz/campaignQuiz.routes";
import { FOOTBALL_CHESS_PAGE_INDEX, LIVE_GAME_PAGE_INDEX, SEASON3_GAME_PAGE_INDEX } from "./game-page-index.generated";
import { LOCALIZED_SLUGS, dailyCollectionPath, gamePagePath, isSeoPageLocale, type GamePageLink, type SeoPageLocale } from "./game-page-routes";
import { FOOTBALL_CHESS_ENABLED, SEASON_3_ENABLED } from "@/lib/config";
export { engineEmitsEvents, FULL_GAME_DEMO_SLUGS, isFullGameDemo, SIGN_IN_PATH } from "./public-game-runtime";

/**
 * Release manifest for the public games catalogue (homepage + game pages).
 * Copy lives in game-pages.ts; this file answers "does it have a page, how does
 * a guest play it, which engine runs inline, where does its card go". One
 * publication predicate (`page`) drives routes, metadata, sitemap, hreflang,
 * the language switcher and related links; everything else is a 404.
 */
export type GuestStrategy =
  /** The mode's client engine runs inline as a practice round: no account, no wallet, sample content. */
  | "demo"
  /** No guest engine yet: the card/page says "Account required" and opens the app sign-in. */
  | "app"
  /** Guests play the real game from the page: a live queue on a guest session, or a local match against the computer. */
  | "live";

export type PublicGameGroup = "multiplayer" | "daily" | "coins" | "solo" | "competitive";

/** Where a homepage card sends the visitor. */
export type CardDestination =
  | { kind: "page" }
  /** An established campaign-quiz page owns this intent on production (Career Path, Guess the Player). */
  | { kind: "quiz"; sourceSlug: string }
  | { kind: "app"; path: string };

export interface PublicGameMeta {
  /** Stable analytics/manifest id (never translated display text). */
  modeId: string;
  /** Copy key in game-pages.ts. */
  slug: string;
  group: PublicGameGroup;
  guest: GuestStrategy;
  /** Demo-mode slug whose engine runs inline for guests (required for `demo`). */
  demoSlug?: string;
  /** Has public, indexable pages in every locale. */
  page: boolean;
  /** Shown as a homepage card; `false` keeps it out of the catalogue. */
  card: boolean;
  destination: CardDestination;
  related: string[];
  /** Ordering inside its group (lower first). */
  order: number;
  /** Locales whose practice engine is localised; others show it in English with a notice. Daily modes play the real localised set. */
  practiceLocales?: Locale[];
}

const LIVE_GAME_META: PublicGameMeta[] = [
  { modeId: "grid", slug: "football-tic-tac-toe", group: "multiplayer", guest: "demo", demoSlug: "mini-football-grid", page: true, card: true, destination: { kind: "page" }, related: ["auction", "moneyDrop", "cardDetective"], order: 0, practiceLocales: ["en", "ka", "es", "tr", "it", "id", "ar"] },
  { modeId: "auction", slug: "auction", group: "multiplayer", guest: "demo", demoSlug: "auction", page: true, card: true, destination: { kind: "page" }, related: ["grid", "cardDetective", "moneyDrop"], order: 1, practiceLocales: ["en", "ka", "es", "tr", "it", "id", "ar"] },
  // Friendly rooms need a guest identity on the server (phase 3): card only, opens the app.
  { modeId: "friendly", slug: "friendly", group: "multiplayer", guest: "app", page: false, card: true, destination: { kind: "app", path: "/friend" }, related: ["grid", "auction", "moneyDrop"], order: 2 },
  { modeId: "ranked", slug: "ranked", group: "competitive", guest: "demo", demoSlug: "match", page: true, card: true, destination: { kind: "page" }, related: ["grid", "auction"], order: 0 },
  // Established campaign-quiz pages keep these intents; the cards link there.
  { modeId: "clues", slug: "who-am-i", group: "daily", guest: "demo", demoSlug: "daily-clues", page: false, card: true, destination: { kind: "quiz", sourceSlug: "guess-the-player" }, related: [], order: 0 },
  { modeId: "careerPath", slug: "career-path", group: "daily", guest: "demo", demoSlug: "daily-careerPath", page: false, card: true, destination: { kind: "quiz", sourceSlug: "career-path" }, related: [], order: 4 },
  // Full daily game in the browser (no account, progress on the device): its page plays the real board, not a sample.
  { modeId: "buscaminas", slug: "football-minesweeper", group: "daily", guest: "demo", demoSlug: "buscaminas", page: true, card: true, destination: { kind: "page" }, related: ["pistas", "ultimo", "triviaMines", "grid"], order: -1 },
  { modeId: "pistas", slug: "football-clues", group: "daily", guest: "demo", demoSlug: "pistas", page: true, card: true, destination: { kind: "page" }, related: ["buscaminas", "ultimo", "cardDetective", "grid"], order: -0.5 },
  { modeId: "minuto", slug: "guess-the-goal-minute", group: "daily", guest: "demo", demoSlug: "minuto", page: true, card: true, destination: { kind: "page" }, related: ["pistas", "ultimo", "buscaminas", "grid"], order: -0.75 },
  { modeId: "ultimo", slug: "last-answer-standing", group: "daily", guest: "demo", demoSlug: "ultimo", page: true, card: true, destination: { kind: "page" }, related: ["pistas", "buscaminas", "grid"], order: -0.25 },
  // The two word games (2026-10): the page plays the real daily; "play with friends" opens a 2–6 room of the same game.
  { modeId: "sharedPlayer", slug: "played-for-both-clubs", group: "daily", guest: "demo", demoSlug: "shared-player", page: true, card: true, destination: { kind: "page" }, related: ["nameChain", "grid", "pistas"], order: -0.9 },
  { modeId: "tenable", slug: "football-tenable", group: "daily", guest: "demo", demoSlug: "tenable", page: true, card: true, destination: { kind: "page" }, related: ["ultimo", "nameChain", "pistas"], order: -0.95 },
  { modeId: "nameChain", slug: "football-name-chain", group: "daily", guest: "demo", demoSlug: "name-chain", page: true, card: true, destination: { kind: "page" }, related: ["sharedPlayer", "ultimo", "pistas"], order: -0.85 },
  { modeId: "footballRace", slug: "football-horserace", group: "daily", guest: "demo", demoSlug: "football-horserace", page: true, card: true, destination: { kind: "page" }, related: ["nameChain", "sharedPlayer", "minuto"], order: -0.8 },
  { modeId: "codenames", slug: "football-codenames", group: "daily", guest: "demo", demoSlug: "football-codenames", page: true, card: true, destination: { kind: "page" }, related: ["footballRace", "tenable", "nameChain"], order: -0.78 },
  { modeId: "datoFalso", slug: "football-odd-one-out", group: "daily", guest: "demo", demoSlug: "dato-falso-futbolero", page: true, card: true, destination: { kind: "page" }, related: ["codenames", "sharedPlayer", "tenable"], order: -0.76 },
  { modeId: "conexiones", slug: "football-connections", group: "daily", guest: "demo", demoSlug: "conexiones-futboleras", page: true, card: true, destination: { kind: "page" }, related: ["datoFalso", "codenames", "tenable"], order: -0.74 },
  { modeId: "darts501", slug: "football-darts-501", group: "daily", guest: "demo", demoSlug: "football-darts-501", page: true, card: true, destination: { kind: "page" }, related: ["conexiones", "datoFalso", "tenable"], order: -0.72 },
  { modeId: "draft", slug: "football-draft-game", group: "daily", guest: "demo", demoSlug: "football-draft", page: true, card: true, destination: { kind: "page" }, related: ["darts501", "auction", "tenable"], order: -0.7 },
  { modeId: "moneyDrop", slug: "money-drop", group: "daily", guest: "demo", demoSlug: "daily-moneyDrop", page: true, card: true, destination: { kind: "page" }, related: ["trueFalse", "countdown", "highLow"], order: 1 },
  { modeId: "trueFalse", slug: "true-or-false-football", group: "daily", guest: "demo", demoSlug: "daily-trueFalse", page: true, card: true, destination: { kind: "page" }, related: ["moneyDrop", "highLow", "imposter"], order: 2 },
  { modeId: "countdown", slug: "countdown", group: "daily", guest: "demo", demoSlug: "daily-countdown", page: true, card: true, destination: { kind: "page" }, related: ["moneyDrop", "imposter", "cardDetective"], order: 3 },
  { modeId: "highLow", slug: "higher-or-lower", group: "daily", guest: "demo", demoSlug: "daily-highLow", page: true, card: true, destination: { kind: "page" }, related: ["trueFalse", "moneyDrop", "countdown"], order: 5 },
  { modeId: "imposter", slug: "imposter", group: "daily", guest: "demo", demoSlug: "daily-imposter", page: true, card: true, destination: { kind: "page" }, related: ["trueFalse", "countdown", "cardDetective"], order: 6 },
  { modeId: "cardDetective", slug: "card-detective", group: "daily", guest: "demo", demoSlug: "daily-cardDetective", page: true, card: true, destination: { kind: "page" }, related: ["countdown", "imposter", "grid"], order: 7 },
  // Put in Order is inactive on production: no page until it is switched back on.
  { modeId: "footballLogic", slug: "football-logic", group: "daily", guest: "demo", demoSlug: "daily-footballLogic", page: true, card: true, destination: { kind: "page" }, related: ["imposter", "countdown", "cardDetective"], order: 8 },
  { modeId: "missingXi", slug: "missing-xi", group: "daily", guest: "demo", demoSlug: "daily-missingXi", page: true, card: true, destination: { kind: "page" }, related: ["passChain", "cardDetective", "grid"], order: 9 },
  { modeId: "passChain", slug: "pass-chain", group: "daily", guest: "demo", demoSlug: "daily-passChain", page: true, card: true, destination: { kind: "page" }, related: ["missingXi", "grid", "cardDetective"], order: 10 },
  { modeId: "statSniper", slug: "stat-sniper", group: "daily", guest: "demo", demoSlug: "daily-statSniper", page: true, card: true, destination: { kind: "page" }, related: ["highLow", "moneyDrop", "trueFalse"], order: 11 },
  { modeId: "putInOrder", slug: "football-timeline", group: "daily", guest: "demo", demoSlug: "daily-putInOrder", page: false, card: false, destination: { kind: "page" }, related: [], order: 12 },
  // The practice prototype (tactical-board animation, multiple choice) is not the real clip game: no page until it is; card opens the app.
  { modeId: "guessTheGoal", slug: "guess-the-goal", group: "solo", guest: "demo", demoSlug: "guess-the-goal", page: true, card: true, destination: { kind: "page" }, related: ["minuto", "pistas", "cardDetective"], order: 0 },
  { modeId: "triviaMines", slug: "trivia-mines", group: "coins", guest: "demo", demoSlug: "mini-trivia-mines", page: true, card: true, destination: { kind: "page" }, related: ["grid", "moneyDrop", "cardDetective"], order: 0 },
  { modeId: "freeKicks", slug: "free-kicks", group: "coins", guest: "demo", demoSlug: "mini-final-third", page: true, card: true, destination: { kind: "page" }, related: ["roadToGoal", "triviaMines", "squadSpin"], order: 1 },
  { modeId: "roadToGoal", slug: "road-to-goal", group: "coins", guest: "demo", demoSlug: "mini-road-to-goal", page: true, card: true, destination: { kind: "page" }, related: ["freeKicks", "triviaMines", "squadSpin"], order: 2 },
  { modeId: "squadSpin", slug: "squad-spin", group: "coins", guest: "demo", demoSlug: "mini-squad-spin", page: true, card: true, destination: { kind: "page" }, related: ["triviaMines", "freeKicks", "grid"], order: 3 },
];

/**
 * Season 3 games, published only with SEASON_3_ENABLED (their copy joins game-pages.ts behind the same flag). No hub
 * card: the Season 3 Play page has its own cards; these pages are reached from the sitemap, links and related games.
 */
const SEASON3_GAME_META: PublicGameMeta[] = [
  { modeId: "quizMatch", slug: "quiz-match", group: "competitive", guest: "live", demoSlug: "match", page: true, card: true, destination: { kind: "page" }, related: ["treble", "chess", "grid"], order: 1 },
  { modeId: "treble", slug: "football-treble", group: "multiplayer", guest: "live", demoSlug: "football-treble", page: true, card: true, destination: { kind: "page" }, related: ["chess", "quizMatch", "draft"], order: 3 },
  { modeId: "chess", slug: "football-chess", group: "competitive", guest: "live", demoSlug: "football-chess", page: true, card: true, destination: { kind: "page" }, related: ["treble", "quizMatch", "grid"], order: 2 },
];

/**
 * Season 3: a guest's tap on the Quiz Match card opens the Quiz Match page, not the old Ranked 1v1 page (which keeps its
 * own page and links, it just no longer owns the card).
 */
const season3Live = (meta: PublicGameMeta): PublicGameMeta => (meta.modeId === "ranked" ? { ...meta, demoSlug: undefined, card: false } : meta);

export const PUBLIC_GAME_META: PublicGameMeta[] = SEASON_3_ENABLED ? [...LIVE_GAME_META.map(season3Live), ...SEASON3_GAME_META.filter((meta) => FOOTBALL_CHESS_ENABLED || meta.modeId !== "chess")] : LIVE_GAME_META;

/** A game page as links see it: address, title and where it is published, without its texts. */
export interface PublicGameLink extends PublicGameMeta, Omit<GamePageLink, "slug"> {
  title: Record<Locale, string>;
  /** Locales whose page has a written body. */
  written: readonly SeoPageLocale[];
}

const PAGE_INDEX = SEASON_3_ENABLED
  ? [...LIVE_GAME_PAGE_INDEX, ...SEASON3_GAME_PAGE_INDEX, ...(FOOTBALL_CHESS_ENABLED ? FOOTBALL_CHESS_PAGE_INDEX : [])]
  : LIVE_GAME_PAGE_INDEX;
const PAGE_BY_SLUG = new Map(PAGE_INDEX.map((page) => [page.slug, page]));

/** Every manifest entry joined with its page. A missing page is a build error, not a silent drop. */
export const PUBLIC_GAMES: PublicGameLink[] = PUBLIC_GAME_META.map((meta) => {
  const page = PAGE_BY_SLUG.get(meta.slug);
  if (!page) throw new Error(`public-game-links: no page for "${meta.slug}" in game-page-index.generated.ts`);
  return { ...page, ...meta, slugs: LOCALIZED_SLUGS[meta.slug] };
});

const BY_MODE_ID = new Map(PUBLIC_GAMES.map((game) => [game.modeId, game]));

/** Modes with indexable pages in every locale. */
export const PUBLISHED_PUBLIC_GAMES = PUBLIC_GAMES.filter((game) => game.page);

export const findPublicGameBySlug = (slug: string): PublicGameLink | null => PUBLIC_GAMES.find((game) => game.slug === slug) ?? null;

export function findPublicGameByModeId(modeId: string): PublicGameLink | null {
  return BY_MODE_ID.get(modeId) ?? null;
}

const BY_DEMO_SLUG = new Map(PUBLIC_GAMES.filter((game) => game.demoSlug).map((game) => [game.demoSlug as string, game]));

/**
 * The Play screen's cards are keyed by demo slug (daily cards also carry the
 * daily type). Resolves the card to its public game so a signed-out visitor is
 * sent to the public page / owning quiz instead of an account-only route.
 */
export function findPublicGameForCard(card: { slug: string; dailyType?: string | null }): PublicGameLink | null {
  // The Play card of Guess the Goal keeps its old prototype slug; the public page runs the live game.
  return BY_DEMO_SLUG.get(card.slug === "mini-guess-the-goal" ? "guess-the-goal" : card.slug) ?? (card.dailyType ? BY_MODE_ID.get(card.dailyType) ?? null : null);
}

/** Where a signed-out visitor goes from a Play card; null = the card needs an account (sign-in dialog). */
export function guestCardHref(card: { slug: string; dailyType?: string | null }, locale: Locale): string | null {
  const game = findPublicGameForCard(card);
  if (!game || !game.card || game.destination.kind === "app") return null;
  if (game.destination.kind === "page" && !game.page) return null;
  return cardHref(game, locale);
}

export const quizHubHref = (locale: Locale): string => campaignHubPath(campaignLocaleOf(locale));

/** Resolves a localized URL (folder must match the locale) to a PUBLISHED game, else null → 404. */
export function findPublishedGame(locale: Locale, folder: string, slug: string): PublicGameLink | null {
  if (!isSeoPageLocale(locale)) return null;
  const entry = PUBLISHED_PUBLIC_GAMES.find((game) => (game.slugs?.[locale] ?? game.slug) === slug);
  if (!entry || !isPublishedIn(entry, locale)) return null;
  return gamePagePath(entry, locale).split("/")[2] === folder ? entry : null;
}

export function homepageCards(group: PublicGameGroup): PublicGameLink[] {
  return PUBLIC_GAMES.filter((game) => game.card && game.group === group).sort((a, b) => a.order - b.order);
}

export function relatedPublishedGames(game: PublicGameLink): PublicGameLink[] {
  const picked = game.related.map(findPublicGameByModeId).filter((g): g is PublicGameLink => Boolean(g?.page));
  for (const candidate of PUBLISHED_PUBLIC_GAMES) {
    if (picked.length >= 3) break;
    if (candidate.slug !== game.slug && !picked.includes(candidate)) picked.push(candidate);
  }
  return picked.slice(0, 3);
}

/** Where a card links: its page, the established quiz page, or the app. */
/**
 * Campaign quiz pages have an edition in every locale. This cannot know which are open (it runs in client bundles too),
 * so the destination decides: closed ka, tr and fr pages redirect to English (CampaignQuizServerPage). Closed pt and de pages
 * answer 404, so ship those webs after their content is on the target.
 */
export const campaignLocaleOf = (locale: Locale): CampaignQuizLocale => locale;

/** Locales in which this game's public page exists (page flag + a written body). */
export function publishedLocalesOf(game: PublicGameLink): SeoPageLocale[] {
  if (!game.page) return [];
  return [...game.written];
}
export const isPublishedIn = (game: PublicGameLink, locale: Locale): locale is SeoPageLocale =>
  isSeoPageLocale(locale) && publishedLocalesOf(game).includes(locale);

/** The page a card links to: the locale's page when it exists, otherwise the English page. */
export const publicPagePathFor = (game: PublicGameLink, locale: Locale): string => gamePagePath(game, isPublishedIn(game, locale) ? locale : "en");

export function cardHref(game: PublicGameLink, locale: Locale): string {
  switch (game.destination.kind) {
    case "page": return publicPagePathFor(game, locale);
    case "quiz": {
      const quizLocale = campaignLocaleOf(locale);
      return `${campaignHubPath(quizLocale)}/${campaignPublicSlug(game.destination.sourceSlug, quizLocale)}`;
    }
    case "app": return game.destination.path;
  }
}

export { gamePagePath as publicGamePath, dailyCollectionPath };
