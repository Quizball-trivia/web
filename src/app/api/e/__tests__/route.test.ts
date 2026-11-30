// @vitest-environment node
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { API_BASE_URL } from "@/lib/config";
import { POST } from "../route";

const fetchMock = vi.fn();

function post(body: string, headers: Record<string, string> = {}) {
  return POST(new NextRequest("https://quizball.io/api/e", {
    method: "POST",
    body,
    headers: { "content-type": "application/json", ...headers },
  }));
}

const events = [{ id: "u-1", event: "$pageview", ts: "2026-11-30T10:00:00.000Z", distinct_id: "d-1", props: { $pathname: "/en" } }];

describe("POST /api/e", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-30T10:00:00Z"));
    fetchMock.mockReset().mockResolvedValue(new Response(JSON.stringify({ accepted: 1, dropped: 0 }), { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("ANALYTICS_RELAY_SECRET", "relay-secret");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("forwards the batch to the backend with relay headers", async () => {
    const response = await post(JSON.stringify({ events }), {
      "x-vercel-ip-country": "GE",
      "x-forwarded-for": "203.0.113.7, 10.0.0.1",
    });
    expect(response.status).toBe(202);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL.replace(/\/+$/, "")}/api/v1/e`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ events });
    expect(init.headers).toEqual({
      "content-type": "application/json",
      "x-qb-relay-secret": "relay-secret",
      "x-qb-country": "GE",
      "x-qb-client-key": createHash("sha256").update("relay-secret:203.0.113.7:2026-11-30").digest("hex"),
    });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("omits a country that is not two letters", async () => {
    await post(JSON.stringify({ events }), { "x-vercel-ip-country": "XX1" });
    expect(fetchMock.mock.calls[0][1].headers["x-qb-country"]).toBeUndefined();
  });

  it("answers 204 without forwarding when no relay secret is configured", async () => {
    vi.stubEnv("ANALYTICS_RELAY_SECRET", "");
    const response = await post(JSON.stringify({ events }));
    expect(response.status).toBe(204);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects bodies over 64 KB", async () => {
    const big = JSON.stringify({ events: [{ ...events[0], props: { pad: "x".repeat(70 * 1024) } }] });
    const response = await post(big);
    expect(response.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects malformed and oversized batches", async () => {
    expect((await post("not json")).status).toBe(400);
    expect((await post(JSON.stringify({ events: [] }))).status).toBe(400);
    expect((await post(JSON.stringify({ events: Array(51).fill(events[0]) }))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("hides upstream failures from the browser", async () => {
    fetchMock.mockRejectedValue(new Error("down"));
    expect((await post(JSON.stringify({ events }))).status).toBe(202);
    fetchMock.mockResolvedValue(new Response("nope", { status: 500 }));
    expect((await post(JSON.stringify({ events }))).status).toBe(202);
  });
});
