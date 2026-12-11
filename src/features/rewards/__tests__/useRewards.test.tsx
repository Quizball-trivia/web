import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { RewardsState } from "../rewards.api";
import { useAuthStore } from "@/stores/auth.store";
import { ACCOUNT_MISMATCH } from "../rewards.api";
import { REWARDS_QUERY_KEY, rewardsQueryKey, useRewardsState } from "../useRewards";

const api = vi.hoisted(() => ({ fetchRewards: vi.fn() }));
vi.mock("../rewards.api", async (orig) => ({ ...(await orig<typeof import("../rewards.api")>()), ...api }));
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));

const stateFor = (days: number) => ({ enabled: true, streak: { days } }) as unknown as RewardsState;
const signIn = (id: string) => act(() => { useAuthStore.setState({ status: "authenticated", user: { id } as never }); });

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, ...renderHook(() => useRewardsState(), { wrapper }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  signIn("user-a");
});

describe("useRewardsState is cached per account", () => {
  it("after an account switch, B never sees A's state; switching back serves A's again", async () => {
    let releaseB!: (state: RewardsState) => void;
    api.fetchRewards
      .mockResolvedValueOnce(stateFor(9))
      .mockReturnValueOnce(new Promise<RewardsState>((resolve) => { releaseB = resolve; }));
    const { result, client } = mount();
    await waitFor(() => expect(result.current?.streak.days).toBe(9));

    signIn("user-b");
    expect(result.current).toBeNull();
    await act(async () => { releaseB(stateFor(2)); });
    await waitFor(() => expect(result.current?.streak.days).toBe(2));
    expect(client.getQueryData(rewardsQueryKey("user-a"))).toMatchObject({ streak: { days: 9 } });
    expect(client.getQueryData(rewardsQueryKey("user-b"))).toMatchObject({ streak: { days: 2 } });

    api.fetchRewards.mockResolvedValue(stateFor(9));
    signIn("user-a");
    expect(result.current?.streak.days).toBe(9);
  });

  it("asks for the viewer the query is keyed by; a reply for another account is never cached or retried", async () => {
    api.fetchRewards.mockResolvedValue(ACCOUNT_MISMATCH);
    const client = new QueryClient({ defaultOptions: { queries: { retry: 3, retryDelay: 1 } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useRewardsState(), { wrapper });
    await waitFor(() => expect(client.getQueryState(rewardsQueryKey("user-a"))?.status).toBe("error"));
    expect(api.fetchRewards).toHaveBeenCalledTimes(1);
    expect(api.fetchRewards).toHaveBeenCalledWith(undefined, "user-a");
    expect(client.getQueryData(rewardsQueryKey("user-a"))).toBeUndefined();
    expect(result.current).toBeNull();
  });

  it("signed out: nothing is served", async () => {
    api.fetchRewards.mockResolvedValue(stateFor(9));
    const { result } = mount();
    await waitFor(() => expect(result.current).not.toBeNull());
    act(() => { useAuthStore.setState({ status: "anonymous", user: null }); });
    expect(result.current).toBeNull();
  });

  it("invalidating the shared prefix still refreshes every account's state", async () => {
    api.fetchRewards.mockResolvedValue(stateFor(9));
    const { client, result } = mount();
    await waitFor(() => expect(result.current).not.toBeNull());
    await act(async () => { await client.invalidateQueries({ queryKey: REWARDS_QUERY_KEY }); });
    expect(api.fetchRewards).toHaveBeenCalledTimes(2);
  });
});
