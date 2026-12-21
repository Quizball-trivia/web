import { beforeEach, describe, expect, it, vi } from "vitest";

describe("storage: older wallet caches", () => {
  beforeEach(() => {
    vi.resetModules();
    window.localStorage.clear();
  });

  it("drops the v1, v2 and v3 wallet entries, so no build can read another account's old balance or a ticket count", async () => {
    window.localStorage.setItem("quizball_store_wallet", JSON.stringify({ coins: 10, tickets: 3 }));
    window.localStorage.setItem("quizball_store_wallet_v2", JSON.stringify({ coins: 10 }));
    window.localStorage.setItem("quizball_store_wallet_v3", JSON.stringify({ coins: 10, tickets: 2, ticketsEnabled: false }));
    const { storage, STORAGE_KEYS } = await import("../storage");
    expect(STORAGE_KEYS.STORE_WALLET).toBe("quizball_store_wallet_v4");
    expect(storage.get(STORAGE_KEYS.STORE_WALLET, null)).toBeNull();
    expect(window.localStorage.getItem("quizball_store_wallet")).toBeNull();
    expect(window.localStorage.getItem("quizball_store_wallet_v2")).toBeNull();
    expect(window.localStorage.getItem("quizball_store_wallet_v3")).toBeNull();
  });
});
