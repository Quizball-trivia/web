import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { consumePostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useAuthStore } from "@/stores/auth.store";

const call = vi.hoisted(() => vi.fn());
vi.mock("@/lib/repositories/dailyGameApi", async (real) => ({ ...(await real<object>()), createDailyGameCall: () => call }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ player: { avatarCustomization: null } }) }));
const guest = vi.hoisted(() => ({ token: null as string | null }));
vi.mock("@/lib/guest/guestSession", async (real) => ({ ...(await real<object>()), peekGuestToken: () => guest.token }));
vi.mock("../WordDailyLeaderboardRows", () => ({ WordDailyLeaderboardRows: () => <p>rows</p> }));
const { putDayInAddress } = await import("../dayAddress");
const { DailyGameApiError } = await import("@/lib/repositories/dailyGameApi");
const { SharedPlayerDaily } = await import("@/features/shared-player/SharedPlayerDaily");

const { FootballRaceDaily } = await import("@/features/football-race/FootballRaceDaily");
const { TenableDaily } = await import("@/features/tenable/TenableDaily");
const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");

const TODAY = "2027-01-08", BEFORE = "2027-01-07";
const state = (day: string, more: object = {}) => ({
  day, open: false, deadline: null, serverNow: new Date().toISOString(), done: true, score: 4, ranked: true, rank: 1,
  pair: 9, totalPairs: 10, raceMs: 30_000, clubs: null, lockedUntil: null, attempt: 0, last: null, settled: null, results: [], ...more,
});
/** What the server was asked, by path. */
const asked = (path: string) => call.mock.calls.filter(([p]) => String(p).startsWith(path));
/** The server: `country` is whose day a run started now is of. */
function server(country: string | undefined, over: Record<string, unknown> = {}) {
  call.mockImplementation(async (path: string, _method: string, body: { day?: string } | undefined) => {
    if (path.startsWith("/boards")) return { days: { [BEFORE]: 1, [TODAY]: 1 } };
    if (path.startsWith("/current")) return { run: null };
    if (path.startsWith("/start")) return { run: { id: "zorq", version: 3 }, state: state(body!.day!), ...(country && { country }), ...over };
    if (path.startsWith("/leaderboard")) return { day: TODAY, players: 0, top: [], me: null };
    throw new Error(`Not asked for here: ${path}`);
  });
}

describe("Played for Both: a run knows whose day it is", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(`${TODAY}T15:00:00Z`));
    window.history.replaceState(null, "", "/ortak-futbolcu");
    useAuthStore.setState({ status: "authenticated", user: { id: "u1" } as never });
  });
  afterEach(() => { vi.useRealTimers(); call.mockReset(); });

  it("the result asks for the table of the run's own country and day, and the link it shares names both", async () => {
    server("tr");
    const share = vi.fn(async () => undefined);
    Object.assign(navigator, { share });
    render(<SharedPlayerDaily locale="en" />);
    await waitFor(() => expect(asked("/leaderboard").at(-1)?.[0]).toBe(`/leaderboard?day=${TODAY}&country=tr&locale=en`));
    fireEvent.click(await screen.findByRole("button", { name: /share/i }));
    expect(share).toHaveBeenCalledWith({ text: expect.stringMatching(new RegExp(`/ortak-futbolcu\\?dia=${TODAY}&c=tr$`)) });
  });

  it("while the server names no country, every request and the link are as before", async () => {
    server(undefined);
    const share = vi.fn(async () => undefined);
    Object.assign(navigator, { share });
    render(<SharedPlayerDaily locale="en" />);
    await waitFor(() => expect(asked("/leaderboard").length).toBeGreaterThan(0));
    for (const [path] of asked("/leaderboard")) expect(path).not.toContain("country");
    expect(asked("/start")[0]![2]).toEqual({ day: TODAY, locale: "en", contentVersion: 1 });
    fireEvent.click(await screen.findByRole("button", { name: /share/i }));
    expect(share).toHaveBeenCalledWith({ text: expect.stringMatching(new RegExp(`\\?dia=${TODAY}$`)) });
  });

  it("a friend's link starts that day of that country; any other day is the player's own", async () => {
    server("tr");
    const { unmount } = render(<SharedPlayerDaily locale="en" initialDay={BEFORE} initialCountry="tr" />);
    await waitFor(() => expect(asked("/start")).toHaveLength(1));
    expect(asked("/start")[0]![2]).toMatchObject({ day: BEFORE, country: "tr" });
    unmount(); call.mockClear();
    // A day that cannot be opened: the newest one, not that country's, and only when the player asks for it.
    render(<SharedPlayerDaily locale="en" initialDay="2027-02-01" initialCountry="tr" />);
    const play = await screen.findByRole("button", { name: "Play" });
    expect(asked("/start")).toHaveLength(0);
    fireEvent.click(play);
    await waitFor(() => expect(asked("/start")).toHaveLength(1));
    expect(asked("/start")[0]![2]).toEqual({ day: TODAY, locale: "en", contentVersion: 1 });
    await waitFor(() => expect(asked("/leaderboard")).toHaveLength(1));
  });

  it("Top 10: the list a friend sent, the table of the run's own country, and a link that names it", async () => {
    server("tr", { state: { ...state(BEFORE), ranked: false, rank: undefined, list: { title: { en: "Invented ten" }, note: null, asOf: null, kind: "player", release: "zorq" }, slots: [], lives: 0, maxLives: 3, misses: [], end: "lives", disclosed: true } });
    const base = call.getMockImplementation()!;
    call.mockImplementation(async (path: string, ...rest: unknown[]) => (path === "/practice" ? { days: [] } : base(path, ...rest)));
    const share = vi.fn(async () => undefined);
    Object.assign(navigator, { share });
    render(<QueryClientProvider client={new QueryClient()}><TenableDaily locale="en" initialDay={BEFORE} initialCountry="tr" /></QueryClientProvider>);
    await waitFor(() => expect(asked("/start")[0]?.[2]).toMatchObject({ day: BEFORE, country: "tr" }));
    fireEvent.click(await screen.findByRole("button", { name: /result/i }));
    await waitFor(() => expect(asked("/leaderboard").at(-1)?.[0]).toBe(`/leaderboard?day=${BEFORE}&country=tr&locale=en`));
    fireEvent.click(await screen.findByRole("button", { name: /share/i }));
    expect(share).toHaveBeenCalledWith({ text: expect.stringMatching(new RegExp(`\\?dia=${BEFORE}&c=tr$`)) });
  });

  it("Horserace: the race a friend sent, the table of the run's own country, and a link that names it", async () => {
    server("tr", { state: { ...state(BEFORE), ranked: false, rank: undefined, release: "", cutoff: "", source: { en: "", es: "" }, tournament: { id: "", label: { en: "", es: "" } }, racers: [], nation: null, target: 5, rivalTarget: 3, positions: [5, 2, 2, 2], eras: [], families: [], metrics: [], stats: [], results: [], result: "won", picks: 5 } });
    const share = vi.fn(async () => undefined);
    Object.assign(navigator, { share });
    render(<FootballRaceDaily locale="en" initialDay={BEFORE} initialCountry="tr" />);
    await waitFor(() => expect(asked("/start")[0]?.[2]).toMatchObject({ day: BEFORE, country: "tr" }));
    await waitFor(() => expect(asked("/leaderboard").at(-1)?.[0]).toBe(`/leaderboard?day=${BEFORE}&country=tr&locale=en`));
    fireEvent.click(await screen.findByRole("button", { name: /share/i }));
    expect(share).toHaveBeenCalledWith({ text: expect.stringMatching(new RegExp(`\\?dia=${BEFORE}&c=tr$`)) });
  });

  it.each([["tr", "Türkiye"], ["world", null], [undefined, "Same four nations for everyone today"]])("Horserace, before the first pick, of %s: says whose race it is, and not that everybody has these four", async (country, says) => {
    const racers = ["AAA", "BBB", "CCC", "DDD"].map((id) => ({ id, code: id, flag: "xx", name: { en: `Nation ${id}`, es: id } }));
    server(country, { state: { ...state(TODAY), done: false, release: "t", cutoff: "2027-01-01", source: { en: "x", es: "x" }, tournament: { id: "TT", label: { en: "Test Cup", es: "x" } }, racers, nation: null, target: 5, rivalTarget: 3, positions: [0, 2, 2, 2], eras: [], families: [], metrics: [], stats: [], results: [], result: null, picks: 0 } });
    render(<FootballRaceDaily locale="en" />);
    await screen.findByText("Nation AAA");
    expect(screen.queryByText("Same four nations for everyone today") !== null).toBe(country === undefined);
    if (says) expect(screen.getByText(says)).toBeTruthy();
  });

  it.each([
    ["Played for Both", SharedPlayerDaily, "/ortak-futbolcu"], ["Top 10", TenableDaily, "/football-tenable"], ["Horserace", FootballRaceDaily, "/horserace"],
  ] as const)("%s: a guest at a friend's link to today is told why and asked to sign in; an older day only when they choose one", async (_name, Game, route) => {
    for (const country of ["tr", undefined]) {
      server("world");
      const base = call.getMockImplementation()!;
      call.mockImplementation(async (path: string, ...rest: unknown[]) => (path === "/practice" ? { days: [] } : path.startsWith("/start") ? new Promise(() => {}) : base(path, ...rest)));
      // (The round itself is not looked at here, so it never begins.) As a page opens: it is not known yet who it is.
      useAuthStore.setState({ status: "loading", user: null } as never);
      const onDay = vi.fn();
      const { unmount } = render(<QueryClientProvider client={new QueryClient()}><Game locale="en" initialDay={TODAY} initialCountry={country} onDay={onDay} /></QueryClientProvider>);
      await waitFor(() => expect(asked("/boards").length).toBeGreaterThan(0));
      await act(async () => { useAuthStore.setState({ status: "anonymous", user: null } as never); });
      expect(await screen.findByText("Today's game needs an account. As a guest you can play past days.")).toBeTruthy();
      await new Promise((done) => setTimeout(done, 30));
      expect(asked("/start")).toHaveLength(0);
      // The address keeps the link, so a reload asks the same.
      expect(onDay).not.toHaveBeenCalled();
      const link = screen.getAllByRole("link").find((a) => /login|sign/.test(a.getAttribute("href") ?? ""))!;
      link.addEventListener("click", (e) => e.preventDefault());
      fireEvent.click(link);
      expect(consumePostAuthRedirect()).toBe(country ? `${route}?dia=${TODAY}&c=tr` : route);
      fireEvent.click(screen.getByRole("button", { name: "Past days" }));
      fireEvent.click(await screen.findByRole("button", { name: new RegExp(BEFORE) }));
      await waitFor(() => expect(asked("/start")).toHaveLength(1));
      expect(asked("/start")[0]![2]).toMatchObject({ day: BEFORE });
      unmount(); call.mockClear();
    }
  });

  it("a member at a link to today, and a guest at one to a day that is over, play it at once", async () => {
    server("tr");
    const { unmount } = render(<SharedPlayerDaily locale="en" initialDay={TODAY} initialCountry="tr" />);
    await waitFor(() => expect(asked("/start")[0]?.[2]).toMatchObject({ day: TODAY, country: "tr" }));
    unmount(); call.mockClear();
    useAuthStore.setState({ status: "anonymous", user: null } as never);
    render(<SharedPlayerDaily locale="en" initialDay={BEFORE} initialCountry="tr" />);
    await waitFor(() => expect(asked("/start")[0]?.[2]).toMatchObject({ day: BEFORE, country: "tr" }));
  });

  it("a guest who has played a friend's day that is over signs in to play today, not that day again", async () => {
    server("tr");
    useAuthStore.setState({ status: "anonymous", user: null } as never);
    render(<SharedPlayerDaily locale="en" initialDay={BEFORE} initialCountry="tr" />);
    const link = (await screen.findAllByRole("link")).find((a) => /login|sign/.test(a.getAttribute("href") ?? ""))!;
    link.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(link);
    expect(consumePostAuthRedirect()).toBe("/ortak-futbolcu");
  });

  it("who has to sign in for the day a friend sent comes back to it", async () => {
    server("tr");
    useAuthStore.setState({ status: "anonymous", user: null } as never);
    render(<SharedPlayerDaily locale="en" initialDay={TODAY} initialCountry="tr" />);
    const link = (await screen.findAllByRole("link")).find((a) => a.getAttribute("href")?.includes("login") || a.getAttribute("href")?.includes("sign"))!;
    link.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(link);
    expect(consumePostAuthRedirect()).toBe(`/ortak-futbolcu?dia=${TODAY}&c=tr`);
  });

  const GAMES = [["Played for Both", SharedPlayerDaily], ["Top 10", TenableDaily], ["Horserace", FootballRaceDaily]] as const;
  const visibility = (value: DocumentVisibilityState) => Object.defineProperty(document, "visibilityState", { configurable: true, get: () => value });
  /** The page as the browser opens it: what the address says is read once, and the address follows the game. */
  const openPage = (Game: (typeof GAMES)[number][1]) => {
    const link = new URLSearchParams(window.location.search);
    return render(<QueryClientProvider client={new QueryClient()}><Game locale="en" initialDay={link.get("dia")} initialCountry={link.get("c")} onDay={putDayInAddress} /></QueryClientProvider>);
  };

  it.each(GAMES)("%s: a friend's link to today opened in a background tab is still that country's after a reload, until the game has begun", async (_name, Game) => {
    try {
      server("tr");
      const base = call.getMockImplementation()!;
      let begun: (() => void) | null = null;
      call.mockImplementation(async (path: string, ...rest: unknown[]) => {
        if (path === "/practice") return { days: [] };
        // The start hangs until the test lets it through: a reload can come then too.
        if (path.startsWith("/start")) await new Promise<void>((go) => { begun = go; });
        const answer = await base(path, ...rest);
        // Nothing of the round itself is looked at here.
        return path.startsWith("/start") ? { ...(answer as object), state: { ...state(TODAY), done: false, release: "", cutoff: "", source: { en: "", es: "" }, tournament: { id: "", label: { en: "", es: "" } }, racers: [], nation: null, target: 5, rivalTarget: 3, positions: [0, 2, 2, 2], eras: [], families: [], metrics: [], stats: [], result: null, picks: 0, list: { title: { en: "Invented ten" }, note: null, asOf: null, kind: "player", release: "zorq" }, slots: [], lives: 3, maxLives: 3, misses: [], end: null, disclosed: false } } : answer;
      });
      window.history.replaceState(null, "", `/game?dia=${TODAY}&c=tr`);
      visibility("hidden");
      for (let reload = 0; reload < 2; reload += 1) {
        const { unmount } = openPage(Game);
        await waitFor(() => expect(asked("/current").length).toBeGreaterThan(0));
        await act(async () => { await new Promise((done) => setTimeout(done, 20)); });
        expect(window.location.search).toBe(`?dia=${TODAY}&c=tr`);
        expect(asked("/start")).toHaveLength(0);
        unmount(); call.mockClear();
      }
      openPage(Game);
      await waitFor(() => expect(asked("/current").length).toBeGreaterThan(0));
      await act(async () => { visibility("visible"); document.dispatchEvent(new Event("visibilitychange")); });
      await waitFor(() => expect(asked("/start")[0]?.[2]).toMatchObject({ day: TODAY, country: "tr" }));
      expect(window.location.search).toBe(`?dia=${TODAY}&c=tr`);
      await act(async () => { begun!(); });
      // The server holds the run now: the newest day is the plain address again.
      await waitFor(() => expect(window.location.search).toBe(""));
    } finally { visibility("visible"); }
  });

  it.each(GAMES)("%s: a guest with yesterday's round unfinished and its clock running still sees today's sign-in at a friend's link", async (_name, Game) => {
    server("world");
    const base = call.getMockImplementation()!;
    const unfinished = { ...state(BEFORE), done: false, open: true, deadline: new Date(Date.now() + 20_000).toISOString(), ranked: false, clubs: ["Tarnwick", "Orvel"].map((en) => ({ key: en, name: { en }, crest: "/x.svg" })), release: "", cutoff: "", source: { en: "", es: "" }, tournament: { id: "", label: { en: "", es: "" } }, racers: [], nation: null, target: 5, rivalTarget: 3, positions: [0, 2, 2, 2], eras: [], families: [], metrics: [], stats: [], result: null, picks: 0, list: { title: { en: "Invented ten" }, note: null, asOf: null, kind: "player", release: "zorq" }, slots: [], lives: 3, maxLives: 3, misses: [], end: null, disclosed: false };
    call.mockImplementation(async (path: string, ...rest: unknown[]) => (path === "/practice" ? { days: [] } : /^.(current|start)/.test(path) ? { run: { id: "zorq", version: 3 }, state: unfinished, country: "world" } : base(path, ...rest)));
    guest.token = "ticket";
    useAuthStore.setState({ status: "anonymous", user: null } as never);
    try {
      window.history.replaceState(null, "", `/game?dia=${TODAY}&c=tr`);
      const { unmount } = openPage(Game);
      expect(await screen.findByText("Today's game needs an account. As a guest you can play past days.")).toBeTruthy();
      await act(async () => { await new Promise((done) => setTimeout(done, 40)); window.dispatchEvent(new Event("focus")); await new Promise((done) => setTimeout(done, 20)); });
      expect(screen.getByText("Today's game needs an account. As a guest you can play past days.")).toBeTruthy();
      expect([asked("/current").length, asked("/start").length, window.location.search]).toEqual([0, 0, `?dia=${TODAY}&c=tr`]);
      // Yesterday's comes up when they choose it, where they had left it.
      fireEvent.click(screen.getByRole("button", { name: "Past days" }));
      fireEvent.click(await screen.findByRole("button", { name: new RegExp(BEFORE) }));
      await waitFor(() => expect(asked("/current").length).toBeGreaterThan(0));
      await waitFor(() => expect(screen.queryByText("Today's game needs an account. As a guest you can play past days.")).toBeNull());
      if (Game === SharedPlayerDaily) expect((await screen.findAllByText(/Tarnwick/)).length).toBeGreaterThan(0);
      unmount();
    } finally { guest.token = null; }
  });

  it.each(GAMES)("%s: the table of a country's day that is over is asked for once, not again every twenty seconds", async (_name, Game) => {
    server("tr", { state: { ...state(BEFORE), ranked: false, rank: undefined, release: "", cutoff: "", source: { en: "", es: "" }, tournament: { id: "", label: { en: "", es: "" } }, racers: [], nation: null, target: 5, rivalTarget: 3, positions: [5, 2, 2, 2], eras: [], families: [], metrics: [], stats: [], result: "won", picks: 5, list: { title: { en: "Invented ten" }, note: null, asOf: null, kind: "player", release: "zorq" }, slots: [], lives: 0, maxLives: 3, misses: [], end: "lives", disclosed: true } });
    const base = call.getMockImplementation()!;
    const row = { rank: 1, userId: "u2", username: "Zorq", avatarUrl: null, avatarCustomization: null, country: null, tier: null, score: 9 };
    call.mockImplementation(async (path: string, ...rest: unknown[]) => (path === "/practice" ? { days: [] } : path.startsWith("/leaderboard") ? { day: BEFORE, players: 30, top: [row], me: null, country: "tr", small: false } : base(path, ...rest)));
    vi.useFakeTimers();
    vi.setSystemTime(new Date(`${TODAY}T15:00:00Z`));
    const wait = async (seconds: number) => { for (let at = 0; at < seconds; at += 1) await act(async () => { await vi.advanceTimersByTimeAsync(1_000); }); };
    window.history.replaceState(null, "", `/game?dia=${BEFORE}&c=tr`);
    const { unmount } = openPage(Game);
    await wait(3);
    if (Game === TenableDaily) { fireEvent.click(screen.getByRole("button", { name: /result/i })); await wait(1); }
    expect(asked("/leaderboard").map(([path]) => path)).toEqual([`/leaderboard?day=${BEFORE}&country=tr&locale=en`]);
    await wait(75);
    expect(asked("/leaderboard")).toHaveLength(1);
    unmount();
  });

  const racers = ["AAA", "BBB", "CCC", "DDD"].map((id) => ({ id, code: id, flag: "xx", name: { en: `Nation ${id}`, es: id } }));
  /** A round on screen in all three games, before its first answer. */
  const round = (day: string, more: object = {}) => ({ ...state(day), done: false, ranked: false, rank: undefined, release: "", cutoff: "", source: { en: "", es: "" }, tournament: { id: "", label: { en: "", es: "" } }, racers, nation: null, target: 5, rivalTarget: 3, positions: [0, 2, 2, 2], eras: [], families: [], metrics: [], stats: [], result: null, picks: 0, list: { title: { en: "Invented ten" }, note: null, asOf: null, kind: "player", release: "zorq" }, slots: [], lives: 3, maxLives: 3, misses: [], end: null, disclosed: false, ...more });
  const SIGN_IN = "Today's game needs an account. As a guest you can play past days.";
  const settle = (ms = 30) => act(async () => { await new Promise((done) => setTimeout(done, ms)); });
  /** `over`: what this test's server says of a path before the usual one is asked. */
  const serverOf = (country: string, over: (path: string, body?: { day?: string; country?: string }) => unknown) => {
    server(country);
    const base = call.getMockImplementation()!;
    call.mockImplementation(async (path: string, method: string, body?: { day?: string }) => over(path, body) ?? (path === "/practice" ? { days: [] } : base(path, method, body)));
  };
  const link = `/game?dia=${TODAY}&c=tr`;

  it.each(GAMES)("%s: a list of days some minutes old, without the day a friend just sent, is asked again before another day opens", async (_name, Game) => {
    const old = (path: string) => (path === "/boards" ? { days: { [BEFORE]: 1 } } : path.startsWith("/start") ? new Promise(() => {}) : undefined);
    // A member, from the moment it is not known yet who it is.
    serverOf("tr", old);
    useAuthStore.setState({ status: "loading", user: null } as never);
    window.history.replaceState(null, "", link);
    const member = openPage(Game);
    await settle();
    expect(window.location.search).toBe(`?dia=${TODAY}&c=tr`);
    await act(async () => { useAuthStore.setState({ status: "authenticated", user: { id: "u1" } } as never); });
    await waitFor(() => expect(asked("/start")[0]?.[2]).toMatchObject({ day: TODAY, country: "tr" }));
    expect([window.location.search, asked("/boards").length]).toEqual([`?dia=${TODAY}&c=tr`, 2]);
    member.unmount(); call.mockClear();
    // A guest with yesterday's clock running.
    guest.token = "ticket";
    try {
      serverOf("world", (path) => old(path) ?? (path.startsWith("/current") ? { run: { id: "zorq", version: 3 }, state: round(BEFORE, { open: true, deadline: new Date(Date.now() + 20_000).toISOString() }), country: "world" } : undefined));
      useAuthStore.setState({ status: "anonymous", user: null } as never);
      const visitor = openPage(Game);
      expect(await screen.findByText(SIGN_IN)).toBeTruthy();
      await settle();
      expect([asked("/current").length, window.location.search]).toEqual([0, `?dia=${TODAY}&c=tr`]);
      visitor.unmount(); call.mockClear();
    } finally { guest.token = null; }
    // The day is not in the new list either: they are told that today has no board, and nobody asks a third time.
    useAuthStore.setState({ status: "authenticated", user: { id: "u1" } } as never);
    serverOf("tr", (path) => (path.startsWith("/boards") ? { days: { [BEFORE]: 1 } } : path.startsWith("/start") ? new Promise(() => {}) : undefined));
    const gone = openPage(Game);
    await waitFor(() => expect(gone.container.querySelector("[data-link-gone]")).not.toBeNull());
    await settle();
    expect([asked("/boards").length, asked("/start").length]).toEqual([2, 0]);
    gone.unmount();
  });

  it("a session that ends in the middle of a run does not put the friend's link back", async () => {
    let over = false, moved = false;
    // They had begun the world's race before the link came.
    serverOf("world", (path) => {
      if (path.startsWith("/current")) return { run: { id: "zorq", version: 3 }, state: round(TODAY), country: "world" };
      if (path.startsWith("/start") && !over) return { run: { id: "zorq", version: 3 }, state: round(TODAY), country: "world" };
      if (/^.(boards|leaderboard|practice)/.test(path)) return undefined;
      moved = true;
      throw new DailyGameApiError("unauthorized", 401);
    });
    window.history.replaceState(null, "", link);
    openPage(FootballRaceDaily);
    await screen.findByText("Nation AAA");
    await waitFor(() => expect(window.location.search).toBe(""));
    await settle();
    over = true;
    fireEvent.click(screen.getByText("Nation AAA"));
    fireEvent.click(screen.getAllByRole("button").at(-1)!);
    // The move is refused, and the round is taken off the screen.
    await waitFor(() => expect(moved).toBe(true));
    await settle();
    expect(screen.queryByText("Nation BBB")).toBeNull();
    expect(window.location.search).toBe("");
  });

  it("a guest who stayed on the link past the end of its day, and played it, signs in to play today", async () => {
    serverOf("tr", (path) => (path.startsWith("/boards") ? { days: { [BEFORE]: 1, [TODAY]: 1, "2027-01-09": 1 } } : undefined));
    useAuthStore.setState({ status: "anonymous", user: null } as never);
    window.history.replaceState(null, "", link);
    openPage(SharedPlayerDaily);
    expect(await screen.findByText(SIGN_IN)).toBeTruthy();
    vi.setSystemTime(new Date("2027-01-09T05:00:00Z"));
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    await waitFor(() => expect(asked("/start")[0]?.[2]).toMatchObject({ day: TODAY, country: "tr" }));
    const signIn = (await screen.findAllByRole("link")).find((a) => /login|sign/.test(a.getAttribute("href") ?? ""))!;
    signIn.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(signIn);
    expect(consumePostAuthRedirect()).toBe("/ortak-futbolcu");
  });

  it.each(GAMES)("%s: a round begun earlier and opened in a background tab comes up by itself when it is looked at", async (_name, Game) => {
    const held = { run: { id: "zorq", version: 3 }, state: round(TODAY), country: "tr" };
    serverOf("tr", (path) => (/^.(current|start)/.test(path) ? held : undefined));
    window.history.replaceState(null, "", "/game");
    visibility("hidden");
    try {
      const { unmount } = openPage(Game);
      await waitFor(() => expect(asked("/current").length).toBeGreaterThan(0));
      await settle();
      expect(asked("/start")).toHaveLength(0);
      await act(async () => { visibility("visible"); document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("focus")); });
      await settle(60);
      expect(asked("/start")).toHaveLength(1);
      // No start screen in between (it is the one that offers the past days).
      expect(screen.queryByRole("button", { name: "Past days" })).toBeNull();
      unmount();
    } finally { visibility("visible"); }
  });

  it.each(GAMES)("%s: the new list cannot be read: the friend's link waits with a way to try again, and no other day comes up", async (_name, Game) => {
    let broken = true;
    const answers = (path: string) => {
      if (path === "/boards") return { days: { [BEFORE]: 1 } };
      if (path.startsWith("/boards") && broken) throw new DailyGameApiError("down", 503);
      if (path.startsWith("/current")) return { run: { id: "zorq", version: 3 }, state: round(BEFORE, { open: true, deadline: new Date(Date.now() + 20_000).toISOString() }), country: "world" };
      return path.startsWith("/start") ? new Promise(() => {}) : undefined;
    };
    window.history.replaceState(null, "", link);
    guest.token = "ticket";
    try {
      // As the page opens, then a guest whose clock of yesterday runs.
      serverOf("tr", answers);
      useAuthStore.setState({ status: "loading", user: null } as never);
      const { unmount } = openPage(Game);
      await waitFor(() => expect(asked("/boards")).toHaveLength(2));
      await settle();
      await act(async () => { useAuthStore.setState({ status: "anonymous", user: null } as never); });
      await settle();
      expect([asked("/current").length, asked("/start").length, window.location.search]).toEqual([0, 0, `?dia=${TODAY}&c=tr`]);
      // They sign in, and the list can be read again.
      await act(async () => { useAuthStore.setState({ status: "authenticated", user: { id: "u1" } } as never); });
      await settle();
      expect([asked("/start").length, window.location.search]).toEqual([0, `?dia=${TODAY}&c=tr`]);
      broken = false;
      serverOf("tr", (path) => (path.startsWith("/current") ? { run: null } : answers(path)));
      fireEvent.click(screen.getByRole("button", { name: /try again|retry/i }));
      await waitFor(() => expect(asked("/start")[0]?.[2]).toMatchObject({ day: TODAY, country: "tr" }));
      unmount();
    } finally { guest.token = null; }
  });

  it.each(GAMES)("%s: a friend's older day that is gone: it says so, and nothing of the player's own comes up, run, clock or start, until they ask for it", async (_name, Game) => {
    // They have a round of today's own, its clock running.
    serverOf("world", (path) => (path.startsWith("/boards") ? { days: { [BEFORE]: 1, [TODAY]: 1 } } : /^.(current|start)/.test(path) ? { run: { id: "zorq", version: 3 }, state: round(TODAY, { open: true, deadline: new Date(Date.now() + 20_000).toISOString(), clubs: ["Tarnwick", "Orvel"].map((en) => ({ key: en, name: { en }, crest: "/x.svg" })) }), country: "world" } : undefined));
    window.history.replaceState(null, "", "/game?dia=2027-01-05&c=tr");
    for (let reload = 0; reload < 2; reload += 1) {
      const { unmount } = openPage(Game);
      expect(await screen.findByText("The game you were sent isn't available.")).toBeTruthy();
      await settle();
      expect([asked("/current").length, asked("/start").length, window.location.search]).toEqual([0, 0, "?dia=2027-01-05&c=tr"]);
      if (!reload) unmount();
    }
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await waitFor(() => expect(asked("/start")[0]?.[2]).toMatchObject({ day: TODAY }));
    expect((asked("/start")[0]![2] as { country?: string }).country).toBeUndefined();
    await waitFor(() => expect(window.location.search).toBe(""));
    expect(screen.queryByText("The game you were sent isn't available.")).toBeNull();
  });

  it("a country without a day names nothing: the player's own board comes up as on any visit", async () => {
    serverOf("tr", () => undefined);
    window.history.replaceState(null, "", "/game?c=tr");
    openPage(SharedPlayerDaily);
    await waitFor(() => expect(asked("/start")[0]?.[2]).toEqual({ day: TODAY, locale: "en", contentVersion: 1 }));
    // Its round is up, with nothing said of a link.
    expect(await screen.findByRole("button", { name: /share/i })).toBeTruthy();
    expect(screen.queryByText("The game you were sent isn't available.")).toBeNull();
  });

  it("a day begun before the link came stays begun after a look at another day", async () => {
    let slow = false;
    serverOf("world", (path, body) => {
      if (path.startsWith("/current")) { const day = path.includes(TODAY) ? TODAY : BEFORE; return day === TODAY && slow ? new Promise(() => {}) : { run: { id: day, version: 3 }, state: state(day), country: "world" }; }
      return path.startsWith("/start") ? { run: { id: body!.day!, version: 3 }, state: state(body!.day!), country: "world" } : undefined;
    });
    window.history.replaceState(null, "", link);
    openPage(SharedPlayerDaily);
    await waitFor(() => expect(window.location.search).toBe(""));
    fireEvent.click(await screen.findByRole("button", { name: "Past days" }));
    fireEvent.click(await screen.findByRole("button", { name: new RegExp(BEFORE) }));
    await waitFor(() => expect(window.location.search).toBe(`?dia=${BEFORE}`));
    slow = true;
    fireEvent.click(await screen.findByRole("button", { name: "Past days" }));
    fireEvent.click(await screen.findByRole("button", { name: /today/i }));
    await settle();
    expect(window.location.search).toBe("");
  });

  it("while today has no board, a tab that comes back still reads what another tab did with the older one", async () => {
    serverOf("world", (path) => (path.startsWith("/boards") ? { days: { [BEFORE]: 1 } } : /^.(current|start)/.test(path) ? { run: { id: "zorq", version: 3 }, state: round(BEFORE), country: "world" } : undefined));
    window.history.replaceState(null, "", "/game");
    openPage(SharedPlayerDaily);
    await waitFor(() => expect(asked("/current").length).toBeGreaterThan(0));
    await settle();
    expect(asked("/start")).toHaveLength(0);
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    await waitFor(() => expect(asked("/start")).toHaveLength(1));
  });
});
