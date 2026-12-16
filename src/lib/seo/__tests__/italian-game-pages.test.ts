import { describe, expect, it, vi } from "vitest";
import { dailyCollectionPath, GAME_PAGES, gamePagePath, gamePageSlug } from "../game-pages";
import { GAME_PAGE_DETAILS } from "../game-page-details";
import { PUBLISHED_PUBLIC_GAMES, publishedLocalesOf } from "../public-games";
import { HTML_LANG, OG_LOCALE, localeFromPathname } from "@/lib/i18n/locale";
import { inferLocaleFromSignals } from "@/lib/i18n/infer-locale";
import { SEO_LANDING_PATH, SEO_QUIZ_PATH } from "@/lib/analytics/seo-routes";
import { publicGameMetadata, publicGameDynamicParams } from "@/features/marketing/publicGamePage";
import { isWordGameLandingPath } from "@/lib/word-game-critical-assets";
import { SITE_URL } from "../site";

describe("Italian game discovery", () => {
  it("uses Italian for regional browser tags and the /it route", () => {
    expect(inferLocaleFromSignals({ languages: ["it-CH"] })).toBe("it");
    expect(inferLocaleFromSignals({ language: "it_IT" })).toBe("it");
    expect(localeFromPathname("/it/quiz-calcio")).toBe("it");
    expect(HTML_LANG.it).toBe("it");
    expect(OG_LOCALE.it).toBe("it_IT");
    expect(SEO_LANDING_PATH.test("/it")).toBe(true);
    expect(SEO_QUIZ_PATH.test("/it/quiz-calcio/quiz-serie-a")).toBe(true);
    expect(dailyCollectionPath("it")).toBe("/it/giochi-di-calcio/sfide-giornaliere");
  });

  it("publishes a unique Italian URL, title and body for each public game", () => {
    const slugs = GAME_PAGES.map(game => gamePageSlug(game, "it"));
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const titles = new Set<string>();
    for (const game of PUBLISHED_PUBLIC_GAMES) {
      if (game.practiceLocales) expect(game.practiceLocales, game.slug).toContain("it");
      const copy = game.copy.it;
      expect(publishedLocalesOf(game), game.slug).toContain("it");
      expect(gamePagePath(game, "it")).toMatch(/^\/it\/giochi-di-calcio\//);
      expect(copy.metaTitle).toBeTruthy();
      expect(copy.metaDescription).not.toBe(game.copy.en.metaDescription);
      expect(copy.cta).toBe("Gioca ora");
      expect(copy.howToPlay.length).toBeGreaterThan(0);
      expect(GAME_PAGE_DETAILS[game.slug]?.it?.length).toBeGreaterThan(0);
      titles.add(copy.metaTitle);
    }
    expect(titles.size).toBe(PUBLISHED_PUBLIC_GAMES.length);
  });
});


vi.mock("@/features/marketing/PublicGameScreen", () => ({ PublicGameScreen: () => null }));
vi.mock("@/features/marketing/Season3GameScreen", () => ({ Season3GameScreen: () => null, SEASON3_LANDING_MODES: new Set() }));
vi.mock("@/features/marketing/DailyCollectionScreen", () => ({ DailyCollectionScreen: () => null }));

it("keeps all game canonicals reciprocal and serves each fixed page outside the dynamic route", async () => {
  const dynamic = publicGameDynamicParams("giochi-di-calcio").map(row => row.slug);
  let fixed = 0;
  for (const game of PUBLISHED_PUBLIC_GAMES) {
    const slug = gamePageSlug(game, "it");
    const path = gamePagePath(game, "it");
    const isFixed = isWordGameLandingPath(path);
    if (isFixed) fixed++;
    expect(dynamic.includes(slug), path).toBe(!isFixed);
    const meta = await publicGameMetadata("giochi-di-calcio", Promise.resolve({ locale: "it", slug }));
    const english = await publicGameMetadata("football-games", Promise.resolve({ locale: "en", slug: gamePageSlug(game, "en") }));
    expect(meta.alternates?.canonical).toBe(SITE_URL + path);
    expect(meta.alternates?.languages?.it).toBe(SITE_URL + path);
    expect(meta.alternates?.languages?.["x-default"]).toBe(english.alternates?.canonical);
    expect(english.alternates?.languages?.it).toBe(SITE_URL + path);
    expect(meta.openGraph?.locale).toBe("it_IT");
    expect(meta.openGraph?.url).toBe(meta.alternates?.canonical);
  }
  expect(fixed).toBe(8);
});
