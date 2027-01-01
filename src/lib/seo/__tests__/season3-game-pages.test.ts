import { afterEach, describe, expect, it, vi } from "vitest";
import { SEO_PAGE_LOCALES } from "@/lib/seo/game-pages";

const SLUGS = ["quiz-match", "football-treble", "football-chess"] as const;
const MODES = ["quizMatch", "treble", "chess"];

async function load(flag: boolean, chess = flag) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SEASON_3", flag ? "1" : "");
  vi.stubEnv("NEXT_PUBLIC_S3_FOOTBALL_CHESS", chess ? "1" : "");
  const pages = await import("@/lib/seo/game-pages");
  const games = await import("@/lib/seo/public-games");
  const details = await import("@/lib/seo/game-page-details");
  const hub = await import("@/lib/routes/publicHub");
  return { pages, games, details, hub };
}

/** Every Season 3 page's texts, Football Chess's included (they exist only with its switch on). */
async function loadTexts() {
  await load(true);
  const texts = await import("@/lib/seo/season3-game-pages");
  return {
    copy: { ...texts.SEASON3_PAGE_COPY, "football-chess": texts.FOOTBALL_CHESS_PAGE_COPY! },
    details: { ...texts.SEASON3_PAGE_DETAILS, "football-chess": texts.FOOTBALL_CHESS_PAGE_DETAILS! },
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Season 3 game pages — flag off", () => {
  it("publishes nothing new: no page, no body, no route for guests", async () => {
    const { pages, games, details, hub } = await load(false);
    expect(pages.GAME_PAGES).toHaveLength(34);
    for (const modeId of MODES) expect(games.findPublicGameByModeId(modeId)).toBeNull();
    for (const slug of SLUGS) {
      expect(details.GAME_PAGE_DETAILS[slug]).toBeUndefined();
      expect(games.findPublishedGame("en", "football-games", slug)).toBeNull();
    }
    expect(games.PUBLISHED_PUBLIC_GAMES.some((game) => MODES.includes(game.modeId))).toBe(false);
    expect(hub.isGuestAllowedPath("/football-treble")).toBe(false);
    expect(hub.isGuestAllowedPath("/football-chess")).toBe(false);
  });
});

describe("Season 3 game pages — Football Chess hidden", () => {
  it("publishes the other two games and nothing of Football Chess", async () => {
    const { pages, games, details, hub } = await load(true, false);
    expect(details.GAME_PAGE_DETAILS["football-chess"]).toBeUndefined();
    expect(details.GAME_PAGE_DETAILS["football-treble"]).toBeDefined();
    const texts = await import("@/lib/seo/season3-game-pages");
    expect(texts.FOOTBALL_CHESS_PAGE_COPY).toBeNull();
    expect(texts.FOOTBALL_CHESS_PAGE_DETAILS).toBeNull();
    expect(pages.SEASON3_GAME_PAGES.map((page) => page.slug)).toEqual(["quiz-match", "football-treble"]);
    expect(games.findPublicGameByModeId("chess")).toBeNull();
    expect(games.findPublishedGame("en", "football-games", "football-chess")).toBeNull();
    expect(games.findPublishedGame("es", "juegos-de-futbol", "ajedrez-futbolero")).toBeNull();
    expect(games.guestCardHref({ slug: "football-chess" }, "en")).toBeNull();
    expect(hub.isGuestAllowedPath("/football-chess")).toBe(false);
    expect(hub.isGuestAllowedPath("/football-treble")).toBe(true);
    for (const game of games.PUBLISHED_PUBLIC_GAMES) {
      const related = games.relatedPublishedGames(game);
      expect(related, game.modeId).toHaveLength(3);
      expect(related.map((g) => g.modeId)).not.toContain("chess");
    }
  });

  it("stays off when only its own variable is set (Season 3 off)", async () => {
    const { games, hub } = await load(false, true);
    expect(games.findPublicGameByModeId("chess")).toBeNull();
    expect(hub.isGuestAllowedPath("/football-chess")).toBe(false);
  });
});

describe("Season 3 game pages — flag on", () => {
  it("publishes Kick Off, Football Treble and Football Chess in all nine locales", async () => {
    const { games, pages } = await load(true);
    for (const modeId of MODES) {
      const game = games.findPublicGameByModeId(modeId)!;
      expect(game.page).toBe(true);
      // A guest's tap on the game's Play card opens this page.
      expect(game.card).toBe(true);
      expect(game.guest).toBe("live");
      expect(games.publishedLocalesOf(game)).toEqual([...SEO_PAGE_LOCALES]);
      expect(games.relatedPublishedGames(game)).toHaveLength(3);
    }
    expect(pages.gamePagePath(games.findPublicGameByModeId("quizMatch")!, "en")).toBe("/en/football-games/quiz-match");
    // The Quiz Match card belongs to the Quiz Match page now, not the old Ranked 1v1 page.
    expect(games.guestCardHref({ slug: "match" }, "en")).toContain("/football-games/quiz-match");
    expect(games.guestCardHref({ slug: "football-treble" }, "en")).toContain("/football-games/football-treble");
    expect(games.guestCardHref({ slug: "football-chess" }, "en")).toContain("/football-games/football-chess");
    expect(pages.gamePagePath(games.findPublicGameByModeId("chess")!, "es")).toBe("/es/juegos-de-futbol/ajedrez-futbolero");
    expect(pages.gamePagePath(games.findPublicGameByModeId("treble")!, "fr")).toBe("/fr/jeux-de-foot/triple-du-foot");
    expect(games.findPublishedGame("tr", "futbol-oyunlari", "quiz-maci")?.modeId).toBe("quizMatch");
    expect(games.findPublishedGame("es", "football-games", "football-chess")).toBeNull();
  });

  it("keeps every published path unique and out of the daily collection slug", async () => {
    const { games, pages } = await load(true);
    for (const locale of SEO_PAGE_LOCALES) {
      const paths = games.PUBLISHED_PUBLIC_GAMES.map((game) => pages.gamePagePath(game, locale));
      expect(new Set(paths).size, locale).toBe(paths.length);
      for (const path of paths) expect(path.split("/")[3]).not.toBe(pages.DAILY_COLLECTION_SLUG[locale]);
    }
  });

  it("lets guests open Treble and Chess (both play locally against the computer)", async () => {
    const { hub } = await load(true);
    expect(hub.isGuestAllowedPath("/football-treble")).toBe(true);
    expect(hub.isGuestAllowedPath("/football-chess")).toBe(true);
  });
});

describe("Season 3 page copy", () => {
  it("has a title-led meta title, at least three steps and a body in every locale", async () => {
    const texts = await loadTexts();
    for (const slug of SLUGS) {
      for (const locale of SEO_PAGE_LOCALES) {
        const copy = texts.copy[slug][locale];
        expect(copy.metaTitle.startsWith(copy.title), `${slug} ${locale}`).toBe(true);
        expect(copy.howToPlay.length, `${slug} ${locale}`).toBeGreaterThanOrEqual(3);
        expect(texts.details[slug][locale].length, `${slug} ${locale}`).toBeGreaterThan(0);
      }
    }
  });

  it("never says Football Treble needs no account: where guest rooms are off, both ways to play ask for one", async () => {
    const texts = await loadTexts();
    const claims = /without an account|no account|ანგარიში (საჭირო )?არ|sin cuenta|no hace falta cuenta|hesap (açmadan|gerekmez)|без аккаунта|аккаунт не нужен|sem conta|não precisa de conta|ohne konto|kein konto|tanpa akun|tidak perlu akun|دون حساب|لا حاجة إلى حساب|senza account|non serve un account|sans compte|pas besoin de compte|χωρίς λογαριασμό|δεν χρειάζεται λογαριασμός/i;
    for (const locale of SEO_PAGE_LOCALES) {
      expect([...Object.values(texts.copy["football-treble"][locale]).flat(), ...texts.details["football-treble"][locale]].join("\n"), locale).not.toMatch(claims);
    }
  });

  it("follows French typography", async () => {
    const texts = await loadTexts();
    for (const slug of SLUGS) {
      const copy = texts.copy[slug].fr;
      for (const text of [copy.title, copy.metaTitle, copy.metaDescription, copy.intro, copy.reward, ...copy.howToPlay, ...texts.details[slug].fr]) {
        expect(text, `${slug} straight apostrophe`).not.toMatch(/\p{L}'\p{L}/u);
        expect(text, `${slug} plain space before mark`).not.toMatch(/ [;:!?»]|« /);
        expect(text, `${slug} no space before mark`).not.toMatch(/[\p{L}\d][;!?](?:\s|$)|\p{L}:(?:\s|$)/u);
      }
    }
  });
});
