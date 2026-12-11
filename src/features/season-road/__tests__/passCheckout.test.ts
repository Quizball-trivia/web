import { describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ apiFetch: vi.fn(async () => ({ url: "https://checkout.invalid/x" })) }));
vi.mock("@/lib/api/client", () => api);

import { startRealMoneyCheckout } from "@/features/store/coins/realMoney";

describe("Season Pass checkout start", () => {
  it("names the account it was started for (the server refuses it for another)", async () => {
    await startRealMoneyCheckout({ productSlug: "s3_season_pass", quoteHash: "h", standard: false, locale: "en", expectedUser: "member-a" });
    expect(api.apiFetch).toHaveBeenCalledWith("post", "/api/v1/store/checkout", { body: { productSlug: "s3_season_pass", quoteHash: "h", locale: "en" }, headers: { "X-Expected-User": "member-a" } });
  });

  it("other checkouts are unchanged (no header)", async () => {
    api.apiFetch.mockClear();
    await startRealMoneyCheckout({ productSlug: "coins_small", quoteHash: "h", standard: true, locale: "xx" });
    expect(api.apiFetch).toHaveBeenCalledWith("post", "/api/v1/store/checkout", { body: { productSlug: "coins_small", quoteHash: "h", tier: "standard" }, headers: {} });
  });
});
