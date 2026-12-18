// @vitest-environment node
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as apple } from "@/app/.well-known/apple-app-site-association/route";
import { GET as android } from "@/app/.well-known/assetlinks.json/route";
import { middleware, config } from "@/middleware";

const host = "staging.quizball.io";
const first = Array(32).fill("AB").join(":");
const second = Array(32).fill("CD").join(":");
const path = "/.well-known/assetlinks.json";

function visit(url: string, method = "GET", hostname = host) {
  return middleware(new NextRequest("https://" + hostname + url, { method, headers: { host: hostname } }));
}

describe("app association documents", () => {
  beforeEach(() => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "staging");
    vi.stubEnv("STAGING_ACCESS_SECRET", "a".repeat(64) + "." + "b".repeat(64));
    vi.stubEnv("ANDROID_APP_LINKS_SHA256", first);
  });
  afterEach(() => vi.unstubAllEnvs());

  it.each([undefined, "", " ", "bad", first.slice(3), first + ",", first + ",GH"])("disables incomplete or malformed signing settings (%s)", async (value) => {
    vi.stubEnv("ANDROID_APP_LINKS_SHA256", value);
    for (const result of [android(), await visit(path)]) {
      expect(result.status).toBe(404);
      expect(result.headers.get("cache-control")).toBe("no-store");
      expect(await result.json()).toEqual([]);
    }
  });

  it("associates the Android package only with configured signing certificates", async () => {
    vi.stubEnv("ANDROID_APP_LINKS_SHA256", [first.toLowerCase(), second, first].join(", "));
    expect(await android().json()).toEqual([{
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: "io.quizball.mobile", sha256_cert_fingerprints: [first, second] },
    }]);
  });

  it("preserves the iOS room and play links", async () => {
    const { applinks } = await apple().json();
    expect(applinks.details.map((d: { appID: string }) => d.appID)).toEqual(["D52VX5574L.io.quizball.mobile", "N9TWV36HUN.io.quizball.app"]);
    for (const entry of applinks.details) expect(entry.paths).toEqual(["NOT /friend/room/new", "/friend/room/*", "/play"]);
  });

  it.each([path, "/.well-known/apple-app-site-association"])("serves only the JSON document directly at %s on staging", async (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url: "https://" + host + url, headers: { host } })).toBe(true);
    const result = await visit(url);
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toContain("application/json");
    for (const key of ["set-cookie", "location", "x-middleware-next", "x-middleware-rewrite"]) expect(result.headers.has(key)).toBe(false);
    expect(await result.json()).toEqual(await (url === path ? android() : apple()).json());
    const head = await visit(url, "HEAD");
    expect(head.status).toBe(200);
    expect(await head.text()).toBe("");
    expect((await visit(url, "POST")).status).toBe(401);
    expect((await visit(url + "/other")).status).toBe(401);
    expect((await visit(url, "GET", "quizball-web-example.vercel.app")).status).toBe(401);
  });
});
