import { beforeEach, describe, expect, it, vi } from "vitest";

const deadline = vi.hoisted(() => ({ controller: new AbortController() }));
const token = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/timeoutSignal", () => ({ timeoutSignal: () => deadline.controller.signal }));
vi.mock("@/lib/auth/supabase", () => ({ getSupabaseAccessToken: token.get }));

const { purchaseBundle, fetchBundles } = await import("../bundles.api");
const input = { requestId: "11111111-1111-4111-8111-111111111111", maxPrice: 1500, choice: null };

beforeEach(() => {
  deadline.controller = new AbortController();
  token.get.mockReset();
  vi.stubGlobal("fetch", vi.fn());
});

describe("bundles.api", () => {
  it("a token lookup that never settles is cut by the same deadline as the request: no reply, nothing sent", async () => {
    token.get.mockReturnValue(new Promise(() => undefined));
    const buying = purchaseBundle("zz_bundle", input, "user-a");
    const listing = fetchBundles("user-a");
    deadline.controller.abort(new DOMException("The operation timed out.", "TimeoutError"));
    await expect(buying).rejects.toMatchObject({ code: "NO_REPLY", status: 0 });
    await expect(listing).rejects.toMatchObject({ code: "NO_REPLY", status: 0 });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends the owner and the confirmed request; the pick only when there is one", async () => {
    token.get.mockResolvedValue("tok");
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ wallet: {}, receipt: {} }), { status: 200 }));
    await purchaseBundle("zz_bundle", input, "user-a");
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(String(url)).toMatch(/\/api\/v1\/store\/bundles\/zz_bundle\/purchase$/);
    expect(JSON.parse(String(init!.body))).toEqual({ requestId: input.requestId, maxPrice: 1500 });
    expect((init!.headers as Record<string, string>)["X-Expected-User"]).toBe("user-a");
    expect(init!.signal).toBe(deadline.controller.signal);
  });

  it("a refusal carries the server's code and details", async () => {
    token.get.mockResolvedValue("tok");
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ code: "price_changed", message: "x", details: { price: 2000 } }), { status: 409 }));
    await expect(purchaseBundle("zz_bundle", { ...input, choice: "zz_ball" }, "user-a")).rejects.toMatchObject({ code: "price_changed", status: 409, details: { price: 2000 } });
  });
});
