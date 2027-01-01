import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { consumePostAuthRedirect } from "@/lib/auth/postAuthRedirect";
import { useAuthStore } from "@/stores/auth.store";

const call = vi.hoisted(() => vi.fn());
vi.mock("@/lib/repositories/dailyGameApi", async (real) => ({ ...(await real<object>()), createDailyGameCall: () => call }));
vi.mock("@/contexts/PlayerContext", () => ({ usePlayer: () => ({ player: { avatarCustomization: null } }) }));
vi.mock("../WordDailyLeaderboardRows", () => ({ WordDailyLeaderboardRows: () => <p>rows</p> }));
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
    // A day that cannot be opened: the newest one, and not that country's.
    render(<SharedPlayerDaily locale="en" initialDay="2027-02-01" initialCountry="tr" />);
    await waitFor(() => expect(asked("/start")).toHaveLength(1));
    expect(asked("/start")[0]![2]).toEqual({ day: TODAY, locale: "en", contentVersion: 1 });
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
});
