import { describe, expect, it } from "vitest";
import { closestPartyLayout } from "../closestPartyLayout";

describe("Closest Wins group stage", () => {
  it.each([3, 4, 5, 6])("separates %i seats and leaves the rail clear", count => {
    const { spots, frame } = closestPartyLayout(count)!;
    expect(spots).toHaveLength(count);
    for (const [i, spot] of spots.entries()) {
      expect(Math.abs(spot.x)).toBeGreaterThanOrEqual(4);
      expect(Math.abs(spot.x) + 1).toBeLessThan(frame.w / 2);
      for (const other of spots.slice(i + 1)) expect(Math.abs(other.x - spot.x)).toBeGreaterThan(2);
    }
  });
});
