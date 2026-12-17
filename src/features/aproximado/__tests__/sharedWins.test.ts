import { expect, it } from "vitest";
import { sharedWins } from "../aproximado.rules";
import { soloClosestView } from "../closest.view";

it("counts only the rounds a seat won level with someone", () => {
  const results = [{ winners: [0, 1] }, { winners: [0] }, { winners: [1, 2] }, { winners: [] }] as never;
  expect([0, 1, 2, 3].map((seat) => sharedWins(results, seat))).toEqual([1, 2, 1, 0]);
});

it("the stage marks nothing for a number nobody guessed", () => {
  const run = { q: { id: "n", min: 0, max: 10, step: 1, unit: "goals", prompt: "?" }, index: 0, count: 1, guess: 5, total: 0, timeLeft: 0, seconds: 10, phase: "reveal", value: 5, last: { points: 0, guess: null } };
  expect(soloClosestView(run as never).marks).toEqual([]);
});
