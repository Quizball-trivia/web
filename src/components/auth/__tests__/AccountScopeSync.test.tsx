import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@/lib/types";

const server = vi.hoisted(() => ({
  getMe: vi.fn<() => Promise<User>>(),
  wallets: {} as Record<string, number>,
  ranks: {} as Record<string, number>,
  signedIn: "u-a",
  walletCalls: 0,
  rankCalls: 0,
  holdWallet: null as null | Promise<void>,
}));

vi.mock("@/lib/api/endpoints", async (orig) => ({
  ...(await orig<typeof import("@/lib/api/endpoints")>()),
  getMe: server.getMe,
}));

vi.mock("@/lib/repositories/store.repo", () => ({
  getStoreWallet: async () => {
    server.walletCalls += 1;
    const owner = server.signedIn;
    const hold = server.holdWallet;
    server.holdWallet = null;
    if (hold) await hold;
    return { coins: server.wallets[owner], tickets: 0, ticketPurchaseCooldown: { canBuy: true, nextAvailableAt: null, remainingSeconds: 0, ticketsRemainingInWindow: 5 } };
  },
  getStoreInventory: vi.fn(),
  listStoreProducts: vi.fn(),
}));

vi.mock("@/lib/repositories/ranked.repo", () => ({
  getRankedProfile: async () => {
    server.rankCalls += 1;
    return { placementStatus: "placed", rp: server.ranks[server.signedIn] };
  },
  getUserRanks: vi.fn(),
}));

import { AccountScopeSync } from "@/components/auth/AccountScopeSync";
import { useStoreWallet } from "@/lib/queries/store.queries";
import { useRankedProfile } from "@/lib/queries/ranked.queries";
import { useAuthStore } from "@/stores/auth.store";

vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));

function user(id: string): User {
  return {
    id,
    email: `${id}@example.test`,
    phone_number: null,
    phone_verified_at: null,
    role: "user",
    nickname: id,
    country: null,
    avatar_url: null,
    avatar_customization: null,
    favorite_club: null,
    preferred_language: null,
    onboarding_complete: true,
    progression: { level: 1, currentLevelXp: 0, xpForNextLevel: 100, totalXp: 0, progressPct: 0 },
    created_at: "2026-06-02T00:00:00.000Z",
  };
}

const rendered: string[] = [];

function Header() {
  const userId = useAuthStore((state) => state.user?.id ?? null);
  const wallet = useStoreWallet();
  const rank = useRankedProfile();
  const text = `${wallet.data?.coins ?? "-"}|${rank.data?.placementStatus === "placed" ? rank.data.rp : "-"}`;
  rendered.push(`${userId}:${text}`);
  return <div data-testid="header">{text}</div>;
}

function renderApp() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <AccountScopeSync />
      <Header />
    </QueryClientProvider>,
  );
  return queryClient;
}

function signInAs(id: string) {
  server.signedIn = id;
  useAuthStore.setState({ status: "authenticated", user: user(id), hasBootstrapped: true });
}

const originalBootstrap = useAuthStore.getState().bootstrap;

describe("AccountScopeSync", () => {
  beforeEach(() => {
    server.getMe.mockReset().mockResolvedValue(user("u-a"));
    server.wallets = { "u-a": 42450, "u-b": 14550 };
    server.ranks = { "u-a": 250, "u-b": 990 };
    server.walletCalls = 0;
    server.rankCalls = 0;
    server.holdWallet = null;
    signInAs("u-a");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    useAuthStore.setState({ status: "loading", user: null, hasBootstrapped: false, bootstrap: originalBootstrap });
  });

  it("swaps the wallet and rank to the new account as soon as the signed-in user changes", async () => {
    renderApp();
    await waitFor(() => expect(screen.getByTestId("header").textContent).toBe("42450|250"));

    rendered.length = 0;
    act(() => signInAs("u-b"));
    await waitFor(() => expect(screen.getByTestId("header").textContent).toBe("14550|990"));
    // Allowed: one render with the old name before the switch lands; never the new name with old values.
    const asB = rendered.filter((entry) => entry.startsWith("u-b:"));
    expect(asB.some((entry) => entry.includes("42450") || entry.includes("|250"))).toBe(false);
  });

  it("does not show another account's cached balance, even one written by another tab", async () => {
    renderApp();
    await waitFor(() => expect(screen.getByTestId("header").textContent).toBe("42450|250"));
    const cached = JSON.parse(window.localStorage.getItem("quizball_store_wallet_v3") ?? "null");
    expect(cached).toMatchObject({ ownerId: "u-a", coins: 42450 });

    server.holdWallet = new Promise(() => {});
    act(() => signInAs("u-b"));
    await waitFor(() => expect(server.holdWallet).toBeNull());
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByTestId("header").textContent).not.toContain("42450");
  });

  it("drops a balance that was still loading for the previous account", async () => {
    const queryClient = renderApp();
    await waitFor(() => expect(screen.getByTestId("header").textContent).toBe("42450|250"));

    let release!: () => void;
    server.holdWallet = new Promise<void>((resolve) => { release = resolve; });
    server.wallets["u-a"] = 99999;
    void queryClient.refetchQueries({ queryKey: ["store", "wallet"] });
    await waitFor(() => expect(server.holdWallet).toBeNull());

    act(() => signInAs("u-b"));
    await waitFor(() => expect(screen.getByTestId("header").textContent).toBe("14550|990"));
    await act(async () => { release(); await new Promise((resolve) => setTimeout(resolve, 20)); });
    expect(screen.getByTestId("header").textContent).toBe("14550|990");
    expect(JSON.parse(window.localStorage.getItem("quizball_store_wallet_v3") ?? "null")).toMatchObject({ ownerId: "u-b", coins: 14550 });
  });

  it("keeps the cache when the same account's session is refreshed", async () => {
    renderApp();
    await waitFor(() => expect(screen.getByTestId("header").textContent).toBe("42450|250"));
    const walletCalls = server.walletCalls;
    const rankCalls = server.rankCalls;

    act(() => useAuthStore.setState({ user: { ...user("u-a"), nickname: "renamed" } }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByTestId("header").textContent).toBe("42450|250");
    expect(server.walletCalls).toBe(walletCalls);
    expect(server.rankCalls).toBe(rankCalls);
  });

  it("clears the previous account's data on sign-out", async () => {
    renderApp();
    await waitFor(() => expect(screen.getByTestId("header").textContent).toBe("42450|250"));
    act(() => useAuthStore.setState({ status: "anonymous", user: null }));
    await waitFor(() => expect(screen.getByTestId("header").textContent).toBe("-|-"));
  });

  it("refreshes account state on native resume without invalidating games or a checkout", async () => {
    vi.stubEnv("NEXT_PUBLIC_NATIVE_APP", "1");
    const client = renderApp();
    await waitFor(() => expect(screen.getByTestId("header").textContent).toBe("42450|250"));
    const stale = [["store", "inventory"], ["stickers", "album", "u-a"], ["profile-items", "loadout"], ["auction", "packs", "mine"]];
    const untouched = [["auction", "packs", "purchase"], ["zone-match", "game"], ["store", "products"]];
    for (const key of [...stale, ...untouched]) client.setQueryData(key, {});
    server.wallets["u-a"] = 42150;
    server.ranks["u-a"] = 255;
    server.getMe.mockResolvedValue({ ...user("u-a"), nickname: "new name" });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
    });
    expect(server.getMe).not.toHaveBeenCalled();
    act(() => { window.dispatchEvent(new Event("quizball-resume")); });
    await waitFor(() => expect(screen.getByTestId("header").textContent).toBe("42150|255"));
    expect(useAuthStore.getState().user?.nickname).toBe("new name");
    expect(server.getMe).toHaveBeenCalledTimes(1);
    for (const key of stale) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    for (const key of untouched) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
  });

  it.each(["switch", "edit", "logout"])("ignores a late tab refresh after a local %s", async (change) => {
    vi.stubEnv("NEXT_PUBLIC_NATIVE_APP", "0");
    let release!: (value: User) => void;
    server.getMe.mockReturnValue(new Promise<User>((resolve) => { release = resolve; }));
    renderApp();
    await waitFor(() => expect(screen.getByTestId("header").textContent).toBe("42450|250"));
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      if (change === "switch") signInAs("u-b");
      if (change === "edit") useAuthStore.setState({ user: { ...user("u-a"), nickname: "edited" } });
      if (change === "logout") useAuthStore.setState({ status: "anonymous", user: null });
    });
    expect(server.getMe).toHaveBeenCalledTimes(1);
    await act(async () => { release({ ...user("u-a"), nickname: "old" }); });
    expect(useAuthStore.getState().user?.nickname).toBe(change === "switch" ? "u-b" : change === "edit" ? "edited" : undefined);
  });

  describe("a sign-in change in another tab", () => {
    const key = "sb-localref-auth-token";
    const session = (id: string, token = "t") => JSON.stringify({ access_token: token, refresh_token: "r", user: { id } });

    it("re-reads the session when another tab signs in as someone else", () => {
      const bootstrap = vi.fn(async () => {});
      useAuthStore.setState({ bootstrap });
      renderApp();
      act(() => {
        window.dispatchEvent(new StorageEvent("storage", { key, oldValue: session("sub-a"), newValue: session("sub-b") }));
      });
      expect(bootstrap).toHaveBeenCalledWith({ force: true });
    });

    it("re-reads the session when another tab signs out or clears storage", () => {
      const bootstrap = vi.fn(async () => {});
      useAuthStore.setState({ bootstrap });
      renderApp();
      act(() => {
        window.dispatchEvent(new StorageEvent("storage", { key, oldValue: session("sub-a"), newValue: null }));
        window.dispatchEvent(new StorageEvent("storage", { key: null }));
      });
      expect(bootstrap).toHaveBeenCalledTimes(2);
    });

    it("ignores a token refresh of the same account and unrelated keys", () => {
      const bootstrap = vi.fn(async () => {});
      useAuthStore.setState({ bootstrap });
      renderApp();
      act(() => {
        window.dispatchEvent(new StorageEvent("storage", { key, oldValue: session("sub-a", "t1"), newValue: session("sub-a", "t2") }));
        window.dispatchEvent(new StorageEvent("storage", { key: `${key}-code-verifier`, oldValue: null, newValue: "x" }));
        window.dispatchEvent(new StorageEvent("storage", { key: "quizball_store_wallet_v3", oldValue: null, newValue: "{}" }));
      });
      expect(bootstrap).not.toHaveBeenCalled();
    });

    it("stays on the banned screen", () => {
      const bootstrap = vi.fn(async () => {});
      useAuthStore.setState({ bootstrap, status: "banned", user: null });
      renderApp();
      act(() => {
        window.dispatchEvent(new StorageEvent("storage", { key, oldValue: session("sub-a"), newValue: session("sub-b") }));
      });
      expect(bootstrap).not.toHaveBeenCalled();
    });
  });
});
