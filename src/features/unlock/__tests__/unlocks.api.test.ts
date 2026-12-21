import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/supabase", () => ({ getSupabaseAccessToken: async () => "jwt" }));
const { claimUnlocks, markUnlocksSeen } = await import("../unlocks.api");

const fetchMock = vi.fn();
const reply = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("claimUnlocks", () => {
  it("no answer (network, timeout, abort), a 5xx or an unreadable body: uncertain, the server may have claimed", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    expect(await claimUnlocks("u1")).toMatchObject({ uncertain: true, events: [] });
    fetchMock.mockRejectedValueOnce(new DOMException("timed out", "TimeoutError"));
    expect(await claimUnlocks("u1")).toMatchObject({ uncertain: true });
    fetchMock.mockResolvedValueOnce(reply(503));
    expect(await claimUnlocks("u1")).toMatchObject({ uncertain: true });
    fetchMock.mockResolvedValueOnce(new Response("<html>", { status: 200 }));
    expect(await claimUnlocks("u1")).toMatchObject({ uncertain: true });
  });

  it("a refusal or an answer is certain", async () => {
    fetchMock.mockResolvedValueOnce(reply(409, { code: "account_mismatch" }));
    expect((await claimUnlocks("u1")).uncertain).toBeUndefined();
    fetchMock.mockResolvedValueOnce(reply(404));
    expect(await claimUnlocks("u1")).toMatchObject({ enabled: false });
    const body = { enabled: true, claimToken: null, expiresAt: null, expiresInMs: 0, events: [] };
    fetchMock.mockResolvedValueOnce(reply(200, body));
    expect(await claimUnlocks("u1")).toEqual(body);
  });
});

describe("markUnlocksSeen", () => {
  it("reports how many were marked, and whether a lost answer is worth sending again", async () => {
    fetchMock.mockResolvedValueOnce(reply(200, { enabled: true, seen: 1 }));
    expect(await markUnlocksSeen("u1", "tok", ["e1", "e2"])).toEqual({ ok: true, seen: 1 });
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    expect(await markUnlocksSeen("u1", "tok", ["e1"])).toEqual({ ok: false, retry: true });
    fetchMock.mockResolvedValueOnce(reply(502));
    expect(await markUnlocksSeen("u1", "tok", ["e1"])).toEqual({ ok: false, retry: true });
    fetchMock.mockResolvedValueOnce(reply(409, { code: "account_mismatch" }));
    expect(await markUnlocksSeen("u1", "tok", ["e1"])).toEqual({ ok: false, retry: false });
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body as string)).toEqual({ ids: ["e1", "e2"], claimToken: "tok" });
  });
});
