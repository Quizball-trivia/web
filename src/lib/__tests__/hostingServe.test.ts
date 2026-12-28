// @vitest-environment node
import { Agent, createServer, get, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { acceptFromCdn, drainable } from "../../../scripts/hosting/serve.mjs";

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

describe("a server that is being replaced", () => {
  it("sends a slow reader the whole answer, then closes without waiting for idle connections", async () => {
    const size = 30_000_000;
    const server = createServer((req, res) => { res.end(req.url === "/big" ? Buffer.alloc(size) : "ok"); });
    server.keepAliveTimeout = 75_000;
    const drain = drainable(server);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    const agent = new Agent({ keepAlive: true });
    const open = (path: string) => new Promise<IncomingMessage>((resolve, reject) => {
      get({ host: "127.0.0.1", port, path, agent }, resolve).on("error", reject);
    });
    const idle = await open("/small");
    await new Promise((resolve) => idle.resume().on("end", resolve));
    const slow = await open("/big");
    const small = await open("/small");
    await new Promise((resolve) => small.resume().on("end", resolve));

    let closed = false;
    const drained = drain().then(() => { closed = true; });
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(closed).toBe(false);

    let received = 0;
    await new Promise((resolve, reject) => slow.on("data", (part: Buffer) => { received += part.length; }).on("end", resolve).on("error", reject));
    await drained;
    expect(received).toBe(size);
    agent.destroy();
  });
});
