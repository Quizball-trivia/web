import { describe, expect, it } from "vitest";
import { acceptFromCdn } from "../../../scripts/hosting/serve.mjs";

const KEY = "k".repeat(64);
const HOSTS = new Set(["quizball.io"]);
const fromCdn = () => ({
  host: "web.up.railway.app",
  "x-qb-origin-key": KEY,
  "x-qb-host": "Quizball.io",
  "x-qb-ip": "203.0.113.7",
  "x-qb-country": "ge",
}) as Record<string, string>;

describe("requests behind the CDN", () => {
  it("restores the address, IP and country of the visitor and drops the key", () => {
    const headers: Record<string, string> = { ...fromCdn(), "x-forwarded-for": "198.51.100.1", "x-vercel-ip-country": "BR" };
    expect(acceptFromCdn(headers, KEY, HOSTS)).toBe(true);
    expect(headers).toEqual({
      host: "quizball.io",
      "x-forwarded-host": "quizball.io",
      "x-forwarded-proto": "https",
      "x-forwarded-for": "203.0.113.7",
      "x-real-ip": "203.0.113.7",
      "x-vercel-ip-country": "GE",
    });
  });

  it("refuses a request without the key, with a wrong one, or with a broken address", () => {
    for (const change of [{ "x-qb-origin-key": undefined }, { "x-qb-origin-key": "wrong" }, { "x-qb-host": undefined }, { "x-qb-host": "a b/c" }, { "x-qb-host": "elsewhere.example" }]) {
      expect(acceptFromCdn({ ...fromCdn(), ...change } as unknown as Record<string, string>, KEY, HOSTS)).toBe(false);
    }
  });

  it("never keeps a country or IP the CDN did not vouch for", () => {
    const headers: Record<string, string> = { ...fromCdn(), "x-vercel-ip-country": "GE", "x-real-ip": "1.1.1.1" };
    delete headers["x-qb-country"];
    delete headers["x-qb-ip"];
    expect(acceptFromCdn(headers, KEY, HOSTS)).toBe(true);
    expect(headers["x-vercel-ip-country"]).toBeUndefined();
    expect(headers["x-real-ip"]).toBeUndefined();
  });
});
