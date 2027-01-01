import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";
import { adsBasePath, adsHostPattern, isAdsHost } from "../adsHosts";

afterEach(() => vi.unstubAllEnvs());

const request = (host: string, path: string) => new NextRequest(`https://${host}${path}`, { headers: { host } });
const rewriteTarget = (response: Response) => {
  const target = response.headers.get("x-middleware-rewrite");
  return target ? new URL(target).pathname : null;
};

describe("QuizBall Ads host routing", () => {
  it.each([
    ["/", "/ads-site"],
    ["/placements", "/ads-site/placements"],
    ["/for/lumo-mobile", "/ads-site/for/lumo-mobile"],
    ["/app/campaigns/new", "/ads-site/app/campaigns/new"],
    // A player address on the ads host stays inside the ads site, where it is "not found".
    ["/play", "/ads-site/play"],
    ["/en", "/ads-site/en"],
  ])("serves %s on adsmanager.quizball.io from %s", async (path, internal) => {
    const response = await middleware(request("adsmanager.quizball.io", path));
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(rewriteTarget(response)).toBe(internal);
  });

  it("keeps the internal prefix out of the public address", async () => {
    const response = await middleware(request("adsmanager.quizball.io", "/ads-site/placements"));
    expect(response.status).toBe(308);
    expect(new URL(response.headers.get("location")!).pathname).toBe("/placements");
  });

  it("lets search engines see the public pages only on the production ads host", async () => {
    const home = await middleware(request("adsmanager.quizball.io", "/"));
    expect(home.headers.get("x-robots-tag")).toBeNull();
    for (const path of ["/app", "/signin", "/join", "/for/lumo-mobile"]) {
      const response = await middleware(request("adsmanager.quizball.io", path));
      expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    }
    const staging = await middleware(request("staging-adsmanager.quizball.io", "/"));
    expect(staging.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it("lets the site itself, and nobody else, show its live games in a frame", async () => {
    const framing = async (host: string, path: string) => (await middleware(request(host, path))).headers.get("content-security-policy")!.match(/frame-ancestors [^;]*/)![0];
    expect(await framing("adsmanager.quizball.io", "/live-game/kick-off")).toBe("frame-ancestors 'self'");
    expect(await framing("localhost:3000", "/ads-site/live-game/kick-off")).toBe("frame-ancestors 'self'");
    for (const path of ["/", "/app/billing", "/signin", "/live-gamex"]) expect(await framing("adsmanager.quizball.io", path)).toBe("frame-ancestors 'none'");
    expect(await framing("quizball.io", "/live-game/kick-off")).toBe("frame-ancestors 'none'");
  });

  it("serves staging-adsmanager.quizball.io without the staging password", async () => {
    vi.stubEnv("STAGING_ACCESS_SECRET", `${"a".repeat(64)}.${"b".repeat(64)}`);
    const response = await middleware(request("staging-adsmanager.quizball.io", "/placements"));
    expect(response.status).toBe(200);
    expect(rewriteTarget(response)).toBe("/ads-site/placements");
  });

  it("hides the prefix on the production player site and opens it elsewhere", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    expect((await middleware(request("quizball.io", "/ads-site"))).status).toBe(404);
    expect((await middleware(request("quizball.io", "/ads-site/app"))).status).toBe(404);
    vi.stubEnv("VERCEL_ENV", "");
    const local = await middleware(request("localhost:3000", "/ads-site/placements"));
    expect(local.status).toBe(200);
    expect(rewriteTarget(local)).toBeNull();
  });

  it("leaves the player site alone", async () => {
    const response = await middleware(request("quizball.io", "/play"));
    expect(response.status).toBe(200);
    expect(rewriteTarget(response)).toBeNull();
  });

  it("agrees with the next.config host pattern", () => {
    const pattern = new RegExp(`^${adsHostPattern("production")}$`);
    for (const host of ["adsmanager.quizball.io", "staging-adsmanager.quizball.io"]) {
      expect(isAdsHost(host)).toBe(true);
      expect(pattern.test(host)).toBe(true);
    }
    for (const host of ["quizball.io", "staging.quizball.io", "adsmanager.quizball.io.evil.example", "xadsmanager.quizball.io"]) {
      expect(isAdsHost(host)).toBe(false);
      expect(pattern.test(host)).toBe(false);
    }
    expect(adsBasePath("adsmanager.quizball.io:443")).toBe("");
    expect(adsBasePath("localhost:3000")).toBe("/ads-site");
  });
});
