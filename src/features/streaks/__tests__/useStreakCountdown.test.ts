import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useStreakCountdown } from "../useStreakCountdown";

afterEach(() => { vi.useRealTimers(); });

it("uses the current time when an offer arrives after an idle period", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-18T12:00:00Z"));
  const view = renderHook((target: string | null) => useStreakCountdown(target, (_, args) => JSON.stringify(args)), {
    initialProps: null as string | null,
  });
  expect(view.result.current).toBeNull();
  vi.setSystemTime(new Date("2026-12-18T14:00:00Z"));
  view.rerender("2026-12-18T14:10:00Z");
  expect(view.result.current).toBe(JSON.stringify({ m: 10 }));
  act(() => { vi.advanceTimersByTime(60_000); });
  expect(view.result.current).toBe(JSON.stringify({ m: 9 }));
  view.unmount();
  expect(vi.getTimerCount()).toBe(0);
});
