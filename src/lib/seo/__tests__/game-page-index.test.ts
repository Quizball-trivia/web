import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

/**
 * game-page-index.generated.ts is what the browser and the middleware know about the game pages. It is derived from the
 * page texts, so it cannot drift: after changing a page run `npx vitest run src/lib/seo/__tests__/game-page-index.test.ts -u`.
 */
type Page = { slug: string; section: string; playPath: string; artSlug: string; copy: Record<string, { title: string }> };

const HEADER = `import type { Locale } from "@/lib/i18n/locale";
import type { GamePageLink, SeoPageLocale } from "./game-page-routes";

// Generated from game-pages.ts and game-page-details.ts by __tests__/game-page-index.test.ts (vitest -u). Do not edit.
type PageIndexEntry = Omit<GamePageLink, "slugs"> & { title: Record<Locale, string>; written: readonly SeoPageLocale[] };
`;

let source = "";

beforeAll(async () => {
  vi.stubEnv("NEXT_PUBLIC_SEASON_3", "1");
  vi.stubEnv("NEXT_PUBLIC_S3_FOOTBALL_CHESS", "1");
  vi.resetModules();
  const { GAME_PAGES, SEASON3_GAME_PAGES, SEO_PAGE_LOCALES } = await import("../game-pages");
  const { GAME_PAGE_DETAILS } = await import("../game-page-details");
  const lines = (pages: Page[]) => pages.map((page) => `  ${JSON.stringify({
    slug: page.slug, section: page.section, playPath: page.playPath, artSlug: page.artSlug,
    title: Object.fromEntries(Object.entries(page.copy).map(([locale, copy]) => [locale, copy.title])),
    written: SEO_PAGE_LOCALES.filter((locale) => (GAME_PAGE_DETAILS[page.slug]?.[locale]?.length ?? 0) > 0),
  })},\n`).join("");
  const seasonal = new Set(SEASON3_GAME_PAGES.map((page) => page.slug));
  const isChess = (page: Page) => page.slug === "football-chess";
  source = `${HEADER}
export const LIVE_GAME_PAGE_INDEX: PageIndexEntry[] = [
${lines(GAME_PAGES.filter((page) => !seasonal.has(page.slug)))}];

export const SEASON3_GAME_PAGE_INDEX: PageIndexEntry[] = [
${lines(SEASON3_GAME_PAGES.filter((page) => !isChess(page)))}];

/** Left out of the build while the game is hidden, like its page texts. */
export const FOOTBALL_CHESS_PAGE_INDEX: PageIndexEntry[] = process.env.NEXT_PUBLIC_S3_FOOTBALL_CHESS === "1" ? [
${lines(SEASON3_GAME_PAGES.filter(isChess))}] : [];
`;
});

afterEach(() => { vi.unstubAllEnvs(); });

describe("game page index", () => {
  it("matches the page texts", async () => {
    await expect(source).toMatchFileSnapshot("../game-page-index.generated.ts");
  });
});
