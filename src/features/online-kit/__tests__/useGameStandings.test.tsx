import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const flags = vi.hoisted(() => ({ season3: true }));
vi.mock("@/lib/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/config")>()),
  get SEASON_3_ENABLED() { return flags.season3; },
  API_BASE_URL: "https://api.test",
}));
// The account the server sees behind the session: `session.owner`, or (null) whoever the auth store shows.
const session = vi.hoisted(() => ({ owner: null as string | null }));
vi.mock("@/lib/auth/supabase", () => ({ getSupabaseAccessToken: async () => "token" }));
const rankState = vi.hoisted(() => ({ value: { season: { number: 3 }, games: ["tenable", "zone_match"], placementGames: 3 } as unknown }));
vi.mock("../useRankState", () => ({ fetchRankState: async () => rankState.value }));

import { useAuthStore } from "@/stores/auth.store";
import { setStandingsRetryForTests, standingsBySlug, useGameStandings, useProfileStandings } from "../useGameStandings";

const signIn = (id: string) => useAuthStore.setState({ status: "authenticated", user: { id } as never });

const bands = [{ tier: "Academy", minRp: 0 }];
const standing = (game: string, rp?: number) => ({ game, season: 3, placed: rp !== undefined, placement: { played: rp === undefined ? 0 : 3, needed: 3 }, ...(rp !== undefined ? { rp, tier: "Academy", rank: 5 } : {}), games: 0, wins: 0, draws: 0, losses: 0, bands });

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const serverViewer = () => session.owner ?? useAuthStore.getState().user?.id ?? null;
/** Like the server: another player's answer names its caller (`viewerId`), an own standing its account (`userId`). */
const json = (body: unknown, status = 200, as = serverViewer()) => {
  const stamped = body && typeof body === "object" && status === 200
    ? "visibility" in body ? { viewerId: as, ...body } : "placement" in body ? { userId: as, ...body } : body
    : body;
  return Promise.resolve(new Response(JSON.stringify(stamped), { status, headers: { "Content-Type": "application/json" } }));
};
const calls = () => fetchMock.mock.calls.map(([url]) => String(url));

beforeEach(() => {
  flags.season3 = true;
  rankState.value = { season: { number: 3 }, games: ["tenable", "zone_match"], placementGames: 3 };
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  session.owner = null;
  setStandingsRetryForTests([5, 5, 5]);
  signIn("viewer-1");
});
afterEach(() => {
  vi.unstubAllGlobals();
  setStandingsRetryForTests(null);
});

describe("useProfileStandings", () => {
  it("another player: one read of their games, keyed by play slug (Kick Off from zone_match); unknown keys dropped", async () => {
    fetchMock.mockImplementation(() => json({ visibility: "everyone", visible: true, season: 3, games: [standing("tenable", 640), standing("zone_match"), standing("some_future_game", 10)] }));
    const { result } = renderHook(() => useProfileStandings("user-2", false));
    await waitFor(() => expect(Object.keys(result.current.games)).toEqual(["tenable", "match"]));
    expect(result.current.hidden).toBeNull();
    expect(result.current.games.tenable).toMatchObject({ placed: true, rp: 640, rank: 5 });
    expect(calls()).toEqual(["https://api.test/api/v1/rank/users/user-2/games"]);
  });

  it("hidden by the owner's Stats visibility: no games, the visibility they chose", async () => {
    fetchMock.mockImplementation(() => json({ visibility: "friends", visible: false, season: null, games: [] }));
    const { result } = renderHook(() => useProfileStandings("user-3", false));
    await waitFor(() => expect(result.current.hidden).toBe("friends"));
    expect(result.current.games).toEqual({});
  });

  it("refused (profile switched off, not found): nothing, not hidden", async () => {
    fetchMock.mockImplementation(() => json({ code: "feature_disabled" }, 403));
    const { result } = renderHook(() => useProfileStandings("user-4", false));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(result.current).toEqual({ games: {}, hidden: null });
  });

  it("own profile: the /me reads as before (plus Kick Off while zone_match is listed), never the other-player read", async () => {
    fetchMock.mockImplementation((url) => json(standing(String(url).includes("zone_match") ? "zone_match" : "tenable", 500)));
    const { result } = renderHook(() => useProfileStandings("me", true));
    await waitFor(() => expect(Object.keys(result.current.games).sort()).toEqual(["match", "tenable"]));
    expect(calls().sort()).toEqual(["https://api.test/api/v1/rank/games/tenable/me", "https://api.test/api/v1/rank/games/zone_match/me"]);
    expect(calls().some((url) => url.includes("/rank/users/"))).toBe(false);
  });

  it("distinguishes a rate-limited rank from a confirmed unplayed game", async () => {
    fetchMock.mockImplementation((url) => String(url).includes("zone_match") ? json({}, 429) : json(null));
    const { result } = renderHook(() => useProfileStandings("me", true));
    await waitFor(() => expect(result.current.games).toStrictEqual({ tenable: null }));
    expect(result.current.games).not.toHaveProperty("match");
  });

  it("keeps the legacy Kick Off table available if only the replacing Grid board failed", async () => {
    rankState.value = { season: { number: 3 }, games: ["football_grid"], placementGames: 3 };
    fetchMock.mockImplementation(() => json({}, 429));
    const { result } = renderHook(() => useProfileStandings("viewer-1", true, true));
    await waitFor(() => expect(result.current.retry).toBeDefined());
    expect(result.current.gridUnavailable).toBe(true);
    expect(result.current.matchUnavailable).toBeFalsy();
  });

  it("can recover from failed discovery without remounting the profile", async () => {
    rankState.value = null;
    const { result } = renderHook(() => useProfileStandings("viewer-1", true, true));
    await waitFor(() => expect(result.current.retry).toBeDefined());
    expect(fetchMock).not.toHaveBeenCalled();
    rankState.value = { season: { number: 3 }, games: ["zone_match"], placementGames: 3 };
    fetchMock.mockImplementation(() => json(standing("zone_match", 482)));
    act(() => { result.current.retry!(); });
    await waitFor(() => expect(result.current.games.match?.rp).toBe(482));
    expect(result.current.retry).toBeUndefined();
  });

  it("holds back legacy ranks during discovery and retries just the profile boards", async () => {
    rankState.value = { season: { number: 3 }, games: ["tenable", "zone_match", "football_grid"], placementGames: 3 };
    fetchMock.mockImplementation(url => String(url).includes("zone_match") ? json({}, 429) : json(null));
    const { result } = renderHook(() => useProfileStandings("viewer-1", true, true));
    expect(result.current.pending).toBe(true);
    await waitFor(() => expect(result.current.retry).toBeDefined());
    expect(result.current.games).toEqual({ "mini-football-grid": null });
    fetchMock.mockImplementation(url => json(String(url).includes("zone_match") ? standing("zone_match", 1011) : null));
    act(() => result.current.retry!());
    expect(result.current.pending).toBe(true);
    await waitFor(() => expect(result.current.games.match?.rp).toBe(1011));
    expect(result.current.retry).toBeUndefined();
    expect(calls()).toHaveLength(4);
    expect(calls().some(url => url.includes("/tenable/"))).toBe(false);
  });

  it("own profile with nothing listed: no reads at all", async () => {
    rankState.value = { season: null, games: [], placementGames: 3 };
    const { result } = renderHook(() => useProfileStandings("me", true));
    await new Promise((r) => setTimeout(r, 20));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current).toEqual({ games: {}, hidden: null });
  });

  it("Season 3 flag off: nothing is read", async () => {
    flags.season3 = false;
    const other = renderHook(() => useProfileStandings("user-5", false));
    const self = renderHook(() => useProfileStandings("me", true));
    await new Promise((r) => setTimeout(r, 20));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(other.result.current).toEqual({ games: {}, hidden: null });
    expect(self.result.current).toEqual({ games: {}, hidden: null });
  });
});

describe("standingsBySlug", () => {
  it("maps Tic Tac Toe's football_grid and room game ids to their slugs", () => {
    expect(Object.keys(standingsBySlug([standing("football_grid"), standing("aproximado")]))).toEqual(["mini-football-grid", "daily-statSniper"]);
  });
});

describe("useProfileStandings across a viewer change on the same profile", () => {
  const visibleBody = { visibility: "friends", visible: true, season: 3, games: [standing("tenable", 640)] };
  const hiddenBody = { visibility: "friends", visible: false, season: null, games: [] };

  it("friend, then a stranger signs in: the friend's ranks are dropped at once and the stranger gets the hidden state", async () => {
    signIn("friend");
    fetchMock.mockImplementation(() => json(visibleBody));
    const { result } = renderHook(() => useProfileStandings("owner", false));
    await waitFor(() => expect(result.current.games.tenable).toMatchObject({ rp: 640 }));

    let answer: (r: Response) => void = () => {};
    fetchMock.mockImplementation(() => new Promise((resolve) => { answer = resolve; }));
    act(() => signIn("stranger"));
    // Until the stranger's own answer is in, nothing of the friend's read is shown.
    expect(result.current).toEqual({ games: {}, hidden: null });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await act(async () => { answer(await json(hiddenBody)); });
    await waitFor(() => expect(result.current.hidden).toBe("friends"));
    expect(result.current.games).toEqual({});
  });

  it("a friend's read still in flight when the viewer changes is never shown to the new viewer", async () => {
    let friendAnswer: (r: Response) => void = () => {};
    fetchMock.mockImplementationOnce(() => new Promise((resolve) => { friendAnswer = resolve; }));
    fetchMock.mockImplementation(() => json(hiddenBody));
    signIn("friend");
    const { result } = renderHook(() => useProfileStandings("owner", false));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    act(() => signIn("stranger"));
    await waitFor(() => expect(result.current.hidden).toBe("friends"));
    await act(async () => { friendAnswer(await json(visibleBody, 200, "friend")); });
    expect(result.current).toEqual({ games: {}, hidden: "friends" });
  });

  it("signing out on the profile: nothing shown, nothing read", async () => {
    signIn("friend");
    fetchMock.mockImplementation(() => json(visibleBody));
    const { result } = renderHook(() => useProfileStandings("owner", false));
    await waitFor(() => expect(result.current.games.tenable).toBeDefined());
    act(() => useAuthStore.setState({ status: "anonymous", user: null }));
    expect(result.current).toEqual({ games: {}, hidden: null });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("own standings across an account switch", () => {
  it("self profile: the new account's own reads replace the previous account's, never shown in between", async () => {
    signIn("account-a");
    fetchMock.mockImplementation(() => json(standing("tenable", 640)));
    const { result } = renderHook(() => useProfileStandings("account-a", true));
    await waitFor(() => expect(result.current.games.tenable).toMatchObject({ rp: 640 }));

    let answer: (r: Response) => void = () => {};
    const pending = new Promise<Response>((resolve) => { answer = resolve; });
    fetchMock.mockImplementation(() => pending.then((r) => r.clone()));
    act(() => signIn("account-b"));
    expect(result.current.games).toEqual({});
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(2));
    await act(async () => { answer(await json(standing("tenable", 120))); });
    await waitFor(() => expect(result.current.games.tenable).toMatchObject({ rp: 120 }));
  });

  it("the frames store's useGameStandings(signedIn): read while signed in, empty after signing out", async () => {
    signIn("account-a");
    fetchMock.mockImplementation(() => json(standing("tenable", 640)));
    const { result, rerender } = renderHook(({ enabled }) => useGameStandings(enabled), { initialProps: { enabled: true } });
    await waitFor(() => expect(result.current.tenable).toMatchObject({ rp: 640 }));
    act(() => useAuthStore.setState({ status: "anonymous", user: null }));
    rerender({ enabled: false });
    expect(result.current).toEqual({});
  });
});

describe("own standings follow the open games", () => {
  const reread = () => act(async () => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((r) => setTimeout(r, 0));
  });

  it("a queue that closes disappears at once; all queues closed (or the season): empty, with no read", async () => {
    fetchMock.mockImplementation((url) => json(standing(String(url).includes("zone_match") ? "zone_match" : "tenable", 500)));
    const { result } = renderHook(() => useGameStandings(true));
    await waitFor(() => expect(Object.keys(result.current).sort()).toEqual(["match", "tenable"]));

    rankState.value = { season: { number: 3 }, games: ["tenable"], placementGames: 3 };
    await reread();
    await waitFor(() => expect(Object.keys(result.current)).toEqual(["tenable"]));

    const reads = fetchMock.mock.calls.length;
    rankState.value = { season: null, games: [], placementGames: 3 };
    await reread();
    await waitFor(() => expect(result.current).toEqual({}));
    expect(fetchMock.mock.calls.length).toBe(reads);
  });

  it("switched off (enabled false): empty at once", async () => {
    fetchMock.mockImplementation(() => json(standing("tenable", 500)));
    const { result, rerender } = renderHook(({ enabled }) => useGameStandings(enabled), { initialProps: { enabled: true } });
    await waitFor(() => expect(result.current.tenable).toBeDefined());
    rerender({ enabled: false });
    expect(result.current).toEqual({});
  });
});

describe("standings are kept only when the server read them for the current viewer", () => {
  it("another player's profile: an answer decided for another account is discarded, the matching one shown", async () => {
    signIn("stranger");
    session.owner = "friend";
    fetchMock.mockImplementation(() => json({ visibility: "friends", visible: true, season: 3, games: [standing("tenable", 640)] }));
    const { result } = renderHook(() => useProfileStandings("owner", false));
    // The read and its retries all answer for another account.
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4));
    await new Promise((r) => setTimeout(r, 20));
    expect(result.current).toEqual({ games: {}, hidden: null });

    // The store catches up with the session: read again, and this answer is the viewer's.
    session.owner = null;
    act(() => signIn("friend"));
    await waitFor(() => expect(result.current.games.tenable).toMatchObject({ rp: 640 }));
  });

  it("own profile: standings read for another account are discarded, the viewer's own shown", async () => {
    signIn("account-b");
    session.owner = "account-a";
    fetchMock.mockImplementation(() => json(standing("tenable", 900)));
    const { result } = renderHook(() => useProfileStandings("account-b", true));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 20));
    expect(result.current.games).toEqual({});

    session.owner = null;
    act(() => signIn("account-a"));
    await waitFor(() => expect(result.current.games.tenable).toMatchObject({ rp: 900 }));
  });
});

describe("a mismatched answer is read again a few times, then given up", () => {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  it("another player's profile: the session comes back to the viewer (store unchanged): the retry is shown", async () => {
    signIn("friend");
    session.owner = "someone-else";
    fetchMock.mockImplementation(() => {
      const res = json({ visibility: "everyone", visible: true, season: 3, games: [standing("tenable", 640)] });
      session.owner = null;
      return res;
    });
    const { result } = renderHook(() => useProfileStandings("owner", false));
    await waitFor(() => expect(result.current.games.tenable).toMatchObject({ rp: 640 }));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("own profile: the session comes back to the viewer: the retry is shown", async () => {
    signIn("account-a");
    session.owner = "account-b";
    let calls = 0;
    fetchMock.mockImplementation(() => {
      const res = json(standing("tenable", 300));
      // Both /me reads of the first attempt answer for account-b.
      if (++calls === 2) session.owner = null;
      return res;
    });
    const { result } = renderHook(() => useProfileStandings("account-a", true));
    await waitFor(() => expect(result.current.games.tenable).toMatchObject({ rp: 300, userId: "account-a" }));
  });

  it("a mismatch that persists: one read and three retries, then nothing more, nothing shown", async () => {
    signIn("friend");
    session.owner = "someone-else";
    fetchMock.mockImplementation(() => json({ visibility: "everyone", visible: true, season: 3, games: [standing("tenable", 640)] }));
    const other = renderHook(() => useProfileStandings("owner", false));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4));
    await sleep(60);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(other.result.current).toEqual({ games: {}, hidden: null });
    other.unmount();

    fetchMock.mockClear();
    fetchMock.mockImplementation(() => json(standing("tenable", 300)));
    const own = renderHook(() => useProfileStandings("friend", true));
    // Two open games: two /me reads per attempt.
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(8));
    await sleep(60);
    expect(fetchMock).toHaveBeenCalledTimes(8);
    expect(own.result.current.games).toEqual({});
  });
});
