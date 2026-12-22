import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth.store";
import { useWordDaily } from "../useWordDaily";
import type { WordDailyApi, WordRunStateBase } from "../wordDaily.api";

const CALENDAR = { contentStart: "2026-10-10", rankedStart: "2026-10-11", publishedDays: 30 };
const run = (day: string, done: boolean) => ({
  run: { id: `r-${day}`, version: done ? 2 : 1 },
  state: { day, open: false, deadline: null, serverNow: new Date().toISOString(), done, score: 0, ranked: true },
});
const comeBack = () => act(async () => { document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("focus")); });

function open(finished: boolean | (() => boolean) = true, initialDay?: string) {
  const done = () => (typeof finished === "function" ? finished() : finished);
  const played = new Set<string>();
  const api = {
    boards: vi.fn(async () => ({ days: { "2026-10-15": 1, "2026-10-16": 1, "2026-10-17": 1 } })),
    current: vi.fn(async (day: string) => (played.has(day) ? run(day, done()) : { run: null })),
    start: vi.fn(async (day: string) => { played.add(day); return run(day, done()); }),
    answer: vi.fn(async (sent: { state: { day: string } }) => ({ ...run(sent.state.day, true), run: { id: `r-${sent.state.day}`, version: 3 }, result: "right" as const })),
  } as unknown as WordDailyApi<WordRunStateBase, "right">;
  return renderHook(() => useWordDaily<WordRunStateBase, "right">({ api, calendar: CALENDAR, locale: "en", initialDay }));
}

describe("useWordDaily: a page left open into the next day", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-16T12:00:00Z"));
    useAuthStore.setState({ status: "authenticated", user: { id: "member-1" } as never });
  });
  afterEach(() => { vi.useRealTimers(); });

  it("the finished result makes way for the new board when the player comes back, not before", async () => {
    const { result } = open();
    await waitFor(() => expect(result.current.day).toBe("2026-10-16"));
    await act(async () => { await result.current.play(); });
    expect(result.current.view).toBe("end");
    await comeBack();
    expect([result.current.day, result.current.view]).toEqual(["2026-10-16", "end"]);
    vi.setSystemTime(new Date("2026-10-17T12:00:00Z"));
    expect(result.current.day).toBe("2026-10-16");
    await comeBack();
    await waitFor(() => expect([result.current.day, result.current.view]).toEqual(["2026-10-17", "intro"]));
  });

  it("a result that has been up for a while makes way by itself at midnight, one only just up does not", async () => {
    const page = performance.now();
    const clock = vi.spyOn(performance, "now").mockReturnValue(page);
    const minute: Array<() => void> = [];
    const every = window.setInterval.bind(window);
    const intervals = vi.spyOn(window, "setInterval").mockImplementation(((run: () => void, ms?: number) => {
      if (ms === 60_000) minute.push(run);
      return every(run, ms);
    }) as never);
    try {
      for (const [waited, day] of [[10 * 60_000, "2026-10-17"], [5_000, "2026-10-16"]] as const) {
        vi.setSystemTime(new Date("2026-10-16T12:00:00Z"));
        clock.mockReturnValue(page);
        const { result, unmount } = open();
        await waitFor(() => expect(result.current.day).toBe("2026-10-16"));
        await act(async () => { await result.current.play(); });
        clock.mockReturnValue(page + waited);
        vi.setSystemTime(new Date("2026-10-17T12:00:00Z"));
        // The page's own minute check, with the page in view all along: nobody came back to it.
        await act(async () => { minute.forEach((check) => check()); });
        await waitFor(() => expect(result.current.today).toBe("2026-10-17"));
        await waitFor(() => expect(result.current.day).toBe(day));
        unmount();
        minute.length = 0;
      }
    } finally {
      clock.mockRestore();
      intervals.mockRestore();
    }
  });

  it("a last answer given after midnight shows its result, whatever happened to the page while playing", async () => {
    let done = false;
    const { result } = open(() => done);
    await waitFor(() => expect(result.current.day).toBe("2026-10-16"));
    await act(async () => { await result.current.play(); });
    vi.setSystemTime(new Date("2026-10-17T12:00:00Z"));
    await comeBack();
    await waitFor(() => expect(result.current.today).toBe("2026-10-17"));
    done = true;
    await act(async () => { await result.current.answer("x"); });
    expect([result.current.day, result.current.state?.done]).toEqual(["2026-10-16", true]);
    // The board's own ending is still on screen: the result has not been opened, so nothing takes it away.
    await comeBack();
    await act(async () => { await new Promise((done) => setTimeout(done, 20)); });
    expect([result.current.day, result.current.view]).toEqual(["2026-10-16", "play"]);
    await act(async () => { result.current.setView("end"); });
    await comeBack();
    await waitFor(() => expect([result.current.day, result.current.view]).toEqual(["2026-10-17", "intro"]));
  });

  it("a phone that wakes up before its connection does still gets the new day once it is back", async () => {
    const boards = vi.fn(async () => ({ days: { "2026-10-16": 1 } as Record<string, number> }));
    const api = {
      boards, current: vi.fn(async () => ({ run: null })), start: vi.fn(), answer: vi.fn(),
    } as unknown as WordDailyApi<WordRunStateBase, "right">;
    const { result } = renderHook(() => useWordDaily<WordRunStateBase, "right">({ api, calendar: CALENDAR, locale: "en" }));
    await waitFor(() => expect(result.current.day).toBe("2026-10-16"));
    boards.mockRejectedValueOnce(new Error("offline"));
    boards.mockResolvedValue({ days: { "2026-10-16": 1, "2026-10-17": 1 } });
    vi.setSystemTime(new Date("2026-10-17T12:00:00Z"));
    await comeBack();
    await waitFor(() => expect(boards).toHaveBeenCalledTimes(2));
    expect(result.current.day).toBe("2026-10-16");
    await act(async () => { window.dispatchEvent(new Event("online")); });
    await waitFor(() => expect(result.current.day).toBe("2026-10-17"));
  });

  it("today's finished result opened from the archive makes way like the one just played", async () => {
    const { result } = open();
    await waitFor(() => expect(result.current.day).toBe("2026-10-16"));
    await act(async () => { await result.current.play(); });
    await act(async () => { result.current.openDay("2026-10-16"); });
    await act(async () => { await result.current.play(); });
    expect(result.current.view).toBe("end");
    vi.setSystemTime(new Date("2026-10-17T12:00:00Z"));
    await comeBack();
    await waitFor(() => expect([result.current.day, result.current.view]).toEqual(["2026-10-17", "intro"]));
  });

  it("yesterday's run opened again from the archive after midnight keeps its result", async () => {
    let done = false;
    const { result } = open(() => done);
    await waitFor(() => expect(result.current.day).toBe("2026-10-16"));
    await act(async () => { await result.current.play(); });
    vi.setSystemTime(new Date("2026-10-17T12:00:00Z"));
    await comeBack();
    await waitFor(() => expect(result.current.today).toBe("2026-10-17"));
    act(() => { result.current.openDay("2026-10-16"); });
    done = true;
    await act(async () => { await result.current.play(); });
    expect([result.current.day, result.current.view]).toEqual(["2026-10-16", "end"]);
    vi.setSystemTime(new Date("2026-10-18T12:00:00Z"));
    await comeBack();
    await act(async () => { await new Promise((done) => setTimeout(done, 50)); });
    expect(result.current.day).toBe("2026-10-16");
  });

  it("a run in progress and an older day opened on purpose both stay", async () => {
    const live = open(false);
    await waitFor(() => expect(live.result.current.day).toBe("2026-10-16"));
    await act(async () => { await live.result.current.play(); });
    const old = open(true, "2026-10-15");
    await waitFor(() => expect(old.result.current.day).toBe("2026-10-15"));
    await act(async () => { await old.result.current.play(); });
    vi.setSystemTime(new Date("2026-10-17T12:00:00Z"));
    await comeBack();
    await waitFor(() => expect(live.result.current.today).toBe("2026-10-17"));
    expect([live.result.current.day, live.result.current.view]).toEqual(["2026-10-16", "play"]);
    expect([old.result.current.day, old.result.current.view]).toEqual(["2026-10-15", "end"]);
  });
});
