import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/api";
import { useAuthStore } from "@/stores/auth.store";
import type { RoadResponse } from "../model";
import { ROAD_QUERY_KEY, roadQueryKey, useRoad } from "../useRoad";
import { serverRoad } from "./serverRoad.fixture";

const api = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock("@/lib/api/client", () => api);
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true, SEASON_ROAD_ENABLED: true }));

const signIn = (id: string) => act(() => { useAuthStore.setState({ status: "authenticated", user: { id } as never }); });

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, ...renderHook(() => useRoad(), { wrapper }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  signIn("member-a");
});

describe("useRoad", () => {
  it("reads the server's Road and works out the progress from it", async () => {
    api.apiFetch.mockResolvedValue(serverRoad());
    const { result } = mount();
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.road).not.toBeNull());
    expect(api.apiFetch).toHaveBeenCalledWith("get", "/api/v1/season-road/me", { headers: { "X-Expected-User": "member-a" } });
    expect(result.current).toMatchObject({ member: true, off: false, loading: false, viewer: "member-a" });
    expect(result.current.road!.level).toBe(5);
    expect(result.current.progress!.nextItem!.level).toBe(8);
  });

  it("is cached per account: after a switch, B never sees A's Road; switching back serves A's again", async () => {
    let releaseB!: (road: RoadResponse) => void;
    api.apiFetch
      .mockResolvedValueOnce(serverRoad({ level: 5, xp: 600 }))
      .mockReturnValueOnce(new Promise<RoadResponse>((resolve) => { releaseB = resolve; }));
    const { result, client } = mount();
    await waitFor(() => expect(result.current.road?.level).toBe(5));

    signIn("member-b");
    expect(result.current.road).toBeNull();
    expect(result.current.loading).toBe(true);
    await act(async () => { releaseB(serverRoad({ level: 2, xp: 150 })); });
    await waitFor(() => expect(result.current.road?.level).toBe(2));
    expect(client.getQueryData(roadQueryKey("member-a"))).toMatchObject({ level: 5 });
    expect(client.getQueryData(roadQueryKey("member-b"))).toMatchObject({ level: 2 });

    api.apiFetch.mockResolvedValue(serverRoad({ level: 5, xp: 600 }));
    signIn("member-a");
    expect(result.current.road?.level).toBe(5);
    await act(async () => { await client.invalidateQueries({ queryKey: ROAD_QUERY_KEY }); });
  });

  it("switched off on the server: no Road, nothing shown", async () => {
    api.apiFetch.mockResolvedValue({ enabled: false });
    const { result } = mount();
    await waitFor(() => expect(result.current.off).toBe(true));
    expect(result.current.serverDisabled).toBe(true);
    expect(result.current.road).toBeNull();
    expect(result.current.failed).toBe(false);
  });

  it("a season without a Road reads as off", async () => {
    api.apiFetch.mockResolvedValue(serverRoad({ roadSeason: null }));
    const { result } = mount();
    await waitFor(() => expect(result.current.off).toBe(true));
  });

  it("a refused read (403: no Road for this account) is off, not a failure; a server error offers a retry", async () => {
    api.apiFetch.mockRejectedValueOnce(new ApiError("forbidden", 403, null));
    const first = mount();
    await waitFor(() => expect(first.result.current.off).toBe(true));
    expect(first.result.current.serverDisabled).toBe(false);
    expect(first.result.current.failed).toBe(false);

    // A server error is retried (twice, with backoff) before the page offers its own retry.
    api.apiFetch.mockRejectedValue(new ApiError("boom", 500, null));
    const second = mount();
    await waitFor(() => expect(second.result.current.failed).toBe(true), { timeout: 6000 });
    expect(second.result.current.off).toBe(false);
    expect(api.apiFetch).toHaveBeenCalledTimes(4);
  }, 10_000);

  it("guests are never read: no Road, the sign-up pitch", () => {
    act(() => { useAuthStore.setState({ status: "anonymous", user: null }); });
    const { result } = mount();
    expect(result.current).toMatchObject({ road: null, member: false, loading: false, off: false });
    expect(api.apiFetch).not.toHaveBeenCalled();
  });

  it("each read names its account; one another account signed is dropped, never retried or shown as a failure", async () => {
    api.apiFetch.mockRejectedValue(new ApiError("account mismatch", 409, { code: "account_mismatch" }));
    const { result } = mount();
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(api.apiFetch).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({ road: null, failed: false });
  });
});
