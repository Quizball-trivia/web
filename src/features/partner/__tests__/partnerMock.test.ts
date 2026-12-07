import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultPartnerTransport } from "../api/partnerApiClient";

afterEach(() => vi.unstubAllEnvs());

describe("partner mock API", () => {
  it("is used only when NEXT_PUBLIC_PARTNER_API_MOCK=1", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NEXT_PUBLIC_PARTNER_API_MOCK", "1");
    await defaultPartnerTransport()("/partner/v1/sessions/redeem", { method: "POST", headers: {}, body: JSON.stringify({ token: "t" }) });
    expect(fetchMock).not.toHaveBeenCalled();

    vi.stubEnv("NEXT_PUBLIC_PARTNER_API_MOCK", "");
    await defaultPartnerTransport()("/partner/v1/me/games", { method: "GET", headers: {} });
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/partner\/v1\/me\/games$/), expect.objectContaining({ credentials: "omit" }));
    vi.unstubAllGlobals();
  });
});
