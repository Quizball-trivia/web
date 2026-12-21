import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PARTY_RULES, targetsFor, type BoardConfig, type BoardPack } from "../board.rules";
import { suite } from "../board.sim";

/** The private pack (gitignored, local only): read only by a run that asked for this simulation, never at collection. */
const loadPack = () => JSON.parse(readFileSync("public/dev-data/football-board.json", "utf8")) as BoardPack;
const VARIANTS: Record<string, Partial<BoardConfig>> = Object.fromEntries(Object.entries(JSON.parse(process.env.SIM_VARIANTS ?? "null") ?? { party: "PARTY" }).map(([k, v]) => [k, v === "PARTY" ? PARTY_RULES : (v as Partial<BoardConfig>)]));

describe.skipIf(!process.env.SIM)("simulation (SIM=1)", () => {
  const pack = process.env.SIM ? loadPack() : (null as unknown as BoardPack);
  it("prints the weak-spot numbers", () => {
    const games = Number(process.env.SIM_GAMES ?? 400);
    for (const [label, rules] of Object.entries(VARIANTS)) {
      for (const seats of (process.env.SIM_SEATS ?? "2,4,6").split(",").map(Number)) {
        const config = { maxRounds: 20, targets: targetsFor(seats), ...rules };
        const base = suite(pack, { seats, games, config });
        const skill = suite(pack, { seats, games, config, skills: [0.85, ...Array(seats - 1).fill(0.55)] });
        const smart = suite(pack, { seats, games, config, styles: ["smart", ...Array(seats - 1).fill("greedy")] });
        console.log(`SIM ${JSON.stringify({ label, seats, ...base, strongQuizzerWins: skill.winShare[0], smartStyleWins: smart.winShare[0], fair: 1 / seats })}`);
      }
    }
    expect(true).toBe(true);
  }, 900_000);
});
