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

describe("Indonesian game discovery", () => {
  it("keeps mode identifiers stable across translations", () => {
    expect(ABOUT_GAME_MODES_COPY.id.modes.map(mode => mode.id)).toEqual(
      ABOUT_GAME_MODES_COPY.en.modes.map(mode => mode.id),
    );
  });

  it("uses Indonesian for regional browser tags and the /id route", () => {
    expect(inferLocaleFromSignals({ languages: ["id-ID"] })).toBe("id");
    expect(inferLocaleFromSignals({ language: "id_ID" })).toBe("id");
    expect(localeFromPathname("/id/kuis-sepak-bola")).toBe("id");
    expect(HTML_LANG.id).toBe("id");
    expect(OG_LOCALE.id).toBe("id_ID");
    expect(SEO_LANDING_PATH.test("/id")).toBe(true);
    expect(SEO_QUIZ_PATH.test("/id/kuis-sepak-bola/kuis-serie-a")).toBe(true);
    expect(dailyCollectionPath("id")).toBe("/id/game-sepak-bola/tantangan-harian");
  });

  it("publishes a unique Indonesian URL, title and body for each public game", () => {
    const slugs = GAME_PAGES.map(game => gamePageSlug(game, "id"));
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const titles = new Set<string>();
    for (const game of PUBLISHED_PUBLIC_GAMES) {
      if (game.practiceLocales) expect(game.practiceLocales, game.slug).toContain("id");
      const copy = game.copy.id;
      expect(publishedLocalesOf(game), game.slug).toContain("id");
      expect(gamePagePath(game, "id")).toMatch(/^\/id\/game-sepak-bola\//);
      expect(copy.metaTitle).toBeTruthy();
      expect(copy.metaDescription).not.toBe(game.copy.en.metaDescription);
      expect(copy.cta).toBe("Main sekarang");
      expect(copy.howToPlay.length).toBeGreaterThan(0);
      expect(GAME_PAGE_DETAILS[game.slug]?.id?.length).toBeGreaterThan(0);
      titles.add(copy.metaTitle);
    }
    expect(titles.size).toBe(PUBLISHED_PUBLIC_GAMES.length);
  });
});


vi.mock("@/features/marketing/PublicGameScreen", () => ({ PublicGameScreen: () => null }));
vi.mock("@/features/marketing/Season3GameScreen", () => ({ Season3GameScreen: () => null, SEASON3_LANDING_MODES: new Set() }));
vi.mock("@/features/marketing/DailyCollectionScreen", () => ({ DailyCollectionScreen: () => null }));

it("keeps all game canonicals reciprocal and serves each fixed page outside the dynamic route", async () => {
  const dynamic = publicGameDynamicParams("game-sepak-bola").map(row => row.slug);
  let fixed = 0;
  for (const game of PUBLISHED_PUBLIC_GAMES) {
    const slug = gamePageSlug(game, "id");
    const path = gamePagePath(game, "id");
    const isFixed = isWordGameLandingPath(path);
    if (isFixed) fixed++;
    expect(dynamic.includes(slug), path).toBe(!isFixed);
    const meta = await publicGameMetadata("game-sepak-bola", Promise.resolve({ locale: "id", slug }));
    const english = await publicGameMetadata("football-games", Promise.resolve({ locale: "en", slug: gamePageSlug(game, "en") }));
    expect(meta.alternates?.canonical).toBe(SITE_URL + path);
    expect(meta.alternates?.languages?.id).toBe(SITE_URL + path);
    expect(meta.alternates?.languages?.["x-default"]).toBe(english.alternates?.canonical);
    expect(english.alternates?.languages?.id).toBe(SITE_URL + path);
    expect(meta.openGraph?.locale).toBe("id_ID");
    expect(meta.openGraph?.url).toBe(meta.alternates?.canonical);
  }
  expect(fixed).toBe(8);
});

it("explains the preview rules and distinguishes in-game currency from real money", () => {
  for (const slug of ["free-kicks", "road-to-goal", "trivia-mines", "squad-spin"]) {
    expect(GAME_PAGE_DETAILS[slug]?.id?.join(" "), slug).toContain("koin latihan");
  }
  expect(GAME_PAGE_DETAILS["road-to-goal"]?.id?.join(" ")).toContain("peluang lebih kecil");
  expect(GAME_PAGE_DETAILS["free-kicks"]?.id?.join(" ")).toContain("kembali menjadi dua");
  expect(GAME_PAGES.find(game => game.slug === "squad-spin")?.copy.id.howToPlay[0]).toContain("3 gulungan");
  expect(GAME_PAGES.find(game => game.slug === "guess-the-goal")?.copy.id.reward).toContain("pertama kali berhasil");
});
