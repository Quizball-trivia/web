import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { findDemoMode, type DemoModeCard } from "@/features/demos/demoModes";

const state = vi.hoisted(() => ({
  season3: true,
  auth: { status: "authenticated", user: { id: "acc-1" } as { id: string } | null },
  daily: [] as Array<{ challengeType: string; completedToday: boolean; coinReward: number }>,
}));
const api = vi.hoisted(() => ({ fetchDoneToday: vi.fn() }));

vi.mock("@/lib/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/config")>()),
  get SEASON_3_ENABLED() {
    return state.season3;
  },
}));
vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (s: typeof state.auth) => unknown) => selector(state.auth),
}));
vi.mock("@/lib/auth/useIsGuest", () => ({ useIsGuest: () => state.auth.status !== "authenticated" }));
vi.mock("@/lib/queries/dailyChallenges.queries", () => ({ useDailyChallenges: () => ({ data: state.daily }) }));
vi.mock("@/features/play/season3/playApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/play/season3/playApi")>()),
  fetchDoneToday: (...args: unknown[]) => api.fetchDoneToday(...args),
}));

const { DAILY_CHALLENGE_MODES, doneTodayGames, isDailyDone, msUntilNextReleaseDay, useDailyCompletion } = await import("../playCards");

const mode = (slug: string): DemoModeCard => {
  const found = findDemoMode(slug);
  if (!found) throw new Error(`no demo mode ${slug}`);
  return found;
};
const baDay = (now: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return renderHook(() => useDailyCompletion(), { wrapper });
}

describe("done today: classic summary + run games", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.season3 = true;
    state.auth = { status: "authenticated", user: { id: "acc-1" } };
    state.daily = [];
  });
  afterEach(() => vi.useRealTimers());

  it("keeps an answer only while its day is today's Buenos Aires day", () => {
    const now = new Date("2026-12-04T15:00:00Z");
    expect([...doneTodayGames({ day: "2026-12-04", games: ["minuto"] }, now)]).toEqual(["minuto"]);
    // 02:30 UTC on the 5th is still the 4th in Buenos Aires; 03:30 UTC is the 5th.
    expect([...doneTodayGames({ day: "2026-12-04", games: ["minuto"] }, new Date("2026-12-05T02:30:00Z"))]).toEqual(["minuto"]);
    expect(doneTodayGames({ day: "2026-12-04", games: ["minuto"] }, new Date("2026-12-05T03:30:00Z")).size).toBe(0);
    expect(doneTodayGames(undefined, now).size).toBe(0);
  });

  it("either source marks a game done; neither one's absence erases the other's", () => {
    const minuto = mode("minuto");
    const classic = mode("daily-moneyDrop");
    const both = { isGuest: false, completedByType: new Map([[classic.dailyType!, true]]), doneToday: new Set(["minuto"]) };
    expect(isDailyDone(minuto, both)).toBe(true);
    expect(isDailyDone(classic, both)).toBe(true);
    // The classic summary failed (empty): the run game still shows done.
    expect(isDailyDone(minuto, { ...both, completedByType: new Map() })).toBe(true);
    // done-today failed (empty): the classic daily still shows done.
    expect(isDailyDone(classic, { ...both, doneToday: new Set() })).toBe(true);
    expect(isDailyDone(mode("pistas"), both)).toBe(false);
    expect(isDailyDone(minuto, { ...both, isGuest: true })).toBe(false);
  });

  it("a member's page marks a run game done from /play/done-today next to the classic summary", async () => {
    const classic = mode("daily-moneyDrop");
    state.daily = [{ challengeType: classic.dailyType!, completedToday: true, coinReward: 50 }];
    api.fetchDoneToday.mockResolvedValue({ day: baDay(new Date()), games: ["minuto", "football-draft"] });

    const { result } = setup();
    await waitFor(() => expect(result.current.isDailyCompleted(mode("minuto"))).toBe(true));
    expect(result.current.isDailyCompleted(mode("football-draft"))).toBe(true);
    expect(result.current.isDailyCompleted(classic)).toBe(true);
    expect(result.current.isDailyCompleted(mode("pistas"))).toBe(false);
    expect(result.current.dailyDone).toBeLessThanOrEqual(result.current.dailyTotal);
  });

  it("a failed done-today read leaves the classic summary's marks", async () => {
    const classic = mode("daily-moneyDrop");
    state.daily = [{ challengeType: classic.dailyType!, completedToday: true, coinReward: 50 }];
    api.fetchDoneToday.mockRejectedValue(new Error("down"));

    const { result } = setup();
    await waitFor(() => expect(api.fetchDoneToday).toHaveBeenCalled());
    expect(result.current.isDailyCompleted(classic)).toBe(true);
    expect(result.current.isDailyCompleted(mode("minuto"))).toBe(false);
  });

  it("without the Season 3 flag nothing new is read and the totals are today's", () => {
    state.season3 = false;
    const { result } = setup();
    expect(api.fetchDoneToday).not.toHaveBeenCalled();
    expect(result.current.isDailyCompleted(mode("minuto"))).toBe(false);
    expect(result.current.dailyTotal).toBe(DAILY_CHALLENGE_MODES.filter((m) => m.dailyType).length);
  });

  it("the next Buenos Aires midnight is 03:00 UTC", () => {
    expect(msUntilNextReleaseDay(new Date("2026-12-05T02:59:00Z"))).toBe(60_000);
    expect(msUntilNextReleaseDay(new Date("2026-12-05T03:00:00Z"))).toBe(24 * 3600_000);
  });

  it("a page left open through midnight unchecks yesterday's games at once, then reads the new day", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    vi.setSystemTime(new Date("2026-12-05T02:59:00Z"));
    let answerNewDay: (value: unknown) => void = () => undefined;
    api.fetchDoneToday
      .mockResolvedValueOnce({ day: "2026-12-04", games: ["minuto"] })
      .mockImplementationOnce(() => new Promise((resolve) => { answerNewDay = resolve; }));

    const { result } = setup();
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    expect(api.fetchDoneToday).toHaveBeenCalledWith("acc-1");
    expect(result.current.isDailyCompleted(mode("minuto"))).toBe(true);

    await act(async () => { await vi.advanceTimersByTimeAsync(59_000); });
    expect(result.current.isDailyCompleted(mode("minuto"))).toBe(true);
    expect(api.fetchDoneToday).toHaveBeenCalledTimes(1);

    // Past midnight: the old answer stops counting before any new answer arrives.
    await act(async () => { await vi.advanceTimersByTimeAsync(1_500); });
    expect(result.current.isDailyCompleted(mode("minuto"))).toBe(false);
    expect(api.fetchDoneToday).toHaveBeenCalledTimes(2);

    await act(async () => { answerNewDay({ day: "2026-12-05", games: ["pistas"] }); await vi.advanceTimersByTimeAsync(0); });
    expect(result.current.isDailyCompleted(mode("pistas"))).toBe(true);
    expect(result.current.isDailyCompleted(mode("minuto"))).toBe(false);
  });

  it("an answer for another day never shows as done, even fresh from the server", async () => {
    api.fetchDoneToday.mockResolvedValue({ day: "2001-01-01", games: ["minuto"] });
    const { result } = setup();
    await waitFor(() => expect(api.fetchDoneToday).toHaveBeenCalled());
    await act(async () => undefined);
    expect(result.current.isDailyCompleted(mode("minuto"))).toBe(false);
  });

  it("a server with Play sync off (404) is read once, not retried, and the classic marks stay", async () => {
    const classic = mode("daily-moneyDrop");
    state.daily = [{ challengeType: classic.dailyType!, completedToday: true, coinReward: 50 }];
    const { PlayApiError } = await import("@/features/play/season3/playApi");
    api.fetchDoneToday.mockRejectedValue(new PlayApiError(404, "feature_disabled"));
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useDailyCompletion(), { wrapper });
    await waitFor(() => expect(client.getQueryState(["play", "done-today", "acc-1"])?.status).toBe("error"));
    expect(api.fetchDoneToday).toHaveBeenCalledTimes(1);
    expect(result.current.isDailyCompleted(classic)).toBe(true);
    expect(result.current.isDailyCompleted(mode("minuto"))).toBe(false);
  });

  it("guests read nothing", () => {
    state.auth = { status: "unauthenticated", user: null };
    setup();
    expect(api.fetchDoneToday).not.toHaveBeenCalled();
  });
});
