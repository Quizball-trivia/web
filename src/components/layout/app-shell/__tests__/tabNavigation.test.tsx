import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ path: "/play" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path }));

import { useTabNavigation } from "../tabNavigation";

const TABS = ["/play", "/social", "/leaderboard"];
const prefetches = (tabs: ReturnType<typeof useTabNavigation>) => TABS.map((path, i) => tabs.linkProps(path, path, i).prefetch);

describe("useTabNavigation", () => {
  beforeEach(() => {
    nav.path = "/play";
    vi.useFakeTimers();
    vi.stubGlobal("requestIdleCallback", undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, "connection");
  });

  it("loads a member's tabs ahead one at a time, and nothing more after the last", () => {
    const { result } = renderHook(() => useTabNavigation(true, TABS.length));
    expect(prefetches(result.current)).toEqual([undefined, undefined, undefined]);
    act(() => { vi.advanceTimersByTime(400); });
    expect(prefetches(result.current)).toEqual([true, undefined, undefined]);
    for (let i = 0; i < 5; i++) act(() => { vi.advanceTimersByTime(400); });
    expect(prefetches(result.current)).toEqual([true, true, true]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("loads nothing ahead on a data-saving connection", () => {
    Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData: true } });
    const { result } = renderHook(() => useTabNavigation(true, TABS.length));
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(prefetches(result.current)).toEqual([undefined, undefined, undefined]);
  });

  it("a guest loads only the public tab they reach for, never one behind the sign-in", () => {
    const { result } = renderHook(() => useTabNavigation(false, TABS.length));
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(prefetches(result.current)).toEqual([false, false, false]);
    act(() => result.current.linkProps("/social", "/social", 1).onTouchStart?.());
    expect(prefetches(result.current)).toEqual([false, false, false]);
    act(() => result.current.linkProps("/leaderboard", "/leaderboard", 2).onPointerEnter?.());
    expect(prefetches(result.current)).toEqual([false, false, true]);
  });

  it("lights the tapped tab at once, follows the last tap, and lets go on any arrival", () => {
    const { result, rerender } = renderHook(() => useTabNavigation(true, TABS.length));
    act(() => result.current.linkProps("/social", "/social", 1).onNavigate());
    expect(result.current.tapped).toBe("/social");
    act(() => result.current.linkProps("/leaderboard", "/leaderboard", 2).onNavigate());
    expect(result.current.tapped).toBe("/leaderboard");
    nav.path = "/profile";
    rerender();
    expect(result.current.tapped).toBeNull();
  });

  it("lets go of the tab when its navigation ends without leaving the page, but not of a newer tap", () => {
    const { result } = renderHook(() => useTabNavigation(true, TABS.length));
    act(() => result.current.linkProps("/social", "/social", 1).onNavigate());
    act(() => result.current.linkProps("/leaderboard", "/leaderboard", 2).onNavigate());
    act(() => result.current.settled("/social"));
    expect(result.current.tapped).toBe("/leaderboard");
    act(() => result.current.settled("/leaderboard"));
    expect(result.current.tapped).toBeNull();
  });
});
