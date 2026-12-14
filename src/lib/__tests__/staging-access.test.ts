// @vitest-environment node
import { scryptSync } from "node:crypto";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config, middleware } from "@/middleware";
import { POST } from "@/app/api/staging-access/route";
import { ACCESS_PATH, SESSION_SECONDS } from "../staging-access";

const host = "staging.quizball.io";
const origin = "https://" + host;
const salt = "a".repeat(64);
const password = "test-123.!?";
const secret = salt + "." + scryptSync(password, salt, 32).toString("hex");

function visit(path: string, cookie = "", hostname = host) {
  return middleware(new NextRequest("https://" + hostname + path, { headers: { host: hostname, cookie } }));
}

function login(value: string, next = "/play?tab=1&room=2", from = origin) {
  return POST(new NextRequest(origin + ACCESS_PATH, {
    method: "POST", headers: { host, origin: from },
    body: new URLSearchParams({ password: value, next }),
  }));
}

describe("staging entry", () => {
  beforeEach(() => {
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "staging");
    vi.stubEnv("STAGING_ACCESS_SECRET", secret);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it.each(["/", "/en", "/play", "/demos", "/api/geo", "/play/a.b", "/play.rsc"])("guards %s before routing", async path => {
    expect(unstable_doesMiddlewareMatch({ config, url: origin + path, headers: { host } })).toBe(true);
    const page = await visit(path);
    expect(page.status).toBe(401);
    expect(page.headers.get("cache-control")).toContain("no-store");
    if (!path.startsWith("/api/")) expect(await page.text()).toContain('type="password"');
  });

  it("rejects bad passwords and cross-site forms without issuing a cookie", async () => {
    const bad = await login("wrong");
    expect(bad.status).toBe(401);
    expect(bad.headers.has("set-cookie")).toBe(false);
    expect(await bad.text()).toContain("Incorrect password");
    expect((await login(password, "/", "https://example.com")).status).toBe(403);
  });

  it("returns to the requested page and checks the cookie signature, scope and expiry", async () => {
    const res = await login(password);
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(origin + "/play?tab=1&room=2");
    const cookie = res.headers.get("set-cookie")!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    const token = cookie.split(";")[0];
    expect((await visit("/play", token)).headers.get("x-middleware-next")).toBe("1");
    expect((await visit("/api/geo", token)).status).toBe(200);
    expect((await visit("/play", token.replace(/\.(.)/, (_, c) => c === "a" ? ".b" : ".a"))).status).toBe(401);
    expect((await visit("/play", token, "quizball-web-example.vercel.app")).status).toBe(401);
    vi.stubEnv("STAGING_ACCESS_SECRET", secret.replace(/^a/, "c"));
    expect((await visit("/play", token)).status).toBe(401);
    vi.stubEnv("STAGING_ACCESS_SECRET", secret);
    vi.useFakeTimers();
    vi.advanceTimersByTime((SESSION_SECONDS + 1) * 1000);
    expect((await visit("/play", token)).status).toBe(401);
  });

  it("does not redirect to another host", async () => {
    expect((await login(password, "//example.com")).headers.get("location")).toBe(origin + "/");
  });

  it("fails closed when misconfigured, including the Vercel deployment alias", async () => {
    vi.stubEnv("STAGING_ACCESS_SECRET", undefined);
    for (const name of [host, "quizball-web-123.vercel.app"]) expect((await visit("/", "", name)).status).toBe(503);
  });

  it("keeps production, unrelated previews, local development and the isolated partner site unchanged", async () => {
    for (const name of ["quizball.io", "www.quizball.io", "localhost", "staging-freecroco.quizball.io"]) {
      expect((await visit("/play", "", name)).status).toBe(200);
    }
    vi.stubEnv("VERCEL_GIT_COMMIT_REF", "feature");
    vi.stubEnv("STAGING_ACCESS_SECRET", undefined);
    expect((await visit("/en", "", "quizball-web-example.vercel.app")).status).toBe(200);
    expect(unstable_doesMiddlewareMatch({ config, url: "https://quizball.io/api/geo", headers: { host: "quizball.io" } })).toBe(false);
  });
});
