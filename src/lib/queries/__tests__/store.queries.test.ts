import { beforeEach, describe, expect, it, vi } from "vitest";

const repo = vi.hoisted(() => ({
  getStoreWallet: vi.fn(),
}));
const flags = vi.hoisted(() => ({ season3: false }));

vi.mock("@/lib/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/config")>()),
  get SEASON_3_ENABLED() {
    return flags.season3;
  },
}));

vi.mock("@/lib/repositories/store.repo", () => ({
  getStoreWallet: repo.getStoreWallet,
  getStoreInventory: vi.fn(),
  listStoreProducts: vi.fn(),
}));

import { getStoreWalletQuery } from "../store.queries";
import { STORAGE_KEYS } from "@/utils/storage";
import { useAuthStore } from "@/stores/auth.store";

describe("store wallet cache", () => {
  beforeEach(() => {
    localStorage.clear();
    repo.getStoreWallet.mockReset();
    flags.season3 = false;
    useAuthStore.setState({ user: { id: "user-1" } } as never);
  });

  it("ignores the ticket-era cache entries", () => {
    for (const key of ["quizball_store_wallet", "quizball_store_wallet_v3"]) {
      localStorage.setItem(
        key,
        JSON.stringify({ coins: 999, tickets: 3, ticketPurchaseCooldown: { canBuy: true }, updatedAt: Date.now() }),
      );
      expect(STORAGE_KEYS.STORE_WALLET).not.toBe(key);
    }

    expect(getStoreWalletQuery().initialData).toBeUndefined();
  });

  it("seeds coins only, even when a cached entry carries extra fields", () => {
    const updatedAt = Date.now() - 1_000;
    localStorage.setItem(STORAGE_KEYS.STORE_WALLET, JSON.stringify({ ownerId: "user-1", coins: 120, tickets: 0, updatedAt }));

    const query = getStoreWalletQuery();
    expect(query.initialData).toEqual({ coins: 120 });
    expect(query.initialDataUpdatedAt).toBe(updatedAt);
  });

  it("rejects a cached entry without numeric coins", () => {
    localStorage.setItem(STORAGE_KEYS.STORE_WALLET, JSON.stringify({ tickets: 5, updatedAt: Date.now() }));

    expect(getStoreWalletQuery().initialData).toBeUndefined();
  });

  it("drops retired ticket and premium fields from the API response before caching", async () => {
    repo.getStoreWallet.mockResolvedValue({
      coins: 340,
      tickets: 5,
      ticketsEnabled: false,
      ticketPurchaseCooldown: { canBuy: true, nextAvailableAt: null, remainingSeconds: 0, ticketsRemainingInWindow: 5 },
      premium: { active: true, plan: "month", state: "active", paidUntil: null, cancelAtEnd: false },
    });

    const wallet = await getStoreWalletQuery().queryFn();

    expect(wallet).toEqual({ coins: 340 });
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.STORE_WALLET) ?? "null");
    expect(stored).toEqual({ ownerId: "user-1", coins: 340, updatedAt: expect.any(Number) });
  });

  it("never shows another account's cached balance, with Season 3 off too", () => {
    localStorage.setItem(STORAGE_KEYS.STORE_WALLET, JSON.stringify({ ownerId: "someone-else", coins: 900, updatedAt: Date.now() }));

    expect(getStoreWalletQuery().initialData).toBeUndefined();
  });

  it("accepts a wallet response without any ticket field", async () => {
    repo.getStoreWallet.mockResolvedValue({ coins: 12 });

    expect(await getStoreWalletQuery().queryFn()).toEqual({ coins: 12 });
  });

  it("with Season 3 on, caches coins under the signed-in owner only and keeps the debt out of storage", async () => {
    flags.season3 = true;
    useAuthStore.setState({ user: { id: "owner-1" } } as never);
    repo.getStoreWallet.mockResolvedValue({ coins: 75, coinDebt: 12.5, tickets: 5 });

    expect(await getStoreWalletQuery().queryFn()).toEqual({ coins: 75, coinDebt: 12.5 });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.STORE_WALLET) ?? "null")).toEqual({
      ownerId: "owner-1",
      coins: 75,
      updatedAt: expect.any(Number),
    });
    expect(getStoreWalletQuery().initialData).toEqual({ coins: 75 });

    useAuthStore.setState({ user: { id: "owner-2" } } as never);
    expect(getStoreWalletQuery().initialData).toBeUndefined();
    useAuthStore.setState({ user: null } as never);
  });
});
