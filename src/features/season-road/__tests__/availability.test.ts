import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";

import { seasonRoadAvailable } from "../flag";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Season Road availability (placeholder XP: local development only)", () => {
  it("exists only in a development build with Season 3 on", () => {
    expect(seasonRoadAvailable(true, "development")).toBe(true);
    expect(seasonRoadAvailable(true, "production")).toBe(false);
    expect(seasonRoadAvailable(true, "test")).toBe(false);
    expect(seasonRoadAvailable(false, "development")).toBe(false);
  });

  it("is off in a staging/production build even with both public flags set", async () => {
    vi.stubEnv("NEXT_PUBLIC_SEASON_3", "1");
    vi.stubEnv("NEXT_PUBLIC_SEASON_ROAD", "1");
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const { SEASON_ROAD_ENABLED } = await import("../flag");
    expect(SEASON_ROAD_ENABLED).toBe(false);
  });

  it("never shows the fixture XP in a production build", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const { useRoadXp, setPlaceholderXp } = await import("../placeholderXp");
    setPlaceholderXp(9000);
    const { result } = renderHook(() => useRoadXp());
    expect(result.current.xp).toBe(0);
  });
});
