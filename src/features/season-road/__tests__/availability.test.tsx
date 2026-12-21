import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock("@/lib/api/client", () => api);
const nav = vi.hoisted(() => ({ notFound: vi.fn(() => { throw new Error("NOT_FOUND"); }) }));
vi.mock("next/navigation", async (orig) => ({ ...(await orig<object>()), notFound: nav.notFound, useSearchParams: () => new URLSearchParams() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.clearAllMocks();
});

const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;

async function season3Off() {
  vi.stubEnv("NEXT_PUBLIC_SEASON_3", "");
  vi.resetModules();
  const { useAuthStore } = await import("@/stores/auth.store");
  useAuthStore.setState({ status: "authenticated", user: { id: "member-1" } as never });
}

async function season3OnRoadOff() {
  vi.stubEnv("NEXT_PUBLIC_SEASON_3", "1");
  vi.stubEnv("NEXT_PUBLIC_S3_SEASON_ROAD", "");
  vi.resetModules();
  const { useAuthStore } = await import("@/stores/auth.store");
  useAuthStore.setState({ status: "authenticated", user: { id: "member-1" } as never });
}

// Owner 12-21: the Season Road and Season Pass stay hidden until finished, on staging too.
describe("Season Road with Season 3 on and its own switch off: nothing of it is reachable", () => {
  it("the build flag is off", async () => {
    await season3OnRoadOff();
    const { SEASON_ROAD_ENABLED } = await import("../flag");
    expect(SEASON_ROAD_ENABLED).toBe(false);
  });

  it("/store/road is not found", { timeout: 20_000 }, async () => {
    await season3OnRoadOff();
    const { default: Page } = (await import("@/app/(app)/store/road/page")) as { default: () => ReactNode };
    expect(() => render(<Page />, { wrapper })).toThrow("NOT_FOUND");
  });

  it("the store strip renders nothing", async () => {
    await season3OnRoadOff();
    const { SeasonRoadEntry } = await import("@/features/store/season-road/SeasonRoadEntry");
    const { container } = render(<SeasonRoadEntry />, { wrapper });
    expect(container.innerHTML).toBe("");
  });

  it("the Road is never read and reads as off", async () => {
    await season3OnRoadOff();
    const { useRoad } = await import("../useRoad");
    const { result } = renderHook(() => useRoad(), { wrapper });
    expect(result.current).toMatchObject({ road: null, off: true, member: false, loading: false });
    expect(api.apiFetch).not.toHaveBeenCalled();
  });

  it("a Road item in the Collection names no Season Pass level and links nowhere", async () => {
    await season3OnRoadOff();
    const { howLine, getItHref } = await import("@/features/profile/season3/collection/entry");
    const entry = { kind: "item", slot: "ball", path: { source: "road", level: 40, target: 40 }, price: null } as never;
    expect(howLine(entry, (key) => key, "en")).toBe("profileCollection.collection.offSale");
    expect(getItHref(entry)).toBeNull();
  });
});

describe("Season Road with NEXT_PUBLIC_SEASON_3 off: nothing of it is reachable", () => {
  it("the build flag is off", async () => {
    await season3Off();
    const { SEASON_ROAD_ENABLED } = await import("../flag");
    expect(SEASON_ROAD_ENABLED).toBe(false);
  });

  it("/store/road is not found", { timeout: 20_000 }, async () => {
    await season3Off();
    const { default: Page } = (await import("@/app/(app)/store/road/page")) as { default: () => ReactNode };
    expect(() => render(<Page />, { wrapper })).toThrow("NOT_FOUND");
  });

  it("the store strip renders nothing", async () => {
    await season3Off();
    const { SeasonRoadEntry } = await import("@/features/store/season-road/SeasonRoadEntry");
    const { container } = render(<SeasonRoadEntry />, { wrapper });
    expect(container.innerHTML).toBe("");
  });

  it("the Road is never read and reads as off", async () => {
    await season3Off();
    const { useRoad } = await import("../useRoad");
    const { result } = renderHook(() => useRoad(), { wrapper });
    expect(result.current).toMatchObject({ road: null, off: true, member: false, loading: false });
    expect(api.apiFetch).not.toHaveBeenCalled();
  });

  it("with Season 3 and the Road's own switch on, the page exists in any build (the Season Pass's Stripe return)", async () => {
    vi.stubEnv("NEXT_PUBLIC_SEASON_3", "1");
    vi.stubEnv("NEXT_PUBLIC_S3_SEASON_ROAD", "1");
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const { SEASON_ROAD_ENABLED } = await import("../flag");
    expect(SEASON_ROAD_ENABLED).toBe(true);
  });

  it("the Road's switch alone does nothing without Season 3", async () => {
    vi.stubEnv("NEXT_PUBLIC_SEASON_3", "");
    vi.stubEnv("NEXT_PUBLIC_S3_SEASON_ROAD", "1");
    vi.resetModules();
    const { SEASON_ROAD_ENABLED } = await import("../flag");
    expect(SEASON_ROAD_ENABLED).toBe(false);
  });

  it("never shows the dev placeholder XP in a production build", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const { useRoadXp, setPlaceholderXp } = await import("../placeholderXp");
    setPlaceholderXp(9000);
    const { result } = renderHook(() => useRoadXp());
    expect(result.current.xp).toBe(0);
  });
});
