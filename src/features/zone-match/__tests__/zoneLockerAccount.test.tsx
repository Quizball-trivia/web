import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { ApiError } from "@/lib/api/api";
import { useAuthStore } from "@/stores/auth.store";
import { LOCKER_KEY, useZoneLocker } from "../api/zoneItems";
import { setBallStyle, useBallStyle } from "../zoneMatch.ballSkin";

const api = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock("@/lib/api/client", () => api);
vi.mock("@/lib/config", async (orig) => ({ ...(await orig<typeof import("@/lib/config")>()), SEASON_3_ENABLED: true }));

const signIn = (id: string) => act(() => { useAuthStore.setState({ status: "authenticated", user: { id } as never }); });
const lockerWith = (ball: string) => ({ enabled: true, helplines: {}, owned: { ball: [ball], tifo: [], celebration: [] }, equipped: { ball, tifo: "matchday-mix", celebration: "classic" } });

function mount(enabled = true, client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, ...renderHook(() => ({ ...useZoneLocker(enabled), ball: useBallStyle() }), { wrapper }) };
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  signIn("member-b");
  act(() => setBallStyle("classic"));
  signIn("member-a");
});

describe("the Kick Off locker is per account", () => {
  it("each read names its account", async () => {
    api.apiFetch.mockResolvedValue(lockerWith("road-ball"));
    const { result } = mount();
    await waitFor(() => expect(result.current.locker).not.toBeNull());
    expect(api.apiFetch).toHaveBeenCalledWith("get", "/api/v1/zone-match/locker", { headers: { "X-Expected-User": "member-a" } });
    expect(result.current.ball).toBe("road-ball");
  });

  it("a read started as A that returns after B signed in never sets B's ball", async () => {
    let releaseA!: (v: unknown) => void;
    let releaseB!: (v: unknown) => void;
    api.apiFetch
      .mockReturnValueOnce(new Promise((r) => { releaseA = r; }))
      .mockReturnValueOnce(new Promise((r) => { releaseB = r; }));
    const { result, client } = mount();
    signIn("member-b");
    await act(async () => { releaseA(lockerWith("road-ball-live")); });
    expect(result.current.ball).toBe("classic");
    expect(window.localStorage.getItem("zm-ball-style:member-b")).toBe("classic");
    expect(result.current.locker).toBeNull();
    // A's answer stays A's.
    await waitFor(() => expect(client.getQueryData([...LOCKER_KEY, "member-a"])).toMatchObject({ equipped: { ball: "road-ball-live" } }));
    await act(async () => { releaseB(lockerWith("explorer")); });
    await waitFor(() => expect(result.current.ball).toBe("explorer"));
  });

  it("a read another account signed is dropped, not retried and not a failure", async () => {
    api.apiFetch.mockRejectedValue(new ApiError("account mismatch", 409, { code: "account_mismatch" }));
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useZoneLocker(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(api.apiFetch).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({ locker: null, failed: false });
  });

  it("the shared prefix still refreshes the locker; guests read nothing", async () => {
    api.apiFetch.mockResolvedValue(lockerWith("road-ball"));
    const { client, result } = mount();
    await waitFor(() => expect(result.current.locker).not.toBeNull());
    await act(async () => { await client.invalidateQueries({ queryKey: ["zone-match", "locker"] }); });
    expect(api.apiFetch).toHaveBeenCalledTimes(2);

    api.apiFetch.mockClear();
    act(() => { useAuthStore.setState({ status: "anonymous", user: null }); });
    expect(result.current.locker).toBeNull();
    expect(api.apiFetch).not.toHaveBeenCalled();
  });

  it("a disabled locker (the sandbox) never writes a cached locker's ball; an enabled one still does", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData([...LOCKER_KEY, "member-a"], lockerWith("road-ball"));
    api.apiFetch.mockResolvedValue(lockerWith("road-ball"));
    const off = mount(false, client);
    expect(off.result.current.locker).toBeNull();
    expect(off.result.current.ball).toBe("classic");
    expect(window.localStorage.getItem("zm-ball-style:member-a")).not.toBe("road-ball");
    expect(api.apiFetch).not.toHaveBeenCalled();
    off.unmount();

    const on = mount(true, client);
    await waitFor(() => expect(on.result.current.ball).toBe("road-ball"));
    expect(on.result.current.locker).not.toBeNull();
  });
});
