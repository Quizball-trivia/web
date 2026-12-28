import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth.store";
import { DailyGameApiError } from "@/lib/repositories/dailyGameApi";
import { useWordDaily } from "../useWordDaily";
import type { WordDailyApi, WordRun, WordRunStateBase } from "../wordDaily.api";

const DAY = "2026-10-12";
const CALENDAR = { contentStart: "2026-10-10", rankedStart: "2026-10-11", publishedDays: 30 };
const run = (version: number, checking: boolean): WordRun<WordRunStateBase> => ({
  run: { id: "r1", version },
  state: {
    day: DAY, open: true, done: false, score: 0, ranked: false, serverNow: new Date().toISOString(),
    deadline: new Date(Date.now() + 20_000).toISOString(),
    checkingUntil: checking ? new Date(Date.now() + 8_000).toISOString() : null,
  },
});

describe("useWordDaily: a reload in the middle of an answer check", () => {
  beforeEach(() => { useAuthStore.setState({ status: "authenticated", user: { id: "member-1" } as never }); });
  afterEach(() => { vi.useRealTimers(); });

  it("reads the run every second until the verdict is in, also after a failed read, not only when the check could last", async () => {
    const start = vi.fn()
      .mockResolvedValueOnce(run(3, true))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValue(run(4, false));
    const api = { boards: vi.fn(async () => ({ days: { [DAY]: 1 } })), current: vi.fn(async () => ({ run: null })), start } as unknown as WordDailyApi<WordRunStateBase, "right">;
    const hook = renderHook(() => useWordDaily<WordRunStateBase, "right">({ api, calendar: CALENDAR, locale: "en", initialDay: DAY }));
    await waitFor(() => expect(hook.result.current.day).toBe(DAY));
    await act(async () => { await hook.result.current.play(); });
    expect(hook.result.current.state?.checkingUntil).toBeTruthy();
    await waitFor(() => expect(hook.result.current.run?.run.version).toBe(4), { timeout: 5_000 });
    expect(hook.result.current.state?.checkingUntil).toBeNull();
  });

  it("a quiet read takes points that came later, opens no screen, and never gets in the way of a move", async () => {
    const at = (version: number, over: Partial<WordRunStateBase>) => ({ ...run(version, false), state: { ...run(version, false).state, ranked: true, ...over } });
    const current = vi.fn(async (): Promise<unknown> => ({ run: null }));
    const start = vi.fn(async () => at(3, {}));
    let reply: (value: unknown) => void = () => undefined;
    const answer = vi.fn(() => new Promise((resolve) => { reply = resolve; }));
    const api = { boards: vi.fn(async () => ({ days: { [DAY]: 1 } })), current, start, answer } as unknown as WordDailyApi<WordRunStateBase, "right">;
    const hook = renderHook(() => useWordDaily<WordRunStateBase, "right">({ api, calendar: CALENDAR, locale: "en", initialDay: DAY }));
    await waitFor(() => expect(hook.result.current.day).toBe(DAY));
    await act(async () => { await hook.result.current.play(); });
    act(() => hook.result.current.setView("intro"));
    current.mockResolvedValue(at(3, { score: 60 }));
    await act(async () => { await hook.result.current.refresh(); });
    expect(hook.result.current).toMatchObject({ view: "intro", pending: null, state: { score: 60 } });
    // A slow connection: the next read waits for the one under way.
    let slow: (value: unknown) => void = () => undefined;
    current.mockImplementationOnce(() => new Promise((resolve) => { slow = resolve; }));
    const before = current.mock.calls.length;
    act(() => { void hook.result.current.refresh(); void hook.result.current.refresh(); });
    expect(current).toHaveBeenCalledTimes(before + 1);
    await act(async () => { slow(at(3, { score: 60 })); });
    // Overtaken by another copy of the same version (a re-sync), it is dropped.
    current.mockImplementationOnce(() => new Promise((resolve) => { slow = resolve; }));
    act(() => { void hook.result.current.refresh(); });
    start.mockResolvedValueOnce(at(3, { score: 85 }));
    await act(async () => { await hook.result.current.play(); });
    await act(async () => { slow(at(3, { score: 60 })); });
    expect(hook.result.current.state?.score).toBe(85);
    current.mockResolvedValue(at(3, { score: 60 }));
    // One that hangs does not end the reading.
    vi.useFakeTimers();
    current.mockImplementationOnce(() => new Promise(() => {}));
    act(() => { void hook.result.current.refresh(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
    vi.useRealTimers();
    await act(async () => { await hook.result.current.refresh(); });
    expect(hook.result.current.state?.score).toBe(60);
    // A move is on its way: its own reply is the newer copy.
    const reads = current.mock.calls.length;
    act(() => { void hook.result.current.answer("x"); });
    await act(async () => { await hook.result.current.refresh(); });
    expect(current).toHaveBeenCalledTimes(reads);
    await act(async () => { reply({ ...at(4, { open: false, done: true, score: 60 }), result: "right" }); });
    const board = hook.result.current.boardRefresh;
    current.mockResolvedValue(at(4, { open: false, done: true, score: 145 }));
    await act(async () => { await hook.result.current.refresh(); });
    expect(hook.result.current.state?.score).toBe(145);
    expect(hook.result.current.boardRefresh).toBe(board + 1);
    current.mockRejectedValue(new TypeError("Failed to fetch"));
    await act(async () => { await hook.result.current.refresh(); });
    expect(hook.result.current.notice).toBeNull();
  });

  it("a quiet read never brings back a run that a refused move took off the screen", async () => {
    const at = (version: number) => ({ ...run(version, false), state: { ...run(version, false).state, ranked: true } });
    const current = vi.fn(async (): Promise<unknown> => ({ run: null }));
    const answer = vi.fn(async () => { throw new DailyGameApiError("content_changed", 409); });
    const api = { boards: vi.fn(async () => ({ days: { [DAY]: 1 } })), current, start: vi.fn(async () => at(3)), answer } as unknown as WordDailyApi<WordRunStateBase, "right">;
    const hook = renderHook(() => useWordDaily<WordRunStateBase, "right">({ api, calendar: CALENDAR, locale: "en", initialDay: DAY }));
    await waitFor(() => expect(hook.result.current.day).toBe(DAY));
    await act(async () => { await hook.result.current.play(); });
    let slow: (value: unknown) => void = () => undefined;
    current.mockImplementationOnce(() => new Promise((resolve) => { slow = resolve; }));
    act(() => { void hook.result.current.refresh(); });
    await act(async () => { await hook.result.current.answer("x"); });
    expect(hook.result.current.state).toBeNull();
    await act(async () => { slow(at(3)); });
    expect(hook.result.current.state).toBeNull();
  });
});
