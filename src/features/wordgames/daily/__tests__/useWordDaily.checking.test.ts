import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/auth.store";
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
});
