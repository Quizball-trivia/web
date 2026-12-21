import { describe, expect, it } from "vitest";
import { hotBadgeKind } from "../HotGames";

describe("Hot games badge", () => {
  it("Trending only on the first card and only with server popularity numbers", () => {
    expect(hotBadgeKind(false, 0, true)).toBe("trending");
    expect(hotBadgeKind(false, 1, true)).toBeNull();
    expect(hotBadgeKind(false, 0, false)).toBeNull();
  });

  it("New wins over Trending, with or without numbers", () => {
    expect(hotBadgeKind(true, 0, true)).toBe("new");
    expect(hotBadgeKind(true, 2, false)).toBe("new");
  });
});
