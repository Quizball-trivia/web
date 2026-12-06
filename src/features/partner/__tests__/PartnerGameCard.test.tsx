import { describe, expect, it } from "vitest";
import type { PartnerGameTile } from "../api/partnerApi.types";
import { partnerTileState } from "../components/PartnerGameCard";

const tile = (overrides: Partial<PartnerGameTile> = {}): PartnerGameTile => ({
  gameId: "true-false",
  playsLimit: 1,
  playsUsed: 1,
  playsLeft: 0,
  maxScore: 200,
  available: true,
  inProgress: false,
  lastResult: null,
  ...overrides,
});

describe("partner game card", () => {
  it("a play left midway stays reachable even with no plays left", () => {
    expect(partnerTileState(tile({ inProgress: true }))).toBe("playable");
    expect(partnerTileState(tile())).toBe("done");
    expect(partnerTileState(tile({ available: false, inProgress: true }))).toBe("coming_soon");
    // Ranked resumes through its own card; the flag does not turn a spent ranked tile playable.
    expect(partnerTileState(tile({ gameId: "ranked", inProgress: true }))).toBe("done");
  });
});
