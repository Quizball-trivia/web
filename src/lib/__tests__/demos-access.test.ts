// @vitest-environment node
import { ACCESS_COOKIE, issueSession } from "../staging-access";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";
import { canAccessDemos, gamePreviewFrameAncestors, isGamePreviewPath } from "../demos-access";

afterEach(() => vi.unstubAllEnvs());

async function unlockedDemo(path: string) {
  const host = "staging.quizball.io";
  const secret = "a".repeat(64) + "." + "b".repeat(64);
  vi.stubEnv("STAGING_ACCESS_SECRET", secret);
  const cookie = ACCESS_COOKIE + "=" + encodeURIComponent(await issueSession(secret, host));
  return middleware(new NextRequest(`https://${host}${path}`, { headers: { host, cookie } }));
}

describe("staging-only demo routes", () => {
  it.each(["/demos"])("serves %s on staging with noindex", async (path) => {
    vi.stubEnv("NODE_ENV", "production");
    const response = await unlockedDemo(path);
    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it.each(["quizball.io", "staging.quizball.io.evil.test"])("blocks the hub and direct mode links on %s", async (host) => {
    for (const path of ["/demos", "/demos/auction"]) {
      const response = await middleware(new NextRequest(`https://${host}${path}`, { headers: { host, "x-forwarded-host": "staging.quizball.io" } }));
      expect(response.status).toBe(404);
      expect(await response.text()).toBe("Not found");
    }
  });

  it("allows local development but fails closed for missing hosts and local production builds", () => {
    expect(canAccessDemos("localhost:3000", "development")).toBe(true);
    expect(canAccessDemos("127.0.0.1:3000", "development")).toBe(true);
    expect(canAccessDemos("localhost:3000", "production")).toBe(false);
    expect(canAccessDemos(null, "development")).toBe(false);
  });
});

describe("game previews inside HQ", () => {
  const csp = async (path: string) => (await unlockedDemo(path)).headers.get("content-security-policy") ?? "";

  it.each(["/demos/auction", "/dev/games/preview"])("lets only the CMS (and the page itself) frame %s on staging", async (path) => {
    vi.stubEnv("NODE_ENV", "production");
    const response = await unlockedDemo(path);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'self' https://cms.quizball.io https://quizball-cms.vercel.app https://staging-cms.quizball.io;");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it.each(["quizball.io"])("serves no playground on %s and keeps it unframeable", async (host) => {
    vi.stubEnv("NODE_ENV", "production");
    for (const path of ["/dev/games", "/dev/games/preview"]) {
      const response = await middleware(new NextRequest(`https://${host}${path}`, { headers: { host } }));
      expect(response.status).toBe(404);
      expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    }
  });

  it("keeps every other staging page unframeable, including paths that only look like previews", async () => {
    vi.stubEnv("NODE_ENV", "production");
    for (const path of ["/play", "/en", "/demosx", "/dev/gamesx", "/dev/leaderboard"]) {
      expect(await csp(path)).toContain("frame-ancestors 'none'");
    }
  });

  it("names local tools only in development", () => {
    expect(gamePreviewFrameAncestors("/dev/games", "localhost:3000", "development")).toBe("'self' https://cms.quizball.io https://quizball-cms.vercel.app https://staging-cms.quizball.io http://localhost:* http://127.0.0.1:*");
    expect(gamePreviewFrameAncestors("/dev/games", "localhost:3000", "production")).toBeNull();
    expect(gamePreviewFrameAncestors("/play", "staging.quizball.io", "production")).toBeNull();
    expect(isGamePreviewPath("/demos/auction")).toBe(true);
    expect(isGamePreviewPath("/demonstration")).toBe(false);
  });
});

describe("a shared concept", () => {
  it("answers its own page and its game, wherever it is served from", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_CONCEPT_GAME", "minuto");
    const { canAccessDemos: open, isConceptPath } = await import("../demos-access");
    expect(open("quizball-concepts-abc.vercel.app", "production")).toBe(true);
    expect(["/concept", "/dev/studio/play"].every(isConceptPath)).toBe(true);
    expect(["/", "/en", "/dev/studio", "/dev/games", "/demos", "/concept/x"].some(isConceptPath)).toBe(false);
    vi.unstubAllEnvs();
  });
});
