import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { translate } from "@/lib/i18n/messages";
import type { GameHistory } from "../playApi";

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ locale: "en", t: (key: never, params?: Record<string, string | number>) => translate("en", key, params) }),
}));
const auth = vi.hoisted(() => ({ id: "member-1" }));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (select: (state: unknown) => unknown) => select({ status: "authenticated", user: { id: auth.id } }),
}));
const fetchGameHistory = vi.hoisted(() => vi.fn());
/** A rejection goes around the spy (vitest tracks a spy's settled promise and reports its rejection). */
const impl = vi.hoisted(() => ({ current: null as null | (() => Promise<never>) }));
vi.mock("../playApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../playApi")>()),
  fetchGameHistory: (...args: unknown[]) => (impl.current ? impl.current() : fetchGameHistory(...args)),
}));

const { GameRecord, dayLabel, puzzleDayLabel, recordModes, statText } = await import("../gamePage/GameRecord");
const { PlayApiError } = await import("../playApi");

const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();
const soloEntry = (value: number, daysAgo: number) => ({ at: iso(daysAgo), day: null, value, max: 10, stat: null, success: value >= 10 });
const opponent = (name: string | null, points: number) => ({ id: name, name, deleted: false, avatarUrl: null, avatarCustomization: null, points, place: null });

const HISTORY: GameHistory = {
  game: "shared-player",
  supports: ["solo", "online", "friends"],
  modes: ["solo", "friends"],
  stat: null,
  solo: { plays: 4, average: 8.3, best: 10, max: 10, successes: 1, bestStat: null, last: [6, 7, 10, 9], trend: null, recent: [soloEntry(9, 5), soloEntry(10, 6), soloEntry(7, 7), soloEntry(6, 8)] },
  online: null,
  friends: {
    plays: 2, wins: 1, draws: 0, losses: 1, winRate: 50, currentStreak: 1, bestStreak: 1, last: ["L", "W"],
    recent: [
      { id: "m1", at: iso(0), outcome: "win", walkedOut: false, place: 1, seats: 2, points: 3, opponents: [opponent("Luka", 1)] },
      { id: "m2", at: iso(1), outcome: "loss", walkedOut: false, place: 3, seats: 4, points: 9, opponents: [opponent("Niko", 15), opponent(null, 10), opponent("Ari", 4)] },
    ],
    rival: { player: opponent("Luka", 0), wins: 3, draws: 0, losses: 2 },
  },
  capped: [],
};

function show(modes: Array<"solo" | "online" | "friends"> = ["solo", "friends"], slug = "shared-player") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = (s: string) => <QueryClientProvider client={client}><GameRecord slug={s} modes={modes} /></QueryClientProvider>;
  const out = render(view(slug));
  return { ...out, rerenderAs: (s: string) => out.rerender(view(s)) };
}

describe("GameRecord", () => {
  beforeEach(() => {
    fetchGameHistory.mockReset();
    impl.current = null;
    auth.id = "member-1";
  });

  it("a tab picked by one member is not kept for the next one signed in", async () => {
    fetchGameHistory.mockResolvedValue(HISTORY);
    const { rerenderAs } = show();
    fireEvent.click(await screen.findByRole("tab", { name: "Solo" }));
    expect(screen.getByRole("tab", { selected: true }).textContent).toBe("Solo");
    auth.id = "member-2";
    rerenderAs("shared-player");
    await waitFor(() => expect(fetchGameHistory).toHaveBeenCalledWith("member-2", "shared-player", expect.any(AbortSignal)));
    await waitFor(() => expect(screen.getByRole("tab", { selected: true }).textContent).toBe("Friends"));
  });

  it("keeps ten slots in the score strip, so one game is one narrow bar", async () => {
    fetchGameHistory.mockResolvedValue({ ...HISTORY, modes: ["solo"], solo: { ...HISTORY.solo!, plays: 1, max: null, best: 27, average: 27, last: [27], recent: [soloEntry(27, 0)] }, friends: null });
    const { container } = show(["solo"]);
    await waitFor(() => expect(container.querySelector('[data-record-strip="scores"]')).toBeTruthy());
    const strip = container.querySelector('[data-record-strip="scores"]')!;
    expect(strip.children).toHaveLength(10);
    expect(strip.className).toContain("grid-cols-10");
    expect(strip.firstElementChild?.textContent).toContain("27");
  });

  it("a pass/fail goal with no result shows a dash, not a miss", async () => {
    const entry = { at: iso(0), day: null, value: 3, max: null, stat: null, success: null };
    fetchGameHistory.mockResolvedValue({ ...HISTORY, game: "football-darts-501", modes: ["solo"], solo: { ...HISTORY.solo!, max: null, successes: 0, recent: [entry] }, friends: null });
    const { container } = show(["solo"], "football-darts-501");
    await waitFor(() => expect(container.querySelector('[data-record-row="solo"]')).toBeTruthy());
    expect(container.querySelector('[data-record-row="solo"]')?.textContent).toContain("–");
    expect(screen.queryByText("Missed")).toBeNull();
  });

  it("opens on the mode last played, with its summary, last results and latest plays", async () => {
    fetchGameHistory.mockResolvedValue(HISTORY);
    const { container } = show();
    await screen.findByText("Luka");
    expect(fetchGameHistory).toHaveBeenCalledWith("member-1", "shared-player", expect.any(AbortSignal));
    expect(screen.getByRole("tab", { selected: true }).textContent).toBe("Friends");
    expect(container.querySelector('[data-record-tile="rate"]')?.textContent).toBe("Win rate50%");
    expect(container.querySelector('[data-record-strip="results"]')?.textContent).toBe("LLossWWin");
    expect(screen.getByText("3–1")).toBeTruthy();
    expect(screen.getByText("4 players")).toBeTruthy();
    expect(screen.getByText("#3 of 4")).toBeTruthy();
    expect(container.querySelector("[data-record-rival]")?.textContent).toMatch(/You lead Luka 3–2$/);
  });

  it("solo: games, average out of the maximum, perfect games; the list grows on View all", async () => {
    fetchGameHistory.mockResolvedValue(HISTORY);
    const { container } = show();
    fireEvent.click(await screen.findByRole("tab", { name: "Solo" }));
    expect(container.querySelector('[data-record-tile="average"]')?.textContent).toBe("Average8.3/10");
    expect(container.querySelector('[data-record-tile="success"]')?.textContent).toBe("Perfect games1");
    expect(container.querySelectorAll('[data-record-row="solo"]')).toHaveLength(3);
    fireEvent.click(screen.getByText("View all 4"));
    expect(container.querySelectorAll('[data-record-row="solo"]')).toHaveLength(4);
  });

  it("a way to play never played says how to start", async () => {
    fetchGameHistory.mockResolvedValue(HISTORY);
    show(["solo", "online", "friends"]);
    fireEvent.click(await screen.findByRole("tab", { name: "Online" }));
    expect(screen.getByText("Play your first game to start your record.")).toBeTruthy();
  });

  it("has a tab for every way the page offers, filled or not, plus any way played", async () => {
    fetchGameHistory.mockResolvedValue({ ...HISTORY, supports: ["online", "friends"], modes: ["friends"], solo: null });
    show(["solo", "online"]);
    await screen.findByText("Luka");
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Solo", "Online", "Friends"]);
  });

  it("W·D·L counts the ten shown; a decided 0–0 shows no score; a deleted opponent is named as such", async () => {
    const recent = [
      { id: "z1", at: iso(0), outcome: "win" as const, walkedOut: false, place: 1, seats: 2, points: 0, opponents: [opponent("Rio", 0)] },
      { id: "z2", at: iso(1), outcome: "loss" as const, walkedOut: true, place: 2, seats: 2, points: 1, opponents: [{ ...opponent(null, 3), deleted: true }] },
    ];
    fetchGameHistory.mockResolvedValue({ ...HISTORY, friends: { ...HISTORY.friends!, wins: 90, losses: 12, last: ["L", "W", "W"], recent, rival: null } });
    const { container } = show();
    await screen.findByText("Rio");
    expect(container.textContent).toContain("2W · 0D · 1L");
    expect(container.textContent).not.toContain("0–0");
    expect(screen.getByText("Deleted player")).toBeTruthy();
    expect(screen.getByText("1–3")).toBeTruthy();
    expect(screen.getAllByText("Score:").length).toBeGreaterThan(0);
  });

  it("a real 1–(−1) result keeps its score; no opponent is marked as a computer", async () => {
    const recent = [
      { id: "n1", at: iso(0), outcome: "win" as const, walkedOut: false, place: 1, seats: 2, points: 1, opponents: [opponent("Rio", -1)] },
    ];
    fetchGameHistory.mockResolvedValue({ ...HISTORY, friends: { ...HISTORY.friends!, recent, rival: null } });
    show();
    await screen.findByText("Rio");
    expect(screen.getByText("1–−1")).toBeTruthy();
    expect(screen.queryByText("AI")).toBeNull();
  });

  it("tabs move with the arrow keys", async () => {
    fetchGameHistory.mockResolvedValue(HISTORY);
    show();
    const friends = await screen.findByRole("tab", { name: "Friends" });
    fireEvent.keyDown(friends, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { selected: true }).textContent).toBe("Solo");
    expect(screen.getByRole("tabpanel").getAttribute("aria-labelledby")).toBe(screen.getByRole("tab", { name: "Solo" }).id);
  });

  it("a game without a record yet (404) shows the same section, empty", async () => {
    let calls = 0;
    impl.current = () => { calls += 1; return Promise.reject(new PlayApiError(404, "NOT_FOUND")); };
    show(["solo", "online"]);
    await waitFor(() => expect(calls).toBe(1));
    expect(await screen.findByText("Play your first game to start your record.")).toBeTruthy();
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Solo", "Online"]);
  });

  it("shows nothing when the Play data is switched off (404 feature_disabled)", async () => {
    let calls = 0;
    impl.current = () => { calls += 1; return Promise.reject(new PlayApiError(404, "feature_disabled")); };
    const { container } = show();
    await waitFor(() => expect(calls).toBe(1));
    await waitFor(() => expect(container.innerHTML).toBe(""));
  });
});

describe("record helpers", () => {
  it("maps the page's buttons to ways to play, once each", () => {
    expect(recordModes([{ kind: "online" }, { kind: "friends" }, { kind: "daily" }, { kind: "play" }])).toEqual(["online", "friends", "solo"]);
  });

  it("formats seconds as m:ss and other stats as numbers", () => {
    expect(statText("secs", 83)).toBe("1:23");
    expect(statText("darts", 9)).toBe("9");
  });

  it("names today and yesterday, else the date (with the year only when not this year's)", () => {
    const now = new Date(2026, 11, 16, 15);
    expect(dayLabel(new Date(2026, 11, 16, 1).toISOString(), "en", now)).toBe("Today");
    expect(dayLabel(new Date(2026, 11, 15, 23).toISOString(), "en", now)).toBe("Yesterday");
    expect(dayLabel(new Date(2026, 11, 3, 12).toISOString(), "en", now)).toBe("Dec 3");
    expect(dayLabel(new Date(2025, 11, 3, 12).toISOString(), "en", now)).toBe("Dec 3, 2025");
  });
});

describe("puzzleDayLabel", () => {
  it("names a daily run by its puzzle day, so a late run on yesterday's puzzle is not a second Today", () => {
    expect(puzzleDayLabel("2026-12-17", "en", "2026-12-17")).toBe("Today");
    expect(puzzleDayLabel("2026-12-16", "en", "2026-12-17")).toBe("Yesterday");
    expect(puzzleDayLabel("2026-12-10", "en", "2026-12-17")).toBe("Dec 10");
  });
});
