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

it("distinguishes Italian game names and explains the public practice rules", () => {
  const details = (slug: string) => GAME_PAGE_DETAILS[slug]?.it?.join(" ") ?? "";
  expect(details("auction")).toContain("350 milioni di euro");
  expect(details("auction")).toContain("7 calciatori");
  expect(details("auction")).toContain("3 calciatori");
  expect(details("pass-chain")).toContain("Catena di passaggi");
  expect(details("football-name-chain")).toContain("Catena di calciatori");
  expect(details("squad-spin")).toContain("Gira la rosa");
  expect(GAME_PAGES.find(game => game.slug === "squad-spin")?.copy.it.howToPlay[0]).toContain("anteprima giochi con 3 rulli");
  expect(details("free-kicks")).toContain("le zone aperte tornano a due");
  expect(details("road-to-goal")).toContain("puoi ancora avanzare con probabilità ridotte");
  for (const slug of ["free-kicks", "road-to-goal", "trivia-mines", "squad-spin"]) {
    expect(details(slug), slug).toContain("monete di prova");
  }
  const reward = GAME_PAGES.find(game => game.slug === "guess-the-goal")?.copy.it.reward;
  expect(reward).toContain("la prima volta che indovini");
  expect(reward).not.toContain("primo tentativo");
});
