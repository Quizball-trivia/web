import { beforeEach, describe, expect, it, vi } from "vitest";

describe("storage: older wallet caches", () => {
  beforeEach(() => {
    vi.resetModules();
    window.localStorage.clear();
  });

  it("drops the v1 and v2 wallet entries, so no build can read another account's old balance", async () => {
    window.localStorage.setItem("quizball_store_wallet", JSON.stringify({ coins: 10, tickets: 3 }));
    window.localStorage.setItem("quizball_store_wallet_v2", JSON.stringify({ coins: 10 }));
    const { storage, STORAGE_KEYS } = await import("../storage");
    expect(storage.get(STORAGE_KEYS.STORE_WALLET, null)).toBeNull();
    expect(window.localStorage.getItem("quizball_store_wallet")).toBeNull();
    expect(window.localStorage.getItem("quizball_store_wallet_v2")).toBeNull();
  });
});
