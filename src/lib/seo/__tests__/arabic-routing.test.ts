import { internalArabicSlug, publicArabicSlug } from "@/lib/seo/arabic-route-segment";
import { expect, it } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";
import { dailyCollectionPath, gamePagePath } from "../game-pages";
import { PUBLISHED_PUBLIC_GAMES } from "../public-games";
import { campaignHubPath, campaignQuizPath } from "@/features/campaign-quiz/campaignQuiz.routes";

it("rewrites encoded Arabic paths internally without changing public paths or query strings", async () => {
  const routes = [dailyCollectionPath("ar"), ...PUBLISHED_PUBLIC_GAMES.map(game => gamePagePath(game, "ar")), campaignHubPath("ar"), campaignQuizPath("arsenal", "ar")];
  for (const path of routes) {
    const req = new NextRequest("https://quizball.io" + encodeURI(path) + "?preview=draft");
    const response = await middleware(req);
    expect(response.headers.get("x-pathname"), path).toBe(encodeURI(path));
    const internal = new URL(response.headers.get("x-middleware-rewrite")!);
    expect(internal.pathname, path).toMatch(/^\/ar\/ar-(games|quizzes)(\/|$)/);
    expect(internal.pathname).not.toContain("%");
    const slug = path.split("/")[3];
    if (slug) {
      const segment = internal.pathname.split("/")[3];
      if (segment.includes("_")) expect(publicArabicSlug(segment)).toBe(slug);
    }
    expect(internal.search).toBe("?preview=draft");
    expect((await middleware(new NextRequest(internal))).status).toBe(404);
  }
});

it("keeps other locales and encoded separators out of the Arabic rewrite", async () => {
  for (const path of ["/en/football-games/auction", "/ar/ألعاب-كرة-القدم/a%2Fb", "/ar/اختبار-كرة-القدم/%ZZ"]) {
    const response = await middleware(new NextRequest("https://quizball.io" + path));
    expect(response.headers.has("x-middleware-rewrite")).toBe(false);
  }
});

it("restores Arabic slugs without decoding separators", () => {
  const slug = "اختبار-منتخب-الأرجنتين-2026";
  expect(publicArabicSlug(internalArabicSlug(slug))).toBe(slug);
  expect(publicArabicSlug("_02f_05c%2F")).toBe("_02f_05c%2F");
});
