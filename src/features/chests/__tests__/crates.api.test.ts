import { beforeEach, describe, expect, it, vi } from "vitest";

const t = vi.hoisted(() => ({ controller: null as AbortController | null, token: null as Promise<string | null> | null }));
vi.mock("@/lib/timeoutSignal", () => ({
  timeoutSignal: () => {
    t.controller = new AbortController();
    return t.controller.signal;
  },
}));
vi.mock("@/lib/auth/supabase", () => ({ getSupabaseAccessToken: () => t.token }));
vi.mock("@/stores/auth.store", () => ({ useAuthStore: { getState: () => ({ status: "authenticated", user: { id: "user-a" } }) } }));

const fetchMock = vi.fn();
beforeEach(() => {
  vi.resetModules();
  window.localStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  // A token refresh that never finishes.
  t.token = new Promise(() => undefined);
});

const timeout = () => t.controller!.abort(new DOMException("The operation timed out.", "TimeoutError"));

describe("crate calls: one budget for the token and the request", () => {
  it("a stalled token lookup ends with the budget: the call rejects, nothing is sent", async () => {
    const api = await import("../crates.api");
    const call = api.openCrate("kickoff", 2, "11111111-1111-4111-8111-111111111111", "user-a");
    timeout();
    await expect(call).rejects.toMatchObject({ name: "TimeoutError" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a resumed open stuck on the token frees the crate's slot and keeps the known id for a retry", async () => {
    window.localStorage.setItem("qb.crate.sent.user-a", JSON.stringify([{ requestId: "11111111-1111-4111-8111-111111111111", crateId: "kickoff", version: 2 }]));
    const m = await import("../crateIntent");
    const call = m.confirmOpen("user-a", "kickoff", 2);
    expect(m.inFlightOpens.has(m.slotOf("user-a", "kickoff"))).toBe(true);
    await vi.waitFor(() => expect(t.controller).not.toBeNull());
    timeout();
    await expect(call).rejects.toMatchObject({ name: "TimeoutError" });
    expect(m.inFlightOpens.size).toBe(0);
    expect(m.sentCrateOpens("user-a").map((i) => i.requestId)).toEqual(["11111111-1111-4111-8111-111111111111"]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a token that arrives in time: the request is sent with the same signal", async () => {
    t.token = Promise.resolve("tok");
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ pending: [] }), { status: 200 }));
    const api = await import("../crates.api");
    await expect(api.fetchPendingCrates("user-a")).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0]![1].signal).toBe(t.controller!.signal);
  });
});
