import { describe, expect, it } from "vitest";
import { caughtAt, dealShots, NOTHING, RANKS, rankIndex, REACH, ROUND_MS, settle, sillyGoal, THINGS, timesAt, wayAt, type Score } from "../keeperRules";

const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rounds = Array.from({ length: 300 }, (_, i) => dealShots(seeded(i + 1)));

describe("the shots of a round", () => {
  it("all cross the line inside the round and inside the view, gloves and all", () => {
    for (const shot of rounds.flat()) {
      expect(shot.at + shot.flight).toBeLessThanOrEqual(ROUND_MS);
      expect(shot.x).toBeGreaterThanOrEqual(0.1);
      expect(shot.x).toBeLessThanOrEqual(0.9);
      expect(shot.y).toBeGreaterThanOrEqual(0.42);
      expect(shot.y).toBeLessThanOrEqual(0.86);
    }
  });
  it("begin with two slow footballs near the middle, and get faster", () => {
    for (const shots of rounds) {
      expect(shots.slice(0, 2).map((shot) => shot.kind)).toEqual(["ball", "ball"]);
      expect(shots[0]!.flight).toBeGreaterThan(1400);
      const late = shots.filter((shot) => shot.at > 32_000 && shot.kind === "ball");
      for (const shot of late) expect(shot.flight).toBeLessThan(800);
    }
  });
  it("are enough to fill the round, and bring every silly thing in time", () => {
    for (const shots of rounds) expect(shots.length).toBeGreaterThan(40);
    for (const shot of rounds.flat()) expect(shot.at).toBeGreaterThanOrEqual(THINGS[shot.kind].from * 1000);
    expect(new Set(rounds.flat().map((shot) => shot.kind)).size).toBe(7);
  });
  it("are never a whole goal apart without the time to get there", () => {
    for (const shots of rounds) for (let i = 1; i < shots.length; i += 1) {
      const [a, b] = [shots[i - 1]!, shots[i]!];
      const gap = b.at + b.flight - (a.at + a.flight);
      expect(Math.abs(b.x - a.x)).toBeLessThanOrEqual(Math.max(0.2, gap / 900) + 0.002);
    }
  });
});

describe("what a shot does to the score", () => {
  const after = (kinds: Array<[Parameters<typeof settle>[1], boolean]>) => kinds.reduce<Score>((score, [kind, caught]) => settle(score, kind, caught).score, NOTHING);
  it("pays double from the fifth save in a row and triple from the tenth", () => {
    expect([1, 4, 5, 9, 10, 30].map(timesAt)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(after(Array.from({ length: 5 }, () => ["ball", true]))).toMatchObject({ money: 600, saved: 5, streak: 5, best: 5 });
  });
  it("a goal ends the row and keeps the money and the best row", () => {
    expect(after([["ball", true], ["gold", true], ["slipper", false]])).toMatchObject({ money: 600, conceded: 1, streak: 0, best: 2, past: { slipper: 1 } });
  });
  it("the cat wants to go home: let through it costs nothing, caught it scratches, never below zero", () => {
    const rich = after([["gold", true]]);
    expect(settle(rich, "cat", false)).toEqual({ score: rich, outcome: "home", won: 0 });
    expect(settle(rich, "cat", true)).toMatchObject({ score: { money: 300, streak: 0, conceded: 0 }, outcome: "scratch", won: -200 });
    expect(settle(NOTHING, "cat", true)).toMatchObject({ score: { money: 0 }, won: 0 });
  });
  it("names the silliest goal, and a rank for any money", () => {
    expect(sillyGoal({ ball: 4 })).toBeNull();
    expect(sillyGoal({ slipper: 1, watermelon: 2 })).toBe("watermelon");
    expect(rankIndex(0)).toBe(RANKS.length - 1);
    expect(rankIndex(99_999)).toBe(0);
  });
});

it("the gloves reach the same distance sideways and up, whatever the screen's shape", () => {
  expect(caughtAt({ x: 0.5, y: 0.5 }, { x: 0.5 + REACH - 0.001, y: 0.5 }, 2)).toBe(true);
  expect(caughtAt({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 + REACH / 2 - 0.001 }, 2)).toBe(true);
  expect(caughtAt({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 + REACH / 2 + 0.01 }, 2)).toBe(false);
  expect(wayAt(0)).toBe(0);
  expect(wayAt(1)).toBe(1);
});
