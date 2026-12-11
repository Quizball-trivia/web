import { describe, expect, it } from "vitest";
import { ALTITUDE_MARKS, ballSkinFor, GEAR_LEVELS, gearLevelAt, betterThan, formatAltitude, heightOfScore, MAX_SCORE, metresAt, nextBallSkin, shareRow, TOP_Y, verdictOf } from "./skyShot.logic";

describe("sky shot logic", () => {
  it("shows each mark's metres at its own height and climbs in between", () => {
    for (const mark of ALTITUDE_MARKS) expect(metresAt(mark.y)).toBeCloseTo(mark.metres, 3);
    expect(metresAt(0)).toBe(0);
    expect(metresAt(-3)).toBe(0);
    expect(metresAt(999)).toBe(384_400_000);
    let last = -1;
    for (let y = 0; y <= TOP_Y; y += 0.5) { const m = metresAt(y); expect(m).toBeGreaterThanOrEqual(last); last = m; }
  });

  it("the ball's height is the run's score, every kick on top of the last", () => {
    expect(heightOfScore(0)).toBe(0);
    expect(heightOfScore(MAX_SCORE)).toBe(TOP_Y);
    expect(heightOfScore(9_999)).toBe(TOP_Y);
    expect(heightOfScore(-5)).toBe(0);
    expect(heightOfScore(130) - heightOfScore(100)).toBeCloseTo(heightOfScore(30), 6);
    // Every hundred points is a mark on the ruler.
    ALTITUDE_MARKS.forEach((mark, i) => expect(heightOfScore((i + 1) * 100)).toBeCloseTo(mark.y, 6));
  });

  it("hands the player one more thing at every mark", () => {
    expect(gearLevelAt(0)).toBe(0);
    expect(gearLevelAt(heightOfScore(40))).toBe(0);
    expect([50, 100, 200, 300, 400, 500, 600, 700].map((score) => gearLevelAt(heightOfScore(score)))).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(gearLevelAt(heightOfScore(290))).toBe(3);
    expect(gearLevelAt(heightOfScore(490))).toBe(5);
    expect(gearLevelAt(heightOfScore(690))).toBe(7);
    expect(GEAR_LEVELS.map((level) => level.id)).toEqual(["goggles", "balloon", "wings", "helmet", "saucer", "boosters", "rocket", "ship"]);
  });

  it("formats altitude", () => {
    expect(formatAltitude(9.4)).toBe("9 m");
    expect(formatAltitude(850)).toBe("850 m");
    expect(formatAltitude(3_240)).toBe("3.2 km");
    expect(formatAltitude(400_000)).toBe("400 km");
    expect(formatAltitude(384_400_000)).toBe("384,400 km");
  });

  it("builds the share row without an answer in it", () => {
    expect(shareRow([{ tier: 0 }, { tier: 4 }, { tier: null }, { tier: 2 }, { tier: 3 }])).toBe("🥅🚀⬛☁️🎈");
  });

  it("compares a rank with the day's other players", () => {
    expect(betterThan(1, 101)).toBe(100);
    expect(betterThan(101, 101)).toBe(0);
    expect(betterThan(26, 101)).toBe(75);
    expect(betterThan(1, 1)).toBeNull();
    expect(betterThan(undefined, 50)).toBeNull();
  });

  it("bands the final score", () => {
    expect([0, 99, 100, 250, 399, 400, 499, 500, 700].map(verdictOf)).toEqual([0, 0, 1, 2, 2, 3, 3, 4, 4]);
  });

  it("earns balls by streak and names the next one", () => {
    expect(ballSkinFor(0).id).toBe("match");
    expect(ballSkinFor(3).id).toBe("flame");
    expect(ballSkinFor(13).id).toBe("gold");
    expect(ballSkinFor(400).id).toBe("galaxy");
    expect(nextBallSkin(0)).toMatchObject({ skin: { id: "flame" }, days: 3 });
    expect(nextBallSkin(5)).toMatchObject({ skin: { id: "gold" }, days: 2 });
    expect(nextBallSkin(30)).toBeNull();
  });
});
