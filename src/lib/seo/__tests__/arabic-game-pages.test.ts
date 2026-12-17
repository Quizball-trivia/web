import { describe, expect, it, vi } from "vitest";
import { dailyCollectionPath, GAME_PAGES, gamePagePath, gamePageSlug } from "../game-pages";
import { GAME_PAGE_DETAILS } from "../game-page-details";
import { PUBLISHED_PUBLIC_GAMES, publishedLocalesOf } from "../public-games";
import { HTML_LANG, OG_LOCALE, localeFromPathname } from "@/lib/i18n/locale";
import { inferLocaleFromSignals } from "@/lib/i18n/infer-locale";
import { SEO_LANDING_PATH, SEO_QUIZ_PATH } from "@/lib/analytics/seo-routes";
import { publicGameMetadata, publicGameDynamicParams } from "@/features/marketing/publicGamePage";
import { isWordGameLandingPath } from "@/lib/word-game-critical-assets";
import { ABOUT_GAME_MODES_COPY } from "../about-game-modes";
import { SITE_URL } from "../site";
import { CAMPAIGN_QUIZ_SLUGS } from "@/features/campaign-quiz/campaignQuiz.content";
import { CAMPAIGN_SLUG_MAX_LENGTH, CAMPAIGN_SLUG_PATTERN, campaignPublicSlug, campaignQuizPath, campaignSourceSlug, swapCampaignLocalePath } from "@/features/campaign-quiz/campaignQuiz.routes";
import { normalizePostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { normalizeAnswer } from "@/lib/answerMatching";

describe("Arabic game discovery", () => {
  it("keeps mode identifiers stable across translations", () => {
    expect(ABOUT_GAME_MODES_COPY.ar.modes.map(mode => mode.id)).toEqual(
      ABOUT_GAME_MODES_COPY.en.modes.map(mode => mode.id),
    );
  });

  it("uses Arabic for regional browser tags and the /ar route", () => {
    expect(inferLocaleFromSignals({ languages: ["ar-EG"] })).toBe("ar");
    expect(inferLocaleFromSignals({ language: "ar_SA" })).toBe("ar");
    expect(localeFromPathname("/ar/اختبار-كرة-القدم")).toBe("ar");
    expect(HTML_LANG.ar).toBe("ar");
    expect(OG_LOCALE.ar).toBe("ar_SA");
    expect(SEO_LANDING_PATH.test("/ar")).toBe(true);
    expect(SEO_QUIZ_PATH.test("/ar/اختبار-كرة-القدم/اختبار-الدوري-الإيطالي")).toBe(true);
    expect(dailyCollectionPath("ar")).toBe("/ar/ألعاب-كرة-القدم/التحديات-اليومية");
  });

  it("publishes a unique Arabic URL, title and body for each public game", () => {
    const slugs = GAME_PAGES.map(game => gamePageSlug(game, "ar"));
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9ء-غف-ي]+(?:-[a-z0-9ء-غف-ي]+)*$/);
    const titles = new Set<string>();
    for (const game of PUBLISHED_PUBLIC_GAMES) {
      if (game.practiceLocales) expect(game.practiceLocales, game.slug).toContain("ar");
      const copy = game.copy.ar;
      expect(publishedLocalesOf(game), game.slug).toContain("ar");
      expect(gamePagePath(game, "ar")).toMatch(/^\/ar\/ألعاب-كرة-القدم\//);
      expect(copy.metaTitle).toBeTruthy();
      expect(copy.metaDescription).not.toBe(game.copy.en.metaDescription);
      expect(copy.cta).toBe("العب الآن");
      expect(copy.howToPlay.length).toBeGreaterThan(0);
      expect(GAME_PAGE_DETAILS[game.slug]?.ar?.length).toBeGreaterThan(0);
      titles.add(copy.metaTitle);
    }
    expect(titles.size).toBe(PUBLISHED_PUBLIC_GAMES.length);
  });
});

vi.mock("@/features/marketing/PublicGameScreen", () => ({ PublicGameScreen: () => null }));
vi.mock("@/features/marketing/Season3GameScreen", () => ({ Season3GameScreen: () => null, SEASON3_LANDING_MODES: new Set() }));
vi.mock("@/features/marketing/DailyCollectionScreen", () => ({ DailyCollectionScreen: () => null }));

it("keeps all game canonicals reciprocal and serves each fixed page outside the dynamic route", async () => {
  const dynamic = publicGameDynamicParams("ألعاب-كرة-القدم").map(row => row.slug);
  let fixed = 0;
  for (const game of PUBLISHED_PUBLIC_GAMES) {
    const slug = gamePageSlug(game, "ar");
    const path = gamePagePath(game, "ar");
    const isFixed = isWordGameLandingPath(path);
    expect(isWordGameLandingPath(encodeURI(path))).toBe(isFixed);
    if (isFixed) fixed++;
    expect(dynamic.includes(slug), path).toBe(!isFixed);
    const meta = await publicGameMetadata("ألعاب-كرة-القدم", Promise.resolve({ locale: "ar", slug }));
    const english = await publicGameMetadata("football-games", Promise.resolve({ locale: "en", slug: gamePageSlug(game, "en") }));
    expect(meta.alternates?.canonical).toBe(SITE_URL + path);
    expect(meta.alternates?.languages?.ar).toBe(SITE_URL + path);
    expect(meta.alternates?.languages?.["x-default"]).toBe(english.alternates?.canonical);
    expect(english.alternates?.languages?.ar).toBe(SITE_URL + path);
    expect(meta.openGraph?.locale).toBe("ar_SA");
    expect(meta.openGraph?.url).toBe(meta.alternates?.canonical);
  }
  expect(fixed).toBe(8);
});


it("round-trips Arabic quiz URLs in decoded and percent-encoded links", () => {
  const slugs = new Set<string>();
  for (const source of CAMPAIGN_QUIZ_SLUGS) {
    const slug = campaignPublicSlug(source, "ar");
    expect(slug, source).toMatch(CAMPAIGN_SLUG_PATTERN);
    expect(slug, source).toMatch(/[ء-غف-ي]/);
    expect(slug.length).toBeLessThanOrEqual(CAMPAIGN_SLUG_MAX_LENGTH);
    expect(campaignSourceSlug(slug, "ar")).toBe(source);
    slugs.add(slug);
    const path = campaignQuizPath(source, "ar");
    for (const link of [path, encodeURI(path)]) {
      expect(SEO_QUIZ_PATH.test(link), link).toBe(true);
      expect(swapCampaignLocalePath(link, "en")).toBe(campaignQuizPath(source, "en"));
    }
  }
  expect(slugs.size).toBe(CAMPAIGN_QUIZ_SLUGS.length);
  expect(swapCampaignLocalePath("/ar/%ZZ", "en")).toBeNull();
});

it("returns to Arabic games after signing in without accepting encoded separators", () => {
  const path = dailyCollectionPath("ar");
  expect(normalizePostAuthRedirect(encodeURI(path))).toBe(path);
  expect(normalizePostAuthRedirect("/ar/%2F%2Fevil.com")).toBeNull();
  expect(normalizePostAuthRedirect("/ar/%GG")).toBeNull();
});

it("matches harakat, tatweel, hamza, alif maqsura and both common Arabic numeral sets", () => {
  expect(normalizeAnswer("أَحْمَـد مُصْطَفى ١٢٣ ۴۵۶")).toBe("احمد مصطفي 123 456");
});
