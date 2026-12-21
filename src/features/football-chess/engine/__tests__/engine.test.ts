import { describe, expect, it } from "vitest";
import {
  FORM_BY, GKI, H, MOVES, RULES, W, applyKickoff, applyRaw, canShootFrom, koPasses, legalFor, mkMatch, movesOf, planAhead,
  resolveRound, shotInfo, shotTime, tackleMove,
} from "../engine";
import type { MatchState, Move } from "../types";
import { simulate } from "./sim";

// Balanced vs Balanced: home 0 GK, 1-2 DF, 3 WG, 4 PM, 5 WG, 6 ST; away the same plus 7.
const HOME = { GK: 0, DF: 1, DF2: 2, WG: 3, PM: 4, ST: 6 } as const;
const AWAY = { GK: 7, DF: 8, WG: 10, PM: 11, ST: 13 } as const;

/** A board with only the listed players on it; home (side 0) attacks up towards row 10. */
function board(placements: Array<[number, number, number]>, bh: number, turn = 0): MatchState {
  const s = mkMatch(FORM_BY.balanced, FORM_BY.balanced, 0);
  s.rs = null; s.grid.fill(-1); s.alive = 0; s.turn = turn;
  for (const [i, f, r] of placements) { s.alive |= 1 << i; s.pf[i] = f; s.pr[i] = r; s.grid[f + r * W] = i; }
  s.bh = bh; s.bf = s.pf[bh]; s.br = s.pr[bh];
  return s;
}
/** The shot level (and so the answer window) for player i at (f, r), shooting at the far post with nobody in the way. */
function windowFor(i: number, f: number, r: number) {
  const s = board([[i, f, r]], i);
  if (!canShootFrom(s, i, f, r)) return null;
  const S = shotInfo(s, i, f, r, f <= 4 ? 5 : 3, false)!;
  return S.lv >= 3 ? "sure" : shotTime(S.lv, false);
}

describe("shot windows by position and zone (v1.5.1)", () => {
  // box = the two rows in front of goal between files c-g; edge = 2 more rows; long = halfway line to the edge
  const BOX: [number, number] = [3, H - 2], EDGE: [number, number] = [3, H - 4], LONG: [number, number] = [3, H - 6], FAR: [number, number] = [3, H - 7];
  it.each([
    ["striker", HOME.ST, "sure", 4, 2],
    ["playmaker", HOME.PM, 2, 2, null],
    ["winger", HOME.WG, 2, 2, null],
    ["defender", HOME.DF, 2, null, null],
    ["goalkeeper", HOME.GK, null, null, null],
  ])("%s: box %s, edge %s, long %s", (_name, i, box, edge, long) => {
    expect(windowFor(i, ...BOX)).toBe(box);
    expect(windowFor(i, ...EDGE)).toBe(edge);
    expect(windowFor(i, ...LONG)).toBe(long);
    expect(windowFor(i, ...FAR)).toBeNull();
  });

  it("a clear shot goes in only if the answer beat its window", () => {
    const s = board([[HOME.WG, 3, H - 2]], HOME.WG);
    const shot = movesOf(s, HOME.WG).find((m) => m.k === "S" && m.x < 0)!;
    const fast = applyRaw({ ...s, tA: [1.9, 5] }, shot), slow = applyRaw({ ...s, tA: [2.1, 5] }, shot);
    expect(fast.ev.some((e) => e.t === "goal")).toBe(true);
    expect(fast.n.sc).toEqual([1, 0]);
    expect(slow.ev.find((e) => e.t === "wide")).toMatchObject({ need: 2 });
    expect(slow.n.rs).toMatchObject({ t: "gk", i: GKI[1] }); // goal kick
  });

  it("first-time shots by non-strikers are one step easier (4 s instead of 2 s)", () => {
    // playmaker on the edge finds the winger in the box: a key pass, so a first-time shot
    const s = board([[HOME.PM, 4, H - 4], [HOME.WG, 2, H - 2]], HOME.PM);
    const pass = movesOf(s, HOME.PM).find((m) => m.k === "P" && m.j === HOME.WG)!;
    expect(pass.k === "P" && pass.v).toBeTruthy();
    expect(pass.k === "P" && shotTime(pass.v!.lv, false)).toBe(4);
  });
});

describe("the keeper", () => {
  it("saves a shot aimed straight at him: caught from outside the box (goal kick), parried for a corner from inside", () => {
    const out = board([[HOME.ST, 4, H - 3], [AWAY.GK, 4, H - 1]], HOME.ST);
    const atHim = movesOf(out, HOME.ST).find((m) => m.k === "S" && m.gf === 4)!;
    expect(atHim).toMatchObject({ x: AWAY.GK });
    const r1 = applyRaw({ ...out, tA: [0.5, 9] }, atHim);
    expect(r1.ev.map((e) => e.t)).toContain("save");
    expect(r1.n.rs).toMatchObject({ t: "gk", i: AWAY.GK });

    const inBox = board([[HOME.ST, 4, H - 2], [AWAY.GK, 4, H - 1], [HOME.PM, 2, 5]], HOME.ST);
    const r2 = applyRaw({ ...inBox, tA: [0.5, 9] }, movesOf(inBox, HOME.ST).find((m) => m.k === "S" && m.gf === 4)!);
    expect(r2.ev.map((e) => e.t)).toEqual(expect.arrayContaining(["parry", "corner"]));
    expect(r2.n.sc).toEqual([0, 0]);
  });
});

describe("passing", () => {
  it("a ground pass is cut out by a rival standing on its line", () => {
    const s = board([[HOME.DF, 4, 2], [HOME.ST, 4, 6], [AWAY.ST, 4, 4]], HOME.DF);
    const pass = movesOf(s, HOME.DF).find((m) => m.k === "P" && m.j === HOME.ST)!;
    expect(pass).toMatchObject({ x: AWAY.ST, lf: 0 });
    const r = applyRaw(s, pass);
    expect(r.ev[0]).toMatchObject({ t: "int", i: AWAY.ST });
    expect(r.n.bh).toBe(AWAY.ST);
  });

  it("the playmaker lofts it over the man in the way; only a defender next to the receiver can win it", () => {
    const s = board([[HOME.PM, 4, 2], [HOME.ST, 4, 6], [AWAY.ST, 4, 4]], HOME.PM);
    expect(movesOf(s, HOME.PM).find((m) => m.k === "P" && m.j === HOME.ST)).toMatchObject({ x: -1, lf: 1 });
    const guarded = board([[HOME.PM, 4, 2], [HOME.ST, 4, 6], [AWAY.ST, 4, 4], [AWAY.DF, 5, 7]], HOME.PM);
    expect(movesOf(guarded, HOME.PM).find((m) => m.k === "P" && m.j === HOME.ST)).toMatchObject({ x: AWAY.DF, lf: 1 });
  });
});

describe("tackles and fouls", () => {
  // the home playmaker on the ball at e6; rivals behind him (lower rows) and in front
  const s = board([[HOME.PM, 4, 5], [AWAY.DF, 4, 4], [AWAY.PM, 3, 4], [AWAY.WG, 5, 4], [AWAY.ST, 4, 6]], HOME.PM, 1);
  it("a defender tackles cleanly even from behind; a playmaker from behind fouls; a winger only from in front", () => {
    expect(tackleMove(s, AWAY.DF, HOME.PM)).toMatchObject({ k: "K" });
    expect(tackleMove(s, AWAY.PM, HOME.PM)).toMatchObject({ k: "F" });
    expect(tackleMove(s, AWAY.WG, HOME.PM)).toBeNull();
  });
  it("a striker can't tackle in his own half", () => {
    expect(tackleMove(s, AWAY.ST, HOME.PM)).toBeNull(); // row 6 is the away side's own half
  });
  it("a tackle wins the ball and beats the man; a foul is a yellow, a free kick, and a second yellow is a red", () => {
    const t = applyRaw(s, tackleMove(s, AWAY.DF, HOME.PM)!);
    expect(t.n.bh).toBe(AWAY.DF);
    expect((t.n.down >> HOME.PM) & 1).toBe(1);
    const f = applyRaw(s, tackleMove(s, AWAY.PM, HOME.PM)!);
    expect(f.ev.map((e) => e.t)).toEqual(["foul", "yellow", "free"]);
    expect(f.n.rs).toMatchObject({ t: "free" });
    const again = applyRaw({ ...s, yel: 1 << AWAY.PM }, tackleMove(s, AWAY.PM, HOME.PM)!);
    expect(again.ev.map((e) => e.t)).toContain("red");
    expect((again.n.alive >> AWAY.PM) & 1).toBe(0);
  });
});

describe("kick-off", () => {
  it("the kicker plays one pass back to an outfield teammate in his own half, with no round used", () => {
    const s = mkMatch(FORM_BY.balanced, FORM_BY.fortress, 0);
    expect(s.rs).toMatchObject({ t: "ko" });
    expect([s.bf, s.br]).toEqual([4, 5]);
    const passes = koPasses(s);
    expect(passes.length).toBeGreaterThan(0);
    for (const m of passes) { expect(m.r).toBeLessThan(5); expect(m.j).not.toBe(GKI[0]); }
    const after = applyKickoff(s, passes[0]).n;
    expect(after.rs).toBeNull();
    expect(after.bh).toBe(passes[0].j);
    expect(after.ply).toBe(0);
  });
});

describe("the four answer outcomes", () => {
  // after the kick-off: three runs each, home in its back half, away in its back half, so the plans never collide
  const s0 = applyKickoff(mkMatch(FORM_BY.balanced, FORM_BY.balanced, 0), koPasses(mkMatch(FORM_BY.balanced, FORM_BY.balanced, 0))[0]).n;
  function runs(side: number, ok: (r: number) => boolean): Move[] {
    const moves: Move[] = [], used = new Set<number>();
    let cur = s0;
    for (let k = 0; k < MOVES; k++) {
      const m = legalFor(cur, side).find((x) => x.k === "M" && !x.grab && !used.has(x.i) && ok(x.r) && x.i !== s0.bh)!;
      moves.push(m); used.add(m.i); cur = planAhead(s0, side, moves);
    }
    return moves;
  }
  const home = { moves: runs(0, (r) => r <= 2) }, away = { moves: runs(1, (r) => r >= H - 3) };
  const moved = (r: ReturnType<typeof resolveRound>, side: number) => r.steps.filter((x) => x.side === side && x.kind === "move").length;

  it("right / wrong: all three of yours happen, the rival's plan is lost", () => {
    const r = resolveRound(s0, [home, away], [{ ok: true, t: 3 }, { ok: false, t: 2 }]);
    expect([moved(r, 0), moved(r, 1)]).toEqual([3, 0]);
  });
  it("wrong / right: all three of the rival's happen", () => {
    const r = resolveRound(s0, [home, away], [{ ok: false, t: 1 }, { ok: true, t: 6 }]);
    expect([moved(r, 0), moved(r, 1)]).toEqual([0, 3]);
  });
  it("both right: beat by beat, faster first; the faster side makes 3 moves, the slower only 2", () => {
    const r = resolveRound(s0, [home, away], [{ ok: true, t: 4.2 }, { ok: true, t: 2.5 }]);
    expect([moved(r, 0), moved(r, 1)]).toEqual([2, 3]);
    expect(r.steps.map((x) => `${x.kind}:${x.side}:${x.beat}`)).toEqual(["move:1:0", "move:0:0", "move:1:1", "move:0:1", "move:1:2", "cut3:0:2"]);
  });
  it("both wrong: nothing happens, but the round is used", () => {
    const r = resolveRound(s0, [home, away], [{ ok: false, t: 12 }, { ok: false, t: 3 }]);
    expect(r.steps).toEqual([]);
    expect(Array.from(r.state.pf)).toEqual(Array.from(s0.pf));
    expect(r.state.ply).toBe(s0.ply + 1);
  });
});

describe("computer against computer", () => {
  it("plays a full, deterministic 20-round match without errors", () => {
    const a = simulate(7, ["smart", "master"], ["pro", "legend"]);
    const b = simulate(7, ["smart", "master"], ["pro", "legend"]);
    expect(a.ply).toBe(20);
    expect(a.log).toHaveLength(20);
    expect(b).toEqual(a);
  }, 60_000);

  it("every tactics level finishes a match", () => {
    for (const t of ["basic", "solid"] as const) expect(simulate(3, [t, t], ["rookie", "pro"]).ply).toBe(20);
  }, 60_000);

  // Balance batch, off by default: CHESS_SIM=50 [CHESS_KNOW=legend] npx vitest run src/features/football-chess -t balance
  const N = Number(process.env.CHESS_SIM || 0);
  const KN = (process.env.CHESS_KNOW || "pro") as "rookie" | "pro" | "legend";
  it.skipIf(!N)(`balance: ${N} Smart v Smart matches at equal (${KN}) knowledge`, () => {
    let goals = 0, draws = 0, home = 0;
    for (let k = 0; k < N; k++) {
      const { sc } = simulate(1000 + k, ["smart", "smart"], [KN, KN]);
      goals += sc[0] + sc[1]; if (sc[0] === sc[1]) draws++; if (sc[0] > sc[1]) home++;
    }
    process.stdout.write(`[chess balance] ${N} matches, ${KN}: ${(goals / N).toFixed(2)} goals/match, ${((100 * draws) / N).toFixed(0)}% draws, home wins ${((100 * home) / N).toFixed(0)}%\n`);
    expect(goals).toBeGreaterThan(0);
  }, 600_000);

  it("uses the v1.5.1 shot windows", () => expect(RULES.shotT).toEqual([2, 4, 6, 99]));
});
