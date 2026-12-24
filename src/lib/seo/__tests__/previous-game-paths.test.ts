import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import sitemap from "@/app/sitemap";
import { publicGameMetadata } from "@/features/marketing/publicGamePage";
import { HTML_LANG } from "@/lib/i18n/locale";
import { middleware } from "@/middleware";
import { GAME_PAGES, SEO_PAGE_LOCALES, dailyCollectionPath, gamePagePath, previousGamePagePaths, type SeoPageLocale } from "@/lib/seo/game-pages";
import { PUBLISHED_PUBLIC_GAMES, findPublicGameByModeId, findPublishedGame } from "@/lib/seo/public-games";
import { SITE_URL } from "@/lib/seo/site";

vi.mock("@/features/campaign-quiz/campaignQuiz.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/campaign-quiz/campaignQuiz.api")>()),
  listCampaignQuizPages: async () => [],
}));

const redirects = previousGamePagePaths(PUBLISHED_PUBLIC_GAMES);
const livePaths = GAME_PAGES.flatMap((entry) => SEO_PAGE_LOCALES.map((locale) => gamePagePath(entry, locale)));

describe("renamed public game URLs", () => {
  it("moves every Turkish page out of the English folder", () => {
    for (const entry of PUBLISHED_PUBLIC_GAMES) expect(redirects[`/tr/football-games/${entry.slug}`], entry.slug).toBe(gamePagePath(entry, "tr"));
    expect(redirects["/tr/football-games"]).toBe("/tr");
    expect(redirects["/tr/football-games/daily-challenges"]).toBe(dailyCollectionPath("tr"));
    expect(gamePagePath(GAME_PAGES.find((entry) => entry.slug === "football-clues")!, "tr")).toBe("/tr/futbol-oyunlari/futbolcu-tahmin-etme-oyunu");
  });

  it("never redirects a live page, never chains, and touches English and Georgian only where a page was renamed", () => {
    for (const [from, to] of Object.entries(redirects)) {
      expect(livePaths.includes(from), from).toBe(false);
      expect(redirects[to], `${from} → ${to} chains`).toBeUndefined();
    }
    const renamed = (locale: string) => Object.keys(redirects).filter((from) => from.startsWith(`/${locale}/`));
    expect(renamed("en")).toEqual(["/en/football-games/football-clues", "/en/football-games/stat-sniper"]);
    expect(renamed("ka")).toEqual(["/ka/football-games/football-clues"]);
  });

  it("gives every page an address of its own, published or not", () => {
    expect(new Set(livePaths).size).toBe(livePaths.length);
  });

  it("lands every old game URL on a published page", () => {
    for (const to of Object.values(redirects)) {
      const [, locale, folder, slug] = to.split("/");
      if (!slug || to === dailyCollectionPath(locale as "tr")) continue;
      expect(findPublishedGame(locale as "es" | "tr", folder, slug), to).not.toBeNull();
    }
  });

  it("answers the old URLs with a permanent redirect that keeps the query", async () => {
    const response = await middleware(new NextRequest("https://quizball.io/tr/football-games/football-clues?utm_source=google"));
    expect(response.status).toBe(308);
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/tr/futbol-oyunlari/futbolcu-tahmin-etme-oyunu");
    expect(location.searchParams.get("utm_source")).toBe("google");
  });

  describe("Football Clues, now Who Am I?", () => {
    const page = findPublicGameByModeId("pistas")!;
    const addresses: Array<[SeoPageLocale, string, string | null]> = [
      ["en", "/en/football-games/who-am-i-football-quiz", "/en/football-games/football-clues"],
      ["ka", "/ka/football-games/who-am-i-football-quiz", "/ka/football-games/football-clues"],
      ["es", "/es/juegos-de-futbol/quien-soy-futbol", "/es/juegos-de-futbol/pistas-futboleras"],
      ["tr", "/tr/futbol-oyunlari/futbolcu-tahmin-etme-oyunu", null],
      ["ru", "/ru/futbolnye-igry/ugaday-futbolista-po-podskazkam", null],
      ["pt", "/pt/jogos-de-futebol/quem-sou-eu-futebol", "/pt/jogos-de-futebol/adivinhe-o-jogador-pelas-dicas"],
      ["de", "/de/fussballspiele/wer-bin-ich-fussball", "/de/fussballspiele/fussballer-erraten-mit-hinweisen"],
      ["fr", "/fr/jeux-de-foot/qui-suis-je-foot", "/fr/jeux-de-foot/devine-le-joueur-avec-des-indices"],
      ["el", "/el/podosfairika-paixnidia/vres-ton-podosfairisti-me-stoixeia", null],
      ["it", "/it/giochi-di-calcio/indovina-il-calciatore", null],
      ["id", "/id/game-sepak-bola/tebak-pemain-bola", null],
      ["ar", "/ar/ألعاب-كرة-القدم/خمن-اللاعب", null],
    ];
    const visit = (path: string) => middleware(new NextRequest(`https://quizball.io${path}`));
    const target = (response: Response) => decodeURI(new URL(response.headers.get("location")!).pathname);

    it("covers every language", () => {
      expect(addresses.map(([locale]) => locale).sort()).toEqual([...SEO_PAGE_LOCALES].sort());
    });

    it.each(addresses)("%s: the page answers at its address and the old one moves there in one step", async (locale, now, before) => {
      expect(gamePagePath(page, locale)).toBe(now);
      expect(findPublishedGame(locale, now.split("/")[2], now.split("/")[3])?.modeId).toBe("pistas");
      const live = await visit(now);
      expect([live.status, live.headers.get("location")]).toEqual([200, null]);
      if (!before) return;
      const response = await visit(before);
      expect(response.status).toBe(308);
      expect(target(response)).toBe(now);
    });

    it("canonical and hreflang carry the new addresses", async () => {
      const url = (path: string) => `${SITE_URL}${path}`;
      const languages = { ...Object.fromEntries(addresses.map(([locale, now]) => [HTML_LANG[locale], url(now)])), "x-default": url(addresses[0][1]) };
      for (const [locale, now] of addresses) {
        const [, , folder, slug] = now.split("/");
        const { alternates } = await publicGameMetadata(folder, Promise.resolve({ locale, slug }));
        expect(alternates, locale).toEqual({ canonical: url(now), languages });
      }
    });

    it("the sitemap lists the new addresses and none of the old ones", async () => {
      const listed = new Set((await sitemap()).map((entry) => decodeURI(entry.url)));
      for (const [, now, before] of addresses) {
        expect(listed.has(`${SITE_URL}${now}`), now).toBe(true);
        if (before) expect(listed.has(`${SITE_URL}${before}`), before).toBe(false);
      }
    });

    it.each(["/football-games/football-clues", "/football-games/who-am-i-football-quiz"])("%s, without a language, moves to the English page", async (path) => {
      const response = await visit(path);
      expect(response.status).toBe(308);
      expect(target(response)).toBe("/en/football-games/who-am-i-football-quiz");
    });
  });

  it("404s a games folder under the wrong locale", async () => {
    expect((await middleware(new NextRequest("https://quizball.io/tr/football-games/no-such-page"))).status).toBe(404);
    expect((await middleware(new NextRequest("https://quizball.io/es/futbol-oyunlari/futbol-xox"))).status).toBe(404);
    expect((await middleware(new NextRequest("https://quizball.io/en/futbol-oyunlari"))).status).toBe(404);
  });
});
