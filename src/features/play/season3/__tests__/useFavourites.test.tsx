import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const state = vi.hoisted(() => ({
  season3: true,
  auth: { status: "authenticated", user: { id: "acc-1" } as { id: string } | null },
}));
const api = vi.hoisted(() => ({ fetchFavourites: vi.fn(), saveFavourites: vi.fn() }));

vi.mock("@/lib/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/config")>()),
  get SEASON_3_ENABLED() {
    return state.season3;
  },
}));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: Object.assign((selector: (s: typeof state.auth) => unknown) => selector(state.auth), {
    getState: () => state.auth,
  }),
}));
vi.mock("../playApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../playApi")>()),
  fetchFavourites: (...args: unknown[]) => api.fetchFavourites(...args),
  saveFavourites: (...args: unknown[]) => api.saveFavourites(...args),
}));

const { useFavourites, shouldImportFavourites, FAVOURITES_KEY, FAVOURITES_IMPORTED_BY_KEY } = await import("../useFavourites");
const { PlayApiError } = await import("../playApi");

const KNOWN = ["minuto", "pistas", "tenable", "match"];

function setup(knownSlugs: readonly string[] = KNOWN) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return renderHook(() => useFavourites(knownSlugs), { wrapper });
}

describe("shouldImportFavourites", () => {
  const never = { games: [], updatedAt: null };
  it("imports a non-empty browser list into an account that never saved one, once", () => {
    expect(shouldImportFavourites({ server: never, local: ["minuto"], importedBy: null, accountId: "a" })).toBe(true);
    expect(shouldImportFavourites({ server: never, local: ["minuto"], importedBy: "a", accountId: "a" })).toBe(true);
  });
  it("never into a second account, an account with a saved (even emptied) list, or from an empty browser", () => {
    expect(shouldImportFavourites({ server: never, local: ["minuto"], importedBy: "a", accountId: "b" })).toBe(false);
    expect(shouldImportFavourites({ server: { games: [], updatedAt: "2026-12-01T00:00:00Z" }, local: ["minuto"], importedBy: null, accountId: "a" })).toBe(false);
    expect(shouldImportFavourites({ server: { games: ["tenable"], updatedAt: "2026-12-01T00:00:00Z" }, local: ["minuto"], importedBy: null, accountId: "a" })).toBe(false);
    expect(shouldImportFavourites({ server: never, local: [], importedBy: null, accountId: "a" })).toBe(false);
  });
});

describe("useFavourites", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    state.season3 = true;
    state.auth = { status: "authenticated", user: { id: "acc-1" } };
  });
  afterEach(() => {
    window.localStorage.clear();
  });

  it("the first account imports this browser's list once (known games only) and marks the browser", async () => {
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(["minuto", "retired-game", "pistas"]));
    api.fetchFavourites.mockResolvedValue({ games: [], updatedAt: null });
    api.saveFavourites.mockImplementation(async (_owner: string, games: string[]) => ({ games, updatedAt: "2026-12-04T10:00:00Z" }));

    const { result } = setup();
    await waitFor(() => expect(result.current.favs).toEqual(["minuto", "pistas"]));
    expect(api.saveFavourites).toHaveBeenCalledTimes(1);
    expect(api.saveFavourites).toHaveBeenCalledWith("acc-1", ["minuto", "pistas"], { onlyIfNew: true });
    expect(api.fetchFavourites).toHaveBeenCalledWith("acc-1");
    expect(window.localStorage.getItem(FAVOURITES_IMPORTED_BY_KEY)).toBe("acc-1");
  });

  it("the stars wait while the browser's list is on its way into the account", async () => {
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(["minuto"]));
    api.fetchFavourites.mockResolvedValue({ games: [], updatedAt: null });
    let imported: (value: unknown) => void = () => {};
    api.saveFavourites
      .mockImplementationOnce(() => new Promise((resolve) => { imported = resolve; }))
      .mockImplementation(async (_owner: string, games: string[]) => ({ games, updatedAt: "2027-01-01T10:00:00Z" }));
    const { result } = setup();
    expect(result.current.ready).toBe(false);
    await waitFor(() => expect(api.saveFavourites).toHaveBeenCalledTimes(1));
    expect(result.current.ready).toBe(false);
    api.fetchFavourites.mockResolvedValue({ games: ["minuto"], updatedAt: "2027-01-01T09:59:59Z" });
    await act(async () => { imported({ games: ["minuto"], updatedAt: "2027-01-01T09:59:59Z" }); });
    await waitFor(() => expect(result.current.ready).toBe(true));
    act(() => result.current.toggle("pistas"));
    await waitFor(() => expect(api.saveFavourites).toHaveBeenLastCalledWith("acc-1", ["minuto", "pistas"]));
    expect(result.current.favs).toEqual(["minuto", "pistas"]);
  });

  it("two quick taps whose first save fails keep both, as the server has them", async () => {
    api.fetchFavourites.mockResolvedValue({ games: [], updatedAt: "2027-01-01T09:00:00Z" });
    api.saveFavourites.mockRejectedValueOnce(new Error("lost")).mockImplementation(async (_owner: string, games: string[]) => ({ games, updatedAt: "2027-01-01T10:00:00Z" }));
    const { result } = setup();
    await waitFor(() => expect(result.current.ready).toBe(true));
    act(() => { result.current.toggle("minuto"); });
    act(() => { result.current.toggle("pistas"); });
    await waitFor(() => expect(api.saveFavourites).toHaveBeenCalledTimes(2));
    await act(async () => { await Promise.resolve(); });
    expect(result.current.favs).toEqual(["minuto", "pistas"]);
  });

  it("a first import that failed comes along with the next star", async () => {
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(["minuto"]));
    const server = { games: [] as string[], updatedAt: null as string | null };
    api.fetchFavourites.mockImplementation(async () => ({ ...server }));
    api.saveFavourites.mockRejectedValueOnce(new PlayApiError(500)).mockImplementation(async (_owner: string, games: string[]) => { server.games = games; server.updatedAt = "2027-01-01T10:00:00Z"; return { ...server }; });
    const { result } = setup();
    await waitFor(() => expect(api.saveFavourites).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current.ready).toBe(true));
    act(() => result.current.toggle("pistas"));
    await waitFor(() => expect(server.games).toEqual(["minuto", "pistas"]));
    await waitFor(() => expect(result.current.favs).toEqual(["minuto", "pistas"]));
  });

  it("a star is added to what another tab has saved meanwhile", async () => {
    const server = { games: [] as string[], updatedAt: "2027-01-01T09:00:00Z" as string | null };
    api.fetchFavourites.mockImplementation(async () => ({ ...server }));
    api.saveFavourites.mockImplementation(async (_owner: string, games: string[]) => { server.games = games; return { ...server }; });
    const one = setup();
    const two = setup();
    await waitFor(() => expect(one.result.current.ready && two.result.current.ready).toBe(true));
    act(() => one.result.current.toggle("minuto"));
    await waitFor(() => expect(server.games).toEqual(["minuto"]));
    act(() => two.result.current.toggle("pistas"));
    await waitFor(() => expect(server.games).toEqual(["minuto", "pistas"]));
    await waitFor(() => expect(two.result.current.favs).toEqual(["minuto", "pistas"]));
  });

  it("a page left and opened again goes on in the same line of saves", async () => {
    api.fetchFavourites.mockResolvedValue({ games: [], updatedAt: "2027-01-01T09:00:00Z" });
    let first: (value: unknown) => void = () => {};
    api.saveFavourites
      .mockImplementationOnce(() => new Promise((resolve) => { first = resolve; }))
      .mockImplementation(async (_owner: string, games: string[]) => ({ games, updatedAt: "2027-01-01T10:00:00Z" }));
    const client = new QueryClient();
    const open = () => renderHook(() => useFavourites(["minuto", "pistas"]), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
    const before = open();
    await waitFor(() => expect(before.result.current.ready).toBe(true));
    act(() => before.result.current.toggle("minuto"));
    await waitFor(() => expect(api.saveFavourites).toHaveBeenCalledWith("acc-1", ["minuto"]));
    before.unmount();
    const after = open();
    act(() => after.result.current.toggle("pistas"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
    expect(api.saveFavourites).toHaveBeenCalledTimes(1);
    api.fetchFavourites.mockResolvedValue({ games: ["minuto"], updatedAt: "2027-01-01T09:30:00Z" });
    await act(async () => { first({ games: ["minuto"], updatedAt: "2027-01-01T09:30:00Z" }); });
    await waitFor(() => expect(api.saveFavourites).toHaveBeenLastCalledWith("acc-1", ["minuto", "pistas"]));
    await waitFor(() => expect(after.result.current.favs).toEqual(["minuto", "pistas"]));
  });

  it("a second account on the same browser does not import the list", async () => {
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(["minuto"]));
    window.localStorage.setItem(FAVOURITES_IMPORTED_BY_KEY, "acc-1");
    state.auth = { status: "authenticated", user: { id: "acc-2" } };
    api.fetchFavourites.mockResolvedValue({ games: [], updatedAt: null });

    const { result } = setup();
    await waitFor(() => expect(api.fetchFavourites).toHaveBeenCalled());
    await act(async () => undefined);
    expect(api.saveFavourites).not.toHaveBeenCalled();
    expect(result.current.favs).toEqual([]);
  });

  it("an account's saved list wins over the browser's (nothing is imported)", async () => {
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(["minuto", "pistas"]));
    api.fetchFavourites.mockResolvedValue({ games: ["tenable"], updatedAt: "2026-12-03T09:00:00Z" });

    const { result } = setup();
    await waitFor(() => expect(result.current.favs).toEqual(["tenable"]));
    expect(api.saveFavourites).not.toHaveBeenCalled();
  });

  it("an account that emptied its list is not refilled from the browser", async () => {
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(["minuto"]));
    api.fetchFavourites.mockResolvedValue({ games: [], updatedAt: "2026-12-03T09:00:00Z" });

    setup();
    await waitFor(() => expect(api.fetchFavourites).toHaveBeenCalled());
    await act(async () => undefined);
    expect(api.saveFavourites).not.toHaveBeenCalled();
  });

  it("an import another device beat (409) re-reads the account's list and leaves the browser unmarked", async () => {
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(["minuto"]));
    api.fetchFavourites
      .mockResolvedValueOnce({ games: [], updatedAt: null })
      .mockResolvedValue({ games: ["pistas"], updatedAt: "2026-12-04T10:00:00Z" });
    api.saveFavourites.mockRejectedValue(new PlayApiError(409));

    const { result } = setup();
    await waitFor(() => expect(result.current.favs).toEqual(["pistas"]));
    expect(window.localStorage.getItem(FAVOURITES_IMPORTED_BY_KEY)).toBeNull();
  });

  it("a member's tap shows at once and is undone when the save fails", async () => {
    api.fetchFavourites.mockResolvedValue({ games: ["minuto"], updatedAt: "2026-12-03T09:00:00Z" });
    let fail: (error: unknown) => void = () => undefined;
    api.saveFavourites.mockImplementation(() => new Promise((_resolve, reject) => { fail = reject; }));

    const { result } = setup();
    await waitFor(() => expect(result.current.favs).toEqual(["minuto"]));
    act(() => result.current.toggle("pistas"));
    // Shown while the save is still pending.
    await waitFor(() => expect(result.current.favs).toEqual(["minuto", "pistas"]));
    await waitFor(() => expect(api.saveFavourites).toHaveBeenCalledWith("acc-1", ["minuto", "pistas"]));
    await act(async () => fail(new PlayApiError(500)));
    await waitFor(() => expect(result.current.favs).toEqual(["minuto"]));
    expect(window.localStorage.getItem(FAVOURITES_KEY)).toBeNull();
  });

  it("a member's tap before the list loads saves nothing", async () => {
    api.fetchFavourites.mockImplementation(() => new Promise(() => undefined));
    const { result } = setup();
    act(() => result.current.toggle("pistas"));
    await act(async () => undefined);
    expect(api.saveFavourites).not.toHaveBeenCalled();
    expect(result.current.favs).toEqual([]);
  });

  it("a server with Play sync off (404) keeps the member on this browser's list: no import, no error", async () => {
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(["minuto"]));
    api.fetchFavourites.mockRejectedValue(new PlayApiError(404, "feature_disabled"));

    const { result } = setup();
    await waitFor(() => expect(api.fetchFavourites).toHaveBeenCalled());
    await waitFor(() => expect(result.current.favs).toEqual(["minuto"]));
    act(() => result.current.toggle("pistas"));
    expect(result.current.favs).toEqual(["minuto", "pistas"]);
    expect(JSON.parse(window.localStorage.getItem(FAVOURITES_KEY)!)).toEqual(["minuto", "pistas"]);
    expect(api.saveFavourites).not.toHaveBeenCalled();
    expect(api.fetchFavourites).toHaveBeenCalledTimes(1);
  });

  it("A taps twice, then B signs in while A's first save is in flight: A's queued save is dropped, B's list is never written", async () => {
    api.fetchFavourites.mockImplementation(async (owner: string) =>
      owner === "acc-1" ? { games: ["minuto"], updatedAt: "2026-12-03T09:00:00Z" } : { games: ["tenable"], updatedAt: "2026-12-03T09:00:00Z" });
    let finishFirst: (value: unknown) => void = () => undefined;
    api.saveFavourites.mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve; }));

    const { result, rerender } = setup();
    await waitFor(() => expect(result.current.favs).toEqual(["minuto"]));
    act(() => result.current.toggle("pistas"));
    await waitFor(() => expect(result.current.favs).toEqual(["minuto", "pistas"]));
    act(() => result.current.toggle("tenable"));
    await waitFor(() => expect(api.saveFavourites).toHaveBeenCalledTimes(1));

    state.auth = { status: "authenticated", user: { id: "acc-2" } };
    rerender();
    await waitFor(() => expect(result.current.favs).toEqual(["tenable"]));
    await act(async () => finishFirst({ games: ["minuto", "pistas"], updatedAt: "2026-12-04T10:00:00Z" }));
    await act(async () => undefined);

    expect(api.saveFavourites).toHaveBeenCalledTimes(1);
    expect(api.saveFavourites).toHaveBeenCalledWith("acc-1", ["minuto", "pistas"]);
    expect(api.saveFavourites.mock.calls.some(([owner]) => owner === "acc-2")).toBe(false);
    expect(result.current.favs).toEqual(["tenable"]);
  });

  it("a save the server refuses as account_mismatch is dropped without retry and leaves the signed-in account's list alone", async () => {
    api.fetchFavourites.mockImplementation(async (owner: string) =>
      owner === "acc-1" ? { games: ["minuto"], updatedAt: "2026-12-03T09:00:00Z" } : { games: ["tenable"], updatedAt: "2026-12-03T09:00:00Z" });
    let refuse: (error: unknown) => void = () => undefined;
    api.saveFavourites.mockImplementationOnce(() => new Promise((_resolve, reject) => { refuse = reject; }));

    const { result, rerender } = setup();
    await waitFor(() => expect(result.current.favs).toEqual(["minuto"]));
    act(() => result.current.toggle("pistas"));
    await waitFor(() => expect(api.saveFavourites).toHaveBeenCalledTimes(1));
    state.auth = { status: "authenticated", user: { id: "acc-2" } };
    rerender();
    await waitFor(() => expect(result.current.favs).toEqual(["tenable"]));
    const reads = api.fetchFavourites.mock.calls.length;

    await act(async () => refuse(new PlayApiError(409, "account_mismatch")));
    await act(async () => undefined);
    expect(api.saveFavourites).toHaveBeenCalledTimes(1);
    expect(result.current.favs).toEqual(["tenable"]);
    expect(api.fetchFavourites.mock.calls.length).toBe(reads);
  });

  it("guests keep favourites in this browser only", async () => {
    state.auth = { status: "unauthenticated", user: null };
    const { result } = setup();
    act(() => result.current.toggle("minuto"));
    expect(result.current.favs).toEqual(["minuto"]);
    expect(JSON.parse(window.localStorage.getItem(FAVOURITES_KEY)!)).toEqual(["minuto"]);
    expect(api.fetchFavourites).not.toHaveBeenCalled();
  });

  it("without the Season 3 flag a member stays on this browser's list (today's behaviour)", async () => {
    state.season3 = false;
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(["minuto"]));
    const { result } = setup();
    expect(result.current.favs).toEqual(["minuto"]);
    await act(async () => undefined);
    expect(api.fetchFavourites).not.toHaveBeenCalled();
    expect(api.saveFavourites).not.toHaveBeenCalled();
  });
});
