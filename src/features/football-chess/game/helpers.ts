import {
  FORM_BY, GL, GR, H, MOVES, RULES, SIDE, TS, W, canShootFrom, al, dn, shotInfo, tackleMove, typeOf,
} from "../engine/engine";
import type { Answer, FormationId, MatchState, Move } from "../engine/types";

export const HUMAN = 0, CPU = 1, ROUNDS = 20, PLAN_T = 30, KO_T = 15, QUIZ_T = 12;
export const FILES = "abcdefghi";
export const sq = (f: number, r: number) => FILES[f] + (r + 1);
export const minute = (r: number) => Math.min(90, Math.round((r * 90) / ROUNDS));

// how far up your half each position may start (rows from your goal line, counting from 0): defenders rows 1-2, playmakers and wingers up to 3, only strikers on row 4 next to the halfway line
const ROW_MAX: Record<string, number> = { DF: 2, PM: 3, WG: 3, ST: 4 };
export const rowMaxOf = (id: FormationId, k: number) => ROW_MAX[FORM_BY[id].roles[k]] ?? 4;
export const validPos = (p: unknown, id: FormationId): p is Array<[number, number]> =>
  Array.isArray(p) && p.length === TS - 1
  && p.every((x, k) => Array.isArray(x) && x[0] >= 0 && x[0] < W && x[1] >= 1 && x[1] <= rowMaxOf(id, k))
  && new Set(p.map((x: number[]) => x.join())).size === TS - 1;

export function moveTarget(s: MatchState, m: Move): [number, number] {
  if (m.k === "K" || m.k === "F") return [s.pf[m.j], s.pr[m.j]];
  if (m.k === "S") return [m.gf, SIDE(m.i) === 0 ? H : -1];
  if (m.k === "CL") return [s.pf[m.i], s.pr[m.i]];
  return [m.f, m.r];
}
export const isTarget = (s: MatchState, m: Move, f: number, r: number) => {
  if (m.k === "S" || m.k === "CL") return false;
  const [tf, tr] = moveTarget(s, m);
  return tf === f && tr === r;
};

/** Shot windows in a plan, for the marks on the question timer. */
export function planShotTimes(moves: Move[]) {
  const ts: number[] = [];
  for (const m of moves) {
    let lv = -1;
    if (m.k === "S" && m.x < 0) lv = m.pen ? 3 : m.lv;
    else if (m.k === "P" && m.v && m.x < 0) lv = m.v.lv;
    if (lv >= 0 && lv < 3) ts.push(RULES.shotT[lv]);
  }
  return [...new Set(ts)].sort((a, b) => a - b);
}

export function tacklersOn(s: MatchState, c: number) {
  const res: number[] = []; if (c < 0 || typeOf(s, c) === "GK") return res;
  const opp = 1 - SIDE(c);
  for (let t = opp * TS; t < opp * TS + TS; t++) { if (!al(s, t) || dn(s, t)) continue; const m = tackleMove(s, t, c); if (m && m.k === "K") res.push(t); }
  return res;
}
export function openLines(s: MatchState, c: number) {
  const out: number[] = [];
  if (c < 0 || !canShootFrom(s, c, s.pf[c], s.pr[c])) return out;
  if (s.rs && s.rs.i === c && s.rs.t !== "free") return out;
  for (let gf = GL; gf <= GR; gf++) { const S = shotInfo(s, c, s.pf[c], s.pr[c], gf, false); if (S && S.x < 0) out.push(S.lv); }
  return out;
}

/** How many of each side's moves will happen. */
export function allowed(you: Answer, cpu: Answer): [number, number] {
  if (you.ok && cpu.ok) return you.t <= cpu.t ? [MOVES, MOVES - 1] : [MOVES - 1, MOVES];
  return [you.ok ? MOVES : 0, cpu.ok ? MOVES : 0];
}

export type Dir = "forward" | "back" | "across";
export const dirOf = (sd: number, dr: number): Dir => { const fw = dr * (sd === 0 ? 1 : -1); return fw > 0 ? "forward" : fw < 0 ? "back" : "across"; };

export interface MatchStats { right: number; asked: number; time: number; moves: number; cpuRight: number; shots: number }
/** Your record so far this match (with a little benefit of the doubt early on): the rival reads it to judge your shots and speed. */
export function humanModel(st: MatchStats | null) {
  const x = st || { right: 0, asked: 0, time: 0 };
  return { acc: (x.right + 0.65 * 3) / (x.asked + 3), t: (x.time + 4.8 * 3) / (x.right + 3) };
}

export function shuffle<T>(a: T[], rng: () => number = Math.random): T[] {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
