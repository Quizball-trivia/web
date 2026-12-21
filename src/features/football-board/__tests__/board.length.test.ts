import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GAME_LENGTHS, lengthConfig, PARTY_RULES, STANDARD_RULES, type BoardPack } from "../board.rules";
import { suite } from "../board.sim";

/** The private pack (gitignored, local only): read only by a run that asked for this simulation, never at collection. */
const loadPack = () => JSON.parse(readFileSync("public/dev-data/football-board.json", "utf8")) as BoardPack;

/** Game length per lobby size and length choice (LENGTH=1): turns, rounds, how often the treble ends it, skill effect. */
describe.skipIf(!process.env.LENGTH)("length (LENGTH=1)", () => {
  const pack = process.env.LENGTH ? loadPack() : (null as unknown as BoardPack);
  it("prints turns per game", () => {
    const games = Number(process.env.SIM_GAMES ?? 300);
    for (const [label, rules] of [["standard", STANDARD_RULES], ["extras", PARTY_RULES]] as const) {
      for (const length of GAME_LENGTHS) {
        for (const seats of [2, 3, 4, 6]) {
          const config = { ...rules, ...lengthConfig(seats, length) };
          const base = suite(pack, { seats, games, config, styles: Array(seats).fill("smart") });
          const skill = suite(pack, { seats, games, config, styles: Array(seats).fill("smart"), skills: [0.85, ...Array(seats - 1).fill(0.55)] });
          console.log(`LEN ${JSON.stringify({ label, length, seats, rounds: base.rounds, capHit: base.capHit, answers: +base.answersPerSeat.toFixed(1), strong: skill.winShare[0], fair: +(1 / seats).toFixed(2) })}`);
        }
      }
    }
    expect(true).toBe(true);
  }, 900_000);
});
