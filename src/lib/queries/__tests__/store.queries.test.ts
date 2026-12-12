import { beforeEach, describe, expect, it, vi } from "vitest";

const repo = vi.hoisted(() => ({
  getStoreWallet: vi.fn(),
}));

vi.mock("@/lib/repositories/store.repo", () => ({
  getStoreWallet: repo.getStoreWallet,
  getStoreInventory: vi.fn(),
  listStoreProducts: vi.fn(),
}));

import { getStoreWalletQuery } from "../store.queries";
import { STORAGE_KEYS } from "@/utils/storage";

describe("store wallet cache", () => {
  beforeEach(() => {
    localStorage.clear();
    repo.getStoreWallet.mockReset();
  });

  it("ignores the legacy ticket-era cache entry", () => {
    localStorage.setItem(
      "quizball_store_wallet",
      JSON.stringify({ coins: 999, tickets: 3, ticketPurchaseCooldown: { canBuy: true }, updatedAt: Date.now() }),
    );

    expect(STORAGE_KEYS.STORE_WALLET).not.toBe("quizball_store_wallet");
    expect(getStoreWalletQuery().initialData).toBeUndefined();
  });

  it("seeds coins only, even when a cached entry carries extra fields", () => {
    const updatedAt = Date.now() - 1_000;
    localStorage.setItem(STORAGE_KEYS.STORE_WALLET, JSON.stringify({ coins: 120, tickets: 0, updatedAt }));

    const query = getStoreWalletQuery();
    expect(query.initialData).toEqual({ coins: 120 });
    expect(query.initialDataUpdatedAt).toBe(updatedAt);
  });

  it("rejects a cached entry without numeric coins", () => {
    localStorage.setItem(STORAGE_KEYS.STORE_WALLET, JSON.stringify({ tickets: 5, updatedAt: Date.now() }));

    expect(getStoreWalletQuery().initialData).toBeUndefined();
  });

  it("drops deprecated ticket fields from the API response before caching", async () => {
    repo.getStoreWallet.mockResolvedValue({
      coins: 340,
      tickets: 5,
      ticketPurchaseCooldown: { canBuy: true, nextAvailableAt: null, remainingSeconds: 0, ticketsRemainingInWindow: 5 },
    });

    const wallet = await getStoreWalletQuery().queryFn();

    expect(wallet).toEqual({ coins: 340 });
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.STORE_WALLET) ?? "null");
    expect(stored).toEqual({ coins: 340, updatedAt: expect.any(Number) });
  });
});
