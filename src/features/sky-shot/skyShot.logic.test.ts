import { describe, expect, it } from "vitest";
import { ballSkinFor, betterThan, flightOf, formatAltitude, metresAt, nextBallSkin, shareRow, TIER_FLIGHTS, verdictOf } from "./skyShot.logic";

describe("sky shot logic", () => {
  it("shows each tier's metres at its own height and climbs in between", () => {
    for (const flight of TIER_FLIGHTS) expect(metresAt(flight.y)).toBeCloseTo(flight.metres, 3);
    expect(metresAt(0)).toBe(0);
    expect(metresAt(-3)).toBe(0);
    expect(metresAt(999)).toBe(400_000);
    let last = -1;
    for (let y = 0; y <= 96; y += 0.5) { const m = metresAt(y); expect(m).toBeGreaterThanOrEqual(last); last = m; }
  });

  it("a miss barely leaves the grass", () => {
    expect(flightOf(null).metres).toBe(0);
    expect(flightOf(4)).toBe(TIER_FLIGHTS[4]);
    expect(flightOf(9)).toBe(TIER_FLIGHTS[4]);
  });

  it("formats altitude", () => {
    expect(formatAltitude(9.4)).toBe("9 m");
    expect(formatAltitude(850)).toBe("850 m");
    expect(formatAltitude(3_240)).toBe("3.2 km");
    expect(formatAltitude(400_000)).toBe("400 km");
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
    expect([0, 99, 100, 250, 399, 400, 500].map(verdictOf)).toEqual([0, 0, 1, 2, 3, 4, 4]);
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
