import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const seen = vi.hoisted(() => ({ calls: [] as string[][], season3: true, native: false }));
vi.mock("@/lib/analytics/game-events", () => ({ trackStoreTestSeen: (...args: string[]) => seen.calls.push(args) }));
vi.mock("@/lib/config", () => ({ get SEASON_3_ENABLED() { return seen.season3; } }));
vi.mock("@/features/store/nativeBilling", () => ({ get nativeStore() { return seen.native; } }));

import { RUNNING, storeTestGroup, useStoreTest } from "../storeTests";

const ids = Array.from({ length: 20_000 }, (_, i) => `${(i * 2654435761 >>> 0).toString(16).padStart(8, "0")}-0000-4000-8000-${i.toString(16).padStart(12, "0")}`);

beforeEach(() => { Object.assign(RUNNING, { dress_up: true, save_shirt: true }); seen.calls = []; seen.season3 = true; seen.native = false; });
afterEach(cleanup);

it("splits members in half, and each half of one test in half again for the other", () => {
  const share = (list: string[], test: "dress_up" | "save_shirt") => list.filter((id) => storeTestGroup(test, id) === "test").length / list.length;
  expect(share(ids, "dress_up")).toBeCloseTo(0.5, 1);
  expect(Math.abs(share(ids, "dress_up") - 0.5)).toBeLessThan(0.02);
  for (const group of ["test", "control"]) {
    const half = ids.filter((id) => storeTestGroup("dress_up", id) === group);
    expect(Math.abs(share(half, "save_shirt") - 0.5)).toBeLessThan(0.02);
  }
});

it("records a member once per test, in the group they are given", () => {
  const first = renderHook(() => useStoreTest("dress_up", "once"));
  first.unmount();
  renderHook(() => useStoreTest("dress_up", "once"));
  expect(seen.calls).toEqual([["dress_up", storeTestGroup("dress_up", "once"), "play"]]);
  renderHook(() => useStoreTest("save_shirt", "once"));
  expect(seen.calls).toHaveLength(2);
  // On the result, too, however often it was met on Play.
  renderHook(() => useStoreTest("save_shirt", "once", true, "result"));
  expect(seen.calls.at(-1)).toEqual(["save_shirt", storeTestGroup("save_shirt", "once"), "result"]);
});

it("leaves out guests, the phone app and the old site", () => {
  expect(renderHook(() => useStoreTest("dress_up", undefined)).result.current).toBeNull();
  seen.native = true;
  expect(renderHook(() => useStoreTest("dress_up", "a")).result.current).toBeNull();
  seen.native = false;
  seen.season3 = false;
  expect(renderHook(() => useStoreTest("dress_up", "a")).result.current).toBeNull();
  expect(seen.calls).toEqual([]);
});

it("gives nobody a group in a test that is off", () => {
  RUNNING.dress_up = false;
  expect(renderHook(() => useStoreTest("dress_up", "off")).result.current).toBeNull();
  expect(seen.calls).toEqual([]);
});
