import { expect, it } from "vitest";
import { linesOf, rankOf, ratingOf, shirtOf, stopAt, under, type WheelSet } from "../wheelRules";

const SET: WheelSet = {
  steps: [
    { id: "a", title: "A", options: [{ label: "Bolt FC", worth: 10, shirt: "bolt", colors: ["#1", "#2"] }, { label: "Nobody", worth: 0 }] },
    { id: "b", title: "B", options: [{ label: "Hero", worth: 10 }, { label: "Bench", worth: 0 }] },
  ],
  ranks: [{ from: 90, title: "Legend" }, { from: 0, title: "Bench warmer" }],
};

it("stops with the drawn option under the pointer, wherever in it, always turning forward", () => {
  for (const count of [6, 8]) for (let pick = 0; pick < count; pick += 1) for (const inside of [0, 0.3, 0.999]) for (const from of [0, 77, -200, 1234]) {
    const to = stopAt(from, count, pick, inside, 5);
    expect(under(to, count)).toBe(pick);
    expect(to - from).toBeGreaterThanOrEqual(5 * 360);
    expect(to - from).toBeLessThan(6 * 360);
  }
});

it("rates a life from 40 to 99 and names it", () => {
  expect(ratingOf(SET, [0, 0])).toBe(99);
  expect(ratingOf(SET, [1, 1])).toBe(40);
  expect(rankOf(SET, 99)).toBe("Legend");
  expect(rankOf(SET, 40)).toBe("Bench warmer");
});

it("wears the last shirt given", () => {
  expect(shirtOf(SET, [0, 1])).toEqual({ shirt: "bolt", colors: ["#1", "#2"] });
  expect(shirtOf(SET, [1]).shirt).toBeNull();
});

it("breaks a label into short lines, never inside a word", () => {
  expect(linesOf("Sağlık testinden kaldın")).toEqual(["Sağlık", "testinden", "kaldın"]);
  expect(linesOf("Sol bek")).toEqual(["Sol bek"]);
});
