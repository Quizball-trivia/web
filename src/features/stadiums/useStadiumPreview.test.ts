import { STADIUMS } from "./catalog";
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useStadiumPreview } from "./useStadiumPreview";

const auth = vi.hoisted(() => ({ status: "authenticated", user: { id: "first" } }));
vi.mock("@/stores/auth.store", () => ({ useAuthStore: (select: (s: typeof auth) => unknown) => select(auth) }));

afterEach(() => {
  vi.unstubAllEnvs();
  localStorage.clear();
});

it("shares the local choice between profile and store and keeps it per account", () => {
  vi.stubEnv("NODE_ENV", "development");
  const profile = renderHook(() => useStadiumPreview(true));
  const store = renderHook(() => useStadiumPreview(true));
  expect(profile.result.current?.owned).toEqual(STADIUMS.map(s => s.id));
  expect(profile.result.current?.equipped).toBe("tbilisi");
  act(() => { profile.result.current?.choose("madrid"); });
  expect(store.result.current?.equipped).toBe("madrid");
  auth.user.id = "second";
  profile.rerender();
  expect(profile.result.current?.equipped).toBe("tbilisi");
  auth.user.id = "first";
  profile.rerender();
  expect(profile.result.current?.equipped).toBe("madrid");
  act(() => { profile.result.current?.choose(null); });
  expect(store.result.current?.equipped).toBeNull();
});

it("never overrides a live loadout or a production profile", () => {
  vi.stubEnv("NODE_ENV", "development");
  expect(renderHook(() => useStadiumPreview(false)).result.current).toBeNull();
  vi.stubEnv("NODE_ENV", "production");
  expect(renderHook(() => useStadiumPreview(true)).result.current).toBeNull();
});
