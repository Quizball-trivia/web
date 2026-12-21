import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/supabase", () => ({ getSupabaseAccessToken: async () => "token-b" }));

const { fetchDoneToday, saveFavourites, fetchFavourites, PlayApiError } = await import("../playApi");

describe("playApi", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("every call names the account it is made for", async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ games: [], updatedAt: null, day: "2026-12-04" }), { status: 200 }));
    await fetchFavourites("acc-1");
    await saveFavourites("acc-1", ["minuto"]);
    await fetchDoneToday("acc-1");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    for (const [, init] of fetchMock.mock.calls) {
      expect((init as RequestInit).headers).toMatchObject({ "X-Expected-User": "acc-1", Authorization: "Bearer token-b" });
    }
  });

  it("reads the error code: account_mismatch and a switched-off server", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ code: "account_mismatch" }), { status: 409 }));
    const mismatch = await saveFavourites("acc-1", ["minuto"]).catch((error: unknown) => error);
    expect(mismatch).toBeInstanceOf(PlayApiError);
    expect((mismatch as InstanceType<typeof PlayApiError>).accountMismatch).toBe(true);

    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ code: "feature_disabled" }), { status: 404 }));
    const off = await fetchFavourites("acc-1").catch((error: unknown) => error);
    expect((off as InstanceType<typeof PlayApiError>).syncOff).toBe(true);
    expect((off as InstanceType<typeof PlayApiError>).accountMismatch).toBe(false);
  });
});
