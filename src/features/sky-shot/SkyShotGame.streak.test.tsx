import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Longshot's last kick → the streak moment → the result. The run itself is the daily hook's (mocked): this drives the
 * screen through "last answer on screen", "Finish", the moment and its close.
 */
const daily = vi.hoisted(() => ({ current: null as unknown as Record<string, unknown> }));
const api = vi.hoisted(() => ({ fetchRewards: vi.fn(), ACCOUNT_MISMATCH: "account_mismatch" as const }));
const seenKeys = vi.hoisted(() => new Set<string>());

vi.mock("next/dynamic", () => ({ default: () => () => null }));
// The game preloads its 3D scene; that import could outlive the test and fail the run.
vi.mock("./SkyShotScene", () => ({ SkyShotScene: () => null }));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "en", t: (key: string) => key }) }));
vi.mock("@/features/wordgames/daily/useWordDaily", () => ({ useWordDaily: () => daily.current, useServerNow: () => Date.parse("2026-12-22T12:00:00Z") }));
vi.mock("@/features/rewards/rewards.api", async (original) => ({ ...(await original<typeof import("@/features/rewards/rewards.api")>()), ...api }));
vi.mock("@/features/streaks/usePlayerStreak", () => ({ usePlayerStreak: () => ({ member: null }) }));
vi.mock("@/hooks/usePlayerAvatar", () => ({ usePlayerAvatar: () => ({ avatarCustomization: null }) }));
vi.mock("@/features/store/components/CoinIcon", () => ({ CoinIcon: () => null }));
vi.mock("@/features/marketing/public/PublicLinks", () => ({ SignInLink: () => null }));
vi.mock("./skyShot.game", async (original) => ({ ...(await original<typeof import("./skyShot.game")>()), loadSkyShotStreak: async () => ({ current: 3, best: 3, playedToday: true }) }));
vi.mock("./SkyShotEnd", async (original) => ({ ...(await original<typeof import("./SkyShotEnd")>()), SkyShotEnd: () => <div data-end />, useWideScreen: () => false }));
vi.mock("@/features/streaks/StreakMoment", () => ({
  StreakMoment: ({ data, over, onClose }: { data: { days: number; pay: { coins: number } | null }; over: string; onClose: () => void }) => (
    <button data-moment={data.days} data-coins={data.pay?.coins} data-over={over} onClick={onClose} />
  ),
}));
vi.mock("@/features/streaks/streakMoments", async (original) => ({
  ...(await original<typeof import("@/features/streaks/streakMoments")>()),
  seen: (key: string) => seenKeys.has(key),
  markSeen: (key: string) => { seenKeys.add(key); },
}));

const { SkyShotGame } = await import("./SkyShotGame");

const kick = { tier: 2, points: 60, found: "Pirlo", prompt: null, obvious: null, rarest: null, total: null };
const runState = (done: boolean) => ({
  done, open: !done, kick: 6, totalKicks: 7, kickMs: 25_000, tierPoints: [10, 30, 60, 85, 100], maxScore: 700, score: done ? 300 : 240,
  prompt: null, lockedUntil: null, attempt: 0, last: null, deadline: null, checkingUntil: null, serverNow: "2026-12-22T12:00:00Z",
  settled: done ? { ...kick, reason: "found" } : null, results: done ? Array(7).fill(kick) : Array(6).fill(kick), ranked: true, rank: 4,
});
const setView = vi.fn();
const hook = (done: boolean, owner = "member-1", view = "play") => ({
  today: "2026-12-22", day: "2026-12-22", days: ["2026-12-22"], versions: {}, authReady: true, autoStart: { due: false, ready: true, chosen: false, listDay: null, spend: () => {} }, owner, guestLockedOut: false, guestOnPastBoard: false, todayMissing: false,
  run: { run: { id: "run-1", version: done ? 9 : 8 } }, state: runState(done), view, setView, pending: null, notice: null, clock: { serverMs: 0, perfMs: 0 }, boardRefresh: 0,
  play: vi.fn(), openDay: vi.fn(), next: vi.fn(), answer: vi.fn(), reload: vi.fn(),
});
const rewards = (extended: boolean) => ({
  enabled: true,
  streak: {
    rule: "sky_shot", days: 4, countedToday: true, week: [], freezes: 3, freezesMax: 3, freezeCoins: 500, todayEndsAt: "2026-12-23T03:00:00Z",
    pay: { today: 400, todayDays: 4, next: { days: 7, coins: 500, inDays: 3 }, tiers: [{ from: 1, coins: 300 }, { from: 3, coins: 400 }, { from: 7, coins: 500 }] },
  },
  finish: { source: "sky_shot", ref: "run-1", receipts: [], streak: extended ? { day: "2026-12-22", days: 4, extended: true, milestone: null, freezeEarned: false, coins: 400 } : null },
});

const flush = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };
const finishButton = () => document.querySelector<HTMLButtonElement>("[data-sky-shot-finish]");
const moment = () => document.querySelector<HTMLButtonElement>("[data-moment]");

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  seenKeys.clear();
  api.fetchRewards.mockResolvedValue(rewards(true));
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

/** Plays the last kick: the run is seen unfinished, then finished, and the ball lands (the result sheet with Finish). */
async function lastKick(owner = "member-1") {
  daily.current = hook(false, owner);
  const view = render(<SkyShotGame locale="en" onExit={() => undefined} />);
  await flush(50);
  daily.current = hook(true, owner);
  view.rerender(<SkyShotGame locale="en" onExit={() => undefined} />);
  await flush(7_000);
  return view;
}

describe("Longshot: the streak moment plays before the result", () => {
  it("Finish opens the moment over the scene with the day's coins; closing it goes on to the result, once", async () => {
    await lastKick();
    expect(api.fetchRewards).toHaveBeenCalledWith({ source: "sky_shot", ref: "run-1" }, "member-1");
    expect(moment()).toBeNull();
    fireEvent.click(finishButton()!);
    expect(moment()).toHaveAttribute("data-moment", "4");
    expect(moment()).toHaveAttribute("data-coins", "400");
    expect(moment()).toHaveAttribute("data-over", "scene");
    // The result is not opened yet, and the kick's own sheet is out of the way.
    expect(setView).not.toHaveBeenCalled();
    expect(finishButton()).toBeNull();

    fireEvent.click(moment()!);
    expect(setView).toHaveBeenCalledWith("end");
    expect(moment()).toBeNull();
    // Marked seen under the reward host's own key, so Play never plays the same moment again.
    expect(seenKeys.has("finish:sky_shot:run-1")).toBe(true);
  });

  it("the moment goes with its run: another account's run arriving under it brings the HUD back, never an empty stadium", async () => {
    const view = await lastKick();
    fireEvent.click(finishButton()!);
    expect(moment()).not.toBeNull();
    // Signed out in another tab: the page now holds a guest's own unfinished run.
    daily.current = { ...hook(false, "guest"), run: { run: { id: "run-2", version: 1 } } };
    view.rerender(<SkyShotGame locale="en" onExit={() => undefined} />);
    await flush(50);
    expect(moment()).toBeNull();
    expect(document.querySelector("[data-daily-score]")).not.toBeNull();
    expect(setView).not.toHaveBeenCalled();
  });

  it("a finish that did not add a streak day (a second run, an old day) goes straight to the result", async () => {
    api.fetchRewards.mockResolvedValue(rewards(false));
    await lastKick();
    fireEvent.click(finishButton()!);
    expect(moment()).toBeNull();
    expect(setView).toHaveBeenCalledWith("end");
  });

  it("the rewards being off or unreachable never holds the result back", async () => {
    api.fetchRewards.mockResolvedValue(null);
    await lastKick();
    fireEvent.click(finishButton()!);
    expect(moment()).toBeNull();
    expect(setView).toHaveBeenCalledWith("end");
  });

  it("a guest is never asked, and a result opened again later (not finished in this sitting) plays nothing", async () => {
    await lastKick("guest");
    expect(api.fetchRewards).not.toHaveBeenCalled();
    cleanup();
    daily.current = hook(true);
    render(<SkyShotGame locale="en" onExit={() => undefined} />);
    await flush(7_000);
    expect(api.fetchRewards).not.toHaveBeenCalled();
    fireEvent.click(finishButton()!);
    expect(moment()).toBeNull();
    expect(setView).toHaveBeenCalledWith("end");
  });
});
