import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/supabase", () => ({ getSupabaseAccessToken: async () => "token-b" }));

const { ACCOUNT_MISMATCH, fetchRewards } = await import("../rewards.api");

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("fetchRewards is bound to the account it is asked for", () => {
  it("sends that account as the expected user, with the finish", async () => {
    fetchMock.mockResolvedValue(reply(200, { enabled: true, finish: null }));
    expect(await fetchRewards({ source: "rank:zone", ref: "m1" }, "user-a")).toMatchObject({ enabled: true });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain("/api/v1/rewards/me?source=rank%3Azone&ref=m1");
    expect((init as RequestInit).headers).toMatchObject({ "X-Expected-User": "user-a", Authorization: "Bearer token-b" });
  });

  it("another account signed the request: a distinct answer, never a state", async () => {
    fetchMock.mockResolvedValue(reply(409, { code: "account_mismatch", message: "Signed in as another account" }));
    expect(await fetchRewards({ source: "rank:zone", ref: "m1" }, "user-a")).toBe(ACCOUNT_MISMATCH);
  });

  it("other failures and a switched-off feature stay null", async () => {
    fetchMock.mockResolvedValueOnce(reply(409, { code: "conflict" }));
    expect(await fetchRewards(undefined, "user-a")).toBeNull();
    fetchMock.mockResolvedValueOnce(reply(500, {}));
    expect(await fetchRewards(undefined, "user-a")).toBeNull();
    fetchMock.mockResolvedValueOnce(reply(200, { enabled: false }));
    expect(await fetchRewards(undefined, "user-a")).toBeNull();
  });
});
