import { describe, expect, it, vi } from "vitest";
import { hubLocaleOf, isGuestAllowedPath, isPlaySurface, isPublicGamePath, publicLocaleOf } from "../publicHub";

vi.mock("@/lib/config", () => ({ GUEST_LOBBIES_ENABLED: false, SEASON_3_ENABLED: false }));

describe("public hub paths", () => {
  it("recognises the locale hubs exactly", () => {
    expect(hubLocaleOf("/en")).toBe("en");
    expect(hubLocaleOf("/ka/")).toBe("ka");
    expect(hubLocaleOf("/en/about")).toBeNull();
    expect(hubLocaleOf("/fr")).toBe("fr");
    expect(hubLocaleOf("/it")).toBe("it");
    expect(hubLocaleOf("/nl")).toBeNull();
  });
  it("recognises public game pages by their locale folder only", () => {
    expect(isPublicGamePath("/en/football-games/auction")).toBe(true);
    expect(isPublicGamePath("/es/juegos-de-futbol/subasta")).toBe(true);
    expect(isPublicGamePath("/es/football-games/auction")).toBe(false);
    expect(isPublicGamePath("/en/football-quiz/x")).toBe(false);
    expect(publicLocaleOf("/ka/football-games/daily-challenges")).toBe("ka");
    expect(publicLocaleOf("/leaderboard")).toBeNull();
  });
  it("lets guests through only on the public surface, Play and the read-only leaderboard", () => {
    for (const p of ["/", "/play", "/en", "/es/juegos-de-futbol/subasta", "/leaderboard", "/events", "/weekend-league", "/buscaminas", "/pistas", "/ultimo"]) expect(isGuestAllowedPath(p)).toBe(true);
    for (const p of ["/play/friend", "/en/about", "/en/privacy", "/store", "/profile", "/leaderboard/x", "/social", "/events/x"]) expect(isGuestAllowedPath(p)).toBe(false);
  });
  it("highlights Play on the hub and game pages", () => {
    expect(isPlaySurface("/en")).toBe(true);
    expect(isPlaySurface("/en/football-games/auction")).toBe(true);
    expect(isPlaySurface("/leaderboard")).toBe(false);
  });
});

describe("Arabic guest links", () => {
  it.each(["التحديات-اليومية", "مزاد-اللاعبين", "روابط-كرة-القدم"])("keeps %s public after hydration", slug => {
    const path = "/ar/ألعاب-كرة-القدم/" + slug;
    for (const link of [path, encodeURI(path), encodeURI(path).toLowerCase()]) {
      expect(isGuestAllowedPath(link)).toBe(true);
      expect(publicLocaleOf(link)).toBe("ar");
      expect(isPlaySurface(link)).toBe(true);
    }
  });

  it("does not interpret encoded separators, malformed paths or internal rewrites as public game folders", () => {
    for (const path of ["/ar/%ZZ", "/ar/ar-games/x", "/ar/ألعاب-كرة-القدم%2Fx", "/ar/ألعاب-كرة-القدم%5Cx", "/en/ألعاب-كرة-القدم/x"]) {
      expect(isPublicGamePath(path)).toBe(false);
    }
  });
});
