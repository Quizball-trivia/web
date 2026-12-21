import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";

const nav = vi.hoisted(() => ({ notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }) }));
vi.mock("next/navigation", async (orig) => ({ ...(await orig<object>()), notFound: nav.notFound }));
vi.mock("@/features/football-chess/FootballChessGame", () => ({ FootballChessGame: () => null }));
vi.mock("@/features/stickers/PaniniAlbumPage", () => ({ PaniniAlbumPage: () => null }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ t: (key: string) => key, locale: "en" }) }));
vi.mock("@/features/play/PlayOrderProvider", () => ({ usePlayOrder: () => ({ daily: [], newSlugs: [] }) }));
vi.mock("@/features/play/playCards", async (orig) => ({
  ...(await orig<object>()),
  useDailyCompletion: () => ({ isGuest: false, dailyChallenges: [], completedByType: new Map(), isDailyCompleted: () => false }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

/** Season 3 as on staging and production: its features on, one hidden feature's own variable set or not. */
function season3(variable: string, on: boolean) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SEASON_3", "1");
  vi.stubEnv(variable, on ? "1" : "");
}

const ROUTES = [
  ["/football-chess", "NEXT_PUBLIC_S3_FOOTBALL_CHESS", () => import("@/app/(fullscreen)/football-chess/page")],
  ["/stickers", "NEXT_PUBLIC_S3_STICKERS", () => import("@/app/(app)/stickers/page")],
] as const;

describe("hidden Season 3 features opened by their address", () => {
  it.each(ROUTES)("%s is not found unless %s is on", async (_path, variable, load) => {
    season3(variable, false);
    const off = (await load()).default as () => ReactNode;
    expect(() => off()).toThrow("NOT_FOUND");

    season3(variable, true);
    const on = (await load()).default as () => ReactNode;
    expect(() => on()).not.toThrow();
  });
});

describe("the server answers hidden addresses with a 404", () => {
  const PATHS = [
    ["/football-chess", "NEXT_PUBLIC_S3_FOOTBALL_CHESS"],
    ["/play/game/football-chess", "NEXT_PUBLIC_S3_FOOTBALL_CHESS"],
    ["/play/game/%66ootball-chess", "NEXT_PUBLIC_S3_FOOTBALL_CHESS"],
    ["/stickers", "NEXT_PUBLIC_S3_STICKERS"],
    ["/stickers/", "NEXT_PUBLIC_S3_STICKERS"],
    ["/store/road", "NEXT_PUBLIC_S3_SEASON_ROAD"],
  ] as const;
  const statusOf = async (path: string) => {
    const { middleware } = await import("@/middleware");
    const { NextRequest } = await import("next/server");
    return (await middleware(new NextRequest(`http://localhost${path}`))).status;
  };

  it.each(PATHS)("%s, unless %s is on", async (path, variable) => {
    season3(variable, false);
    expect(await statusOf(path)).toBe(404);
    season3(variable, true);
    expect(await statusOf(path)).toBe(200);
  });

  it.each(["/store", "/play", "/play/game/football-treble", "/football-treble"])("%s is untouched", async (path) => {
    season3("NEXT_PUBLIC_S3_FOOTBALL_CHESS", false);
    expect(await statusOf(path)).toBe(200);
  });
});

describe("Football Chess's page title", () => {
  it.each([[false, undefined], [true, "Football Chess · Quizball"]])("switch %s: %s", async (on, title) => {
    season3("NEXT_PUBLIC_S3_FOOTBALL_CHESS", on);
    expect((await import("@/app/(fullscreen)/football-chess/page")).metadata.title).toBe(title);
  });
});

describe("Football Chess on the Play page and in search", () => {
  it.each([[false, false], [true, true]])("switch %s: its card is listed %s; Football Treble always is", async (on, listed) => {
    season3("NEXT_PUBLIC_S3_FOOTBALL_CHESS", on);
    const { useSeason3Cards } = await import("@/features/play/season3/useSeason3Cards");
    const slugs = renderHook(() => useSeason3Cards()).result.current.cards.map((card) => card.slug);
    expect(slugs.includes("football-chess")).toBe(listed);
    expect(slugs).toContain("football-treble");
  });
});
