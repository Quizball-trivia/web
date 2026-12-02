import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { simulate } from "../board.bots";
import { PARTY_RULES, type BoardPack } from "../board.rules";

/** The private pack (gitignored, local only): read only by a run that asked for this simulation, never at collection. */
const loadPack = () => JSON.parse(readFileSync("public/dev-data/football-board.json", "utf8")) as BoardPack;

describe.skipIf(!process.env.BALANCE)("balance (BALANCE=1)", () => {
  const pack = process.env.BALANCE ? loadPack() : (null as unknown as BoardPack);
  it("prints game length per lobby size", () => {
    for (const [seats, targets] of [[2, [20, 40, 60]], [4, [20, 40, 60]], [4, [15, 30, 45]], [6, [15, 30, 45]]] as Array<[number, [number, number, number]]>) {
      for (const [label, rules] of [["video", {}], ["video+scouting", { scouting: "discount" as const }], ["party", PARTY_RULES]] as const) {
        const runs = Array.from({ length: 300 }, (_, i) => simulate(pack, seats, i + 1, 0.6, { ...rules, maxRounds: 40, targets }));
        const rounds = runs.map((r) => r.state.round).sort((a, b) => a - b);
        const q = runs.map((r) => r.answers / seats);
        const leaderGap = runs.map((r) => { const pts = r.state.seats.map((x) => x.points).sort((a, b) => b - a); return pts[0] - pts[1]; }).sort((a, b) => a - b);
        const treble = runs.filter((r) => r.state.phase.k === "over" && r.state.phase.reason === "treble").length;
        const turnsPerSeat = runs.map((r) => r.turns / seats);
        console.log(`${seats}p ${targets.join("/")} ${label}: rounds p50=${rounds[150]} p90=${rounds[270]} max=${rounds[299]} | treble ${treble}/300 | turns/seat ${(turnsPerSeat.reduce((a, b) => a + b) / 300).toFixed(1)} | answers/seat ${(q.reduce((a, b) => a + b) / 300).toFixed(1)} | final gap 1st-2nd p50 ${leaderGap[150]} pts`);
      }
    }
    expect(true).toBe(true);
  }, 120_000);
});
