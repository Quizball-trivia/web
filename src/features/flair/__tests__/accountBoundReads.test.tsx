import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/api";
import { useAuthStore } from "@/stores/auth.store";

const api = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock("@/lib/api/client", () => api);
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));

const { fetchLoadout, loadoutKey, useIdentityLoadout } = await import("../api");
const { cardAnimationLockerKey, useCardAnimationLocker } = await import("@/features/card-animations/api");

const LOADOUT = "/api/v1/profile-items/loadout";
const CARDS = "/api/v1/profile-items/card-animations";
const loadoutBody = { enabled: true, badgesEnabled: true, pins: [], frame: { equipped: null, owned: [] }, title: { equipped: null, owned: [] }, stadium: { equipped: null, owned: [] } };
const cardsBody = { enabled: true, owned: [], equipped: "classic", on: false };
const mismatch = () => new ApiError("account mismatch", 409, { code: "account_mismatch" });

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 1 } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = renderHook(() => ({ ...useIdentityLoadout(), cards: useCardAnimationLocker() }), { wrapper });
  return { client, ...hook };
}

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ status: "authenticated", user: { id: "member-a" } as never });
});

describe("the identity loadout and card-animation locker are read for one account", () => {
  it("each read names its account (X-Expected-User) and lands under that account's key", async () => {
    api.apiFetch.mockImplementation(async (_m: string, path: string) => (path === LOADOUT ? loadoutBody : cardsBody));
    const { result, client } = mount();
    await waitFor(() => expect(result.current.loadout).not.toBeNull());
    await waitFor(() => expect(result.current.cards.locker).not.toBeNull());
    expect(api.apiFetch).toHaveBeenCalledWith("get", LOADOUT, { headers: { "X-Expected-User": "member-a" } });
    expect(api.apiFetch).toHaveBeenCalledWith("get", CARDS, { headers: { "X-Expected-User": "member-a" } });
    expect(client.getQueryData(loadoutKey("member-a"))).toEqual(loadoutBody);
    expect(client.getQueryData(cardAnimationLockerKey("member-a"))).toMatchObject({ on: false });
  });

  it("another account's session signed the read (the server refuses it): no data for A, not retried, not a failure", async () => {
    // Account B signed in while A's reads were resolving their token: the server answers 409 account_mismatch.
    api.apiFetch.mockImplementation(async () => { throw mismatch(); });
    const { result, client } = mount();
    await waitFor(() => expect(api.apiFetch).toHaveBeenCalledTimes(2));
    await new Promise((r) => setTimeout(r, 50));
    expect(api.apiFetch).toHaveBeenCalledTimes(2);
    expect(result.current.loadout).toBeNull();
    expect(result.current.failed).toBe(false);
    expect(result.current.cards.locker).toBeNull();
    expect(result.current.cards.failed).toBe(false);
    expect(client.getQueryData(loadoutKey("member-a"))).toBeUndefined();
    expect(client.getQueryData(cardAnimationLockerKey("member-a"))).toBeUndefined();
  });

  it("a prefetch with the shared reader (card frames) names the key's account too", async () => {
    api.apiFetch.mockResolvedValue(loadoutBody);
    const client = new QueryClient();
    await client.prefetchQuery({ queryKey: loadoutKey("member-b"), queryFn: fetchLoadout });
    expect(api.apiFetch).toHaveBeenCalledWith("get", LOADOUT, { headers: { "X-Expected-User": "member-b" } });
  });
});
