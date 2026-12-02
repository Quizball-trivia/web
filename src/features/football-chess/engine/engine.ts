/*
 * ENGINE v1.5.1 — 7-a-side Football Chess: three moves a round, one answer decides; roles, formations, shots decided by
 * answer speed, and tactics levels for the computer. A faithful port of the prototype's engine (balance-tested on
 * thousands of computer matches): same rules, numbers and AI. Only the plumbing differs: the squads ride on the state
 * instead of globals, and randomness and the clock are passed in so matches can be replayed.
 */
import type {
  Answer, BotOptions, Clock, ClearMove, DribbleMove, Formation, FormationId, Lineup, MatchEvent, MatchState, Move, PassMove,
  Plan, Rng, Role, RoundStep, SetPieceKind, ShotMove, Squads, TackleMove, FoulMove, Volley,
} from "./types";

export const W = 9, H = 11, N = W * H, TS = 7, MID = 5, C = 4, GL = 3, GR = 5, FULL = 100, WIN = 100000, MOVES = 3, MATCH_R = 20;
// balance switches, tuned with computer-vs-computer simulations
export const RULES = {
  run: { DF: 2, PM: 3, WG: 4, ST: 3 } as Record<string, number>,
  drib: { DF: 2, PM: 1, WG: 3, ST: 2 } as Record<string, number>,
  pass: { GK: 9, DF: 5, PM: 7, WG: 5, ST: 5 } as Record<string, number>,
  blockR: 1, dfBlockR: 2, dfRead: true, dive: false, stNoDive: true, volleyEdge: true, pmAssist: true, loftCutDF: true, blockCorner: true, headCorner: true, wgCross: true, koBack: true,
  // v1.5: a dead ball the side had all round to play goes short automatically; a corner delivery won by a defender is his ball; one dribble per player per round; first-time finishes can be made easier
  autoRelease: true, cornerWon: true, oneDrib: true, ftBoost: 1,
  // the planners press harder when behind and time is running out
  press: { behind: 18, level: 0 }, stNoOwnTackle: true, stBack: 0, stSpace: 2,
  // shot levels: 0 Low, 1 Medium, 2 High, 3 Sure; a clear shot goes in if the answer came within shotT[level] seconds
  shotT: [2, 4, 6, 99], aiOpt: 1,
  space: 12, threatW: { easy: 0.35, normal: 0.85, hard: 1 } as Record<string, number>,
};
// shot level by role at [in the box, edge of the box, long range]; -1 = can't shoot from there
// v1.5.1: striker sure in the box, 4 s at the edge, 2 s from long range; wingers and playmakers 2 s in the box and at the edge; defenders 2 s in the box only; keepers never
export const SHOT_LV: Record<Role, readonly number[]> = { ST: [3, 1, 0], PM: [0, 0, -1], WG: [0, 0, -1], DF: [0, -1, -1], GK: [-1, -1, -1] };
export const K8: ReadonlyArray<readonly [number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const SIDE = (i: number) => (i < TS ? 0 : 1);
export const GKI = [0, TS];
export const SMASK = [(1 << TS) - 1, ((1 << TS) - 1) << TS];
// formations: six outfield roles and where they start (files 0-8, rows 1-4 of your half)
export const FORMATIONS: Formation[] = [
  { id: "balanced", name: "Balanced", shape: "2-3-1", roles: ["DF", "DF", "WG", "PM", "WG", "ST"], pos: [[3, 1], [5, 1], [1, 3], [4, 2], [7, 3], [4, 4]], nums: [4, 5, 7, 8, 11, 9] },
  { id: "fortress", name: "Fortress", shape: "3-2-1", roles: ["DF", "DF", "DF", "PM", "PM", "ST"], pos: [[2, 1], [4, 1], [6, 1], [3, 3], [5, 3], [4, 4]], nums: [3, 4, 5, 6, 8, 9] },
  { id: "counter", name: "Counter", shape: "3-2-1", roles: ["DF", "DF", "DF", "PM", "WG", "ST"], pos: [[2, 1], [4, 1], [6, 1], [3, 3], [5, 3], [4, 4]], nums: [3, 4, 5, 8, 11, 9] },
  { id: "control", name: "Control", shape: "2-3-1", roles: ["DF", "DF", "PM", "PM", "WG", "ST"], pos: [[3, 1], [5, 1], [2, 3], [4, 2], [7, 3], [4, 4]], nums: [4, 5, 6, 8, 11, 9] },
  { id: "pair", name: "Strike pair", shape: "2-2-2", roles: ["DF", "DF", "WG", "PM", "ST", "ST"], pos: [[3, 1], [5, 1], [1, 3], [4, 2], [3, 4], [5, 4]], nums: [4, 5, 7, 8, 9, 10] },
  { id: "allout", name: "All-out", shape: "1-3-2", roles: ["DF", "WG", "PM", "WG", "ST", "ST"], pos: [[4, 1], [1, 3], [4, 2], [7, 3], [3, 4], [5, 4]], nums: [4, 7, 8, 11, 9, 10] },
];
export const FORM_BY = Object.fromEntries(FORMATIONS.map((f) => [f.id, f])) as Record<FormationId, Formation>;
export const LINEUP = FORMATIONS[0];

const toLineup = (f: Lineup | Formation): Lineup => ({ id: f.id, roles: f.roles.slice(), pos: f.pos.map((p) => [p[0], p[1]] as [number, number]), nums: f.nums.slice() });
export function makeSquads(forms: [Lineup | Formation, Lineup | Formation]): Squads {
  const form: [Lineup, Lineup] = [toLineup(forms[0]), toLineup(forms[1])];
  const type: Role[] = new Array(2 * TS).fill("DF"), nums: number[] = new Array(2 * TS).fill(0);
  for (let sd = 0; sd < 2; sd++) {
    type[sd * TS] = "GK"; nums[sd * TS] = 1;
    for (let k = 0; k < TS - 1; k++) { type[sd * TS + 1 + k] = form[sd].roles[k]; nums[sd * TS + 1 + k] = form[sd].nums[k]; }
  }
  return { type, nums, form };
}
export const typeOf = (s: MatchState, i: number): Role => s.sq.type[i];
export const numOf = (s: MatchState, i: number): number => s.sq.nums[i];

export const inB = (f: number, r: number) => f >= 0 && f < W && r >= 0 && r < H;
export const boxOf = (sd: number, f: number, r: number) => f >= 2 && f <= 6 && (sd === 0 ? r <= 1 : r >= H - 2);
export const oppBox = (sd: number, f: number, r: number) => boxOf(1 - sd, f, r);
export const oppHalf = (sd: number, r: number) => (sd === 0 ? r > MID : r < MID);
export const ownHalf = (sd: number, r: number) => (sd === 0 ? r <= MID : r >= MID); // includes the halfway line
export const cheb = (a: number, b: number, c: number, d: number) => Math.max(Math.abs(a - c), Math.abs(b - d));
export const al = (s: MatchState, i: number) => ((s.alive >> i) & 1) === 1;
export const dn = (s: MatchState, i: number) => ((s.down >> i) & 1) === 1;
export const fwdDir = (sd: number) => (sd === 0 ? 1 : -1);
const wide = (f: number) => f <= 1 || f >= W - 2;
function bits(x: number) { let c = 0; while (x) { x &= x - 1; c++; } return c; }
function put(s: MatchState, i: number, f: number, r: number) { s.pf[i] = f; s.pr[i] = r; s.grid[f + r * W] = i; }
function mv(s: MatchState, i: number, f: number, r: number) { s.grid[s.pf[i] + s.pr[i] * W] = -1; put(s, i, f, r); }

export function mkMatch(fh: Lineup | Formation, fa: Lineup | Formation, kick: number): MatchState {
  const s: MatchState = {
    pf: new Int8Array(2 * TS), pr: new Int8Array(2 * TS), grid: new Int8Array(N).fill(-1), alive: (1 << (2 * TS)) - 1, yel: 0, down: 0, drb: 0,
    bh: -1, bf: C, br: MID, rs: null, turn: kick, ply: 0, sc: [0, 0], half: 1, kick, goal: -1, prot: -1, tA: [4.5, 4.5], sq: makeSquads([fh, fa]),
  };
  kickoff(s, kick);
  return s;
}
export function kickoff(s: MatchState, ks: number, noBall?: boolean) {
  s.grid.fill(-1); s.down = 0; s.drb = 0; s.rs = null; s.goal = -1; s.turn = ks; s.prot = -1;
  for (let sd = 0; sd < 2; sd++) {
    const g = GKI[sd]; if (al(s, g)) put(s, g, C, sd ? H - 1 : 0);
    for (let k = 1; k < TS; k++) { const i = sd * TS + k; if (!al(s, i)) continue; const [f, r] = s.sq.form[sd].pos[k - 1]; put(s, i, f, sd ? H - 1 - r : r); }
  }
  if (noBall) { s.bh = -1; s.bf = C; s.br = MID; return; }
  // the outfield player nearest the centre spot kicks off
  let kk = -1, bd = 99;
  for (let i = ks * TS + 1; i < ks * TS + TS; i++) { if (!al(s, i)) continue; const d = cheb(s.pf[i], s.pr[i], C, MID) * 10 + Math.abs(s.pf[i] - C); if (d < bd) { bd = d; kk = i; } }
  if (kk < 0) kk = GKI[ks];
  mv(s, kk, C, MID); s.bh = kk; s.bf = C; s.br = MID;
  s.rs = { t: "ko", i: kk }; // kick-off: one pass back into your own half before the round starts
}
export function clone(s: MatchState): MatchState {
  return { pf: s.pf.slice(), pr: s.pr.slice(), grid: s.grid.slice(), alive: s.alive, yel: s.yel, down: s.down, drb: s.drb | 0, bh: s.bh, bf: s.bf, br: s.br, rs: s.rs, turn: s.turn, ply: s.ply, sc: [s.sc[0], s.sc[1]], half: s.half, kick: s.kick, goal: -1, prot: s.prot, tA: s.tA, sq: s.sq };
}

/* ---------- space: every active player controls the squares around him ---------- */
export function zoneMap(s: MatchState, sd: number) {
  const Z = new Uint8Array(N);
  for (let q = sd * TS; q < sd * TS + TS; q++) {
    if (!al(s, q) || dn(s, q)) continue;
    const f0 = s.pf[q], r0 = s.pr[q];
    for (const [dx, dy] of K8) { const f = f0 + dx, r = r0 + dy; if (inB(f, r)) Z[f + r * W] = 1; }
  }
  return Z;
}
// the active players of side sd right next to a square
function zoneOwners(s: MatchState, sd: number, f: number, r: number) { const o: number[] = []; for (let q = sd * TS; q < sd * TS + TS; q++) { if (al(s, q) && !dn(s, q) && cheb(s.pf[q], s.pr[q], f, r) === 1) o.push(q); } return o; }
function axisVals(x: number) { const fl = Math.floor(x), fr = x - fl; if (fr < 1e-9) return [fl]; if (fr > 1 - 1e-9) return [fl + 1]; if (Math.abs(fr - 0.5) < 1e-9) return [fl, fl + 1]; return [Math.round(x)]; }
// squares on the straight line between two points, ends excluded, in order
function lineSquares(f0: number, r0: number, f1: number, r1: number) {
  const df = f1 - f0, dr = r1 - r0, n = Math.max(Math.abs(df), Math.abs(dr)), out: Array<Array<[number, number, number]>> = [];
  for (let k = 1; k < n; k++) { const xs = axisVals(f0 + (df * k) / n), ys = axisVals(r0 + (dr * k) / n), step: Array<[number, number, number]> = []; for (const x of xs) for (const y of ys) if (inB(x, y)) step.push([x, y, k]); out.push(step); }
  return out;
}
// first player (accepted by filter) on the straight line between two points, ends excluded
function onLine(s: MatchState, f0: number, r0: number, f1: number, r1: number, filter: (q: number) => boolean) {
  for (const step of lineSquares(f0, r0, f1, r1)) for (const [x, y] of step) { const q = s.grid[x + y * W]; if (q >= 0 && filter(q)) return q; }
  return -1;
}
// players on the path in order, with their distance from the shooter
function pathPlayers(s: MatchState, f0: number, r0: number, f1: number, r1: number) {
  const out: Array<{ q: number; k: number }> = [];
  for (const step of lineSquares(f0, r0, f1, r1)) for (const [x, y, k] of step) { const q = s.grid[x + y * W]; if (q >= 0 && !out.some((o) => o.q === q)) out.push({ q, k }); }
  return out;
}

/* ---------- shooting: distance and role give a level, the keeper's dive lowers it, answer speed finishes it ---------- */
// 0 in the box, 1 edge of the box (2 rows out, or wide of the box), 2 long range (halfway line and the row after), -1 out of range
export function shotZone(sd: number, f: number, r: number) {
  const d = sd === 0 ? H - 1 - r : r;
  if (d <= 1) return f >= 2 && f <= 6 ? 0 : 1;
  if (d <= 3) return 1;
  if (d <= 5) return 2;
  return -1;
}
export function canShootFrom(s: MatchState, i: number, f: number, r: number) { const z = shotZone(SIDE(i), f, r); return z >= 0 && SHOT_LV[typeOf(s, i)][z] >= 0; }
const keeperLine = (sd: number) => (sd === 0 ? H - 1 : 0); // the goal line the attacking side sd shoots at
// shot from (f,r) by i at goal square gf: {x:-1 clear | keeper | blocker} or null when a teammate is in the way
function shotLine(s: MatchState, i: number, f: number, r: number, gf: number, pen: boolean): { x: number } | null {
  const sd = SIDE(i), gr = sd === 0 ? H : -1, gk = GKI[1 - sd];
  if (pen) return { x: al(s, gk) ? onLine(s, f, r, gf, gr, (q) => q === gk) : -1 };
  for (const o of pathPlayers(s, f, r, gf, gr)) {
    if (o.q === i) continue;
    if (o.q === gk) return { x: gk };
    if (SIDE(o.q) === sd) { if (o.k <= RULES.blockR) return null; continue; }
    if (dn(s, o.q)) continue;
    if (o.k <= (typeOf(s, o.q) === "DF" ? RULES.dfBlockR : RULES.blockR)) return { x: o.q };
  }
  return { x: -1 };
}
function shotLevel(s: MatchState, i: number, f: number, r: number, gf: number, pen: boolean) {
  if (pen) return 3;
  const sd = SIDE(i), z = shotZone(sd, f, r); if (z < 0) return -1;
  let lv = SHOT_LV[typeOf(s, i)][z];
  const gk = GKI[1 - sd];
  if (RULES.dive && lv === 0 && !(RULES.stNoDive && typeOf(s, i) === "ST") && al(s, gk) && s.pr[gk] === keeperLine(sd) && Math.abs(s.pf[gk] - gf) === 1) lv = -1; // his dive reaches a weak shot aimed next to him; a striker's is too quick for it
  return lv;
}
// the full read of one shot: x (-1 clear, else who stops it) and its level
export function shotInfo(s: MatchState, i: number, f: number, r: number, gf: number, pen: boolean) {
  const L = shotLine(s, i, f, r, gf, pen); if (!L) return null;
  const sd = SIDE(i), gk = GKI[1 - sd]; let x = L.x; const lv = shotLevel(s, i, f, r, gf, pen);
  if (x < 0 && !pen && al(s, gk) && s.pr[gk] === keeperLine(sd) && s.pf[gk] === gf) x = gk; // straight at the keeper
  if (x < 0 && lv < 0) x = gk; // no chance from there: the keeper has it
  return { x, lv };
}
export const shotTime = (lv: number, pen: boolean | number) => (pen ? RULES.shotT[3] : RULES.shotT[Math.max(0, lv)]);
function genShots(s: MatchState, i: number, out: Move[], pen: boolean) {
  if (!pen && !canShootFrom(s, i, s.pf[i], s.pr[i])) return;
  for (let gf = GL; gf <= GR; gf++) { const S = shotInfo(s, i, s.pf[i], s.pr[i], gf, pen); if (S) out.push({ k: "S", i, gf, x: S.x, pen: pen ? 1 : 0, lv: S.lv }); }
}

/* ---------- passing: ground passes are cut out on their line, lofted balls only next to the receiver ---------- */
type PassKind = SetPieceKind | null;
function lofted(s: MatchState, i: number, f: number, r: number, rsT: PassKind) {
  if (rsT === "throw") return false;
  const t = typeOf(s, i);
  if (t === "PM" || t === "GK" || rsT === "corner") return true;
  if (t === "WG") { const sd = SIDE(i); return wide(s.pf[i]) && oppHalf(sd, s.pr[i]) && oppBox(sd, f, r); } // a cross
  return false;
}
// a ground pass: the first rival on its line, or a defender next to its line, cuts it out
function groundCut(s: MatchState, sd: number, f0: number, r0: number, f1: number, r1: number) {
  const opp = 1 - sd;
  for (const step of lineSquares(f0, r0, f1, r1)) {
    for (const [x, y] of step) { const q = s.grid[x + y * W]; if (q >= 0 && SIDE(q) === opp) return q; }
    if (RULES.dfRead) for (const [x, y] of step) { for (let d = opp * TS + 1; d < opp * TS + TS; d++) { if (typeOf(s, d) === "DF" && al(s, d) && !dn(s, d) && cheb(s.pf[d], s.pr[d], x, y) === 1) return d; } }
  }
  return -1;
}
// a lofted ball: only a rival right next to where it lands can win it (the keeper only inside his box)
function loftCut(s: MatchState, sd: number, f: number, r: number) {
  const opp = 1 - sd; let best = -1, bp = 9;
  for (let q = opp * TS; q < opp * TS + TS; q++) {
    if (!al(s, q) || dn(s, q) || cheb(s.pf[q], s.pr[q], f, r) !== 1) continue;
    const t = typeOf(s, q);
    if (t === "GK" && !boxOf(opp, f, r)) continue;
    if (RULES.loftCutDF && t !== "GK" && t !== "DF") continue;
    const p = t === "GK" ? 0 : t === "DF" ? 1 : 2;
    if (p < bp) { bp = p; best = q; }
  }
  return best;
}
// first-time finish: a striker who receives in the box or at its edge, or anyone a playmaker finds in the box, shoots straight away if he has a clear shot
function volleyFor(s: MatchState, j: number, f: number, r: number, i: number | null): Volley | null {
  if (dn(s, j) || typeOf(s, j) === "GK") return null;
  const sd = SIDE(j), z = shotZone(sd, f, r);
  const st = typeOf(s, j) === "ST" && (z === 0 || (RULES.volleyEdge && z === 1));
  const pm = RULES.pmAssist && i != null && typeOf(s, i) === "PM" && z === 0;
  const cr = RULES.wgCross && i != null && typeOf(s, i) === "WG" && z === 0 && wide(s.pf[i]) && oppHalf(SIDE(i), s.pr[i]);
  if (!st && !pm && !cr) return null;
  let best: Volley | null = null;
  for (let gf = GL; gf <= GR; gf++) { const S = shotInfo(s, j, f, r, gf, false); if (!S || S.x >= 0 || S.lv < 0) continue; if (!best || S.lv > best.lv) best = { gf, lv: S.lv }; }
  if (best && RULES.ftBoost && typeOf(s, j) !== "ST") best.lv = Math.min(3, best.lv + RULES.ftBoost); // strikers are already the best finishers
  return best;
}
export function passRange(s: MatchState, i: number, rsT: PassKind) { if (rsT === "throw") return 4; if (rsT === "corner") return typeOf(s, i) === "PM" ? 7 : 6; return RULES.pass[typeOf(s, i)] || 5; }
function genPasses(s: MatchState, i: number, out: Move[], rsT: PassKind) {
  const sd = SIDE(i), f0 = s.pf[i], r0 = s.pr[i], R = passRange(s, i, rsT);
  const koBack = RULES.koBack && rsT === "ko";
  for (let j = sd * TS; j < sd * TS + TS; j++) {
    if (j === i || !al(s, j)) continue;
    const f = s.pf[j], r = s.pr[j];
    if (cheb(f0, r0, f, r) > R) continue;
    if (koBack && (typeOf(s, j) === "GK" || !(sd === 0 ? r < MID : r > MID))) continue;
    const lf = lofted(s, i, f, r, rsT), gx = groundCut(s, sd, f0, r0, f, r), air = lf && gx >= 0;
    const x = air ? loftCut(s, sd, f, r) : gx;
    const m: PassMove = { k: "P", i, j, f, r, x, lf: air ? 1 : 0 };
    if (x < 0) { const v = volleyFor(s, j, f, r, i); if (v) m.v = v; }
    out.push(m);
  }
  // into space: straight lines; a lofted ball can fly over players, a ground ball stops at the first one
  if (koBack) return;
  for (const [dx, dy] of K8) {
    let over = false;
    for (let k = 1; k <= R; k++) {
      const f = f0 + dx * k, r = r0 + dy * k; if (!inB(f, r)) break;
      const lf = lofted(s, i, f, r, rsT);
      if (s.grid[f + r * W] >= 0) { if (lf) { over = true; continue; } break; }
      if (k < 2) continue;
      const gx = over ? 0 : groundCut(s, sd, f0, r0, f, r), air = lf && (over || gx >= 0);
      out.push({ k: "P", i, j: -1, f, r, x: air ? loftCut(s, sd, f, r) : gx, lf: air ? 1 : 0 });
    }
  }
}

/* ---------- moving ---------- */
function pushRun(s: MatchState, i: number, f: number, r: number, out: Move[]) {
  if (!inB(f, r)) return false;
  if (typeOf(s, i) === "GK" && !boxOf(SIDE(i), f, r)) return false;
  if (s.grid[f + r * W] >= 0) return false;
  if (s.bh < 0 && s.bf === f && s.br === r) { out.push({ k: "M", i, f, r, grab: 1 }); return false; }
  out.push({ k: "M", i, f, r }); return true;
}
// run in a straight line; stepping next to a rival ends the run there
function slide(s: MatchState, i: number, dx: number, dy: number, max: number, out: Move[], Z: Uint8Array | null) {
  for (let k = 1; k <= max; k++) {
    const f = s.pf[i] + dx * k, r = s.pr[i] + dy * k;
    if (!pushRun(s, i, f, r, out)) break;
    if (Z && Z[f + r * W]) break;
  }
}
function genRuns(s: MatchState, i: number, out: Move[], Z: Uint8Array) {
  const t = typeOf(s, i);
  if (t === "GK") { for (const [dx, dy] of K8) slide(s, i, dx, dy, 1, out, null); return; }
  const R = RULES.run[t] || 3, back = t === "ST" && RULES.stBack ? RULES.stBack : R, bd = -fwdDir(SIDE(i));
  for (const [dx, dy] of K8) slide(s, i, dx, dy, dy === bd ? Math.min(R, back) : R, out, Z);
}
const behind = (s: MatchState, t: number, c: number) => (SIDE(c) === 0 ? s.pr[t] < s.pr[c] : s.pr[t] > s.pr[c]);
const inFront = (s: MatchState, t: number, c: number) => (SIDE(c) === 0 ? s.pr[t] > s.pr[c] : s.pr[t] < s.pr[c]);
// who can win the ball from the man on it, and how
export function tackleMove(s: MatchState, t: number, c: number): TackleMove | FoulMove | null {
  if (typeOf(s, c) === "GK" || (s.rs && s.rs.i === c) || s.prot === c) return null;
  if (cheb(s.pf[c], s.pr[c], s.pf[t], s.pr[t]) !== 1) return null;
  const tt = typeOf(s, t);
  if (tt === "GK") return boxOf(SIDE(t), s.pf[c], s.pr[c]) ? { k: "K", i: t, j: c } : null; // smother: any side, inside his box
  if (tt === "DF") return { k: "K", i: t, j: c }; // any side, even from behind
  if (tt === "ST" && RULES.stNoOwnTackle && ownHalf(SIDE(t), s.pr[t])) return null; // the striker doesn't defend in his own half
  if (tt === "WG") return inFront(s, t, c) ? { k: "K", i: t, j: c } : null; // only from in front
  return behind(s, t, c) ? { k: "F", i: t, j: c } : { k: "K", i: t, j: c };
}
function genTackles(s: MatchState, i: number, out: Move[]) { const c = s.bh; if (c < 0 || SIDE(c) === SIDE(i)) return; const m = tackleMove(s, i, c); if (m) out.push(m); }
// dribble in a straight line; a winger is not stopped by the first rival he goes past
function genDribbles(s: MatchState, i: number, out: Move[], Z: Uint8Array) {
  const t = typeOf(s, i); if (t === "GK") return;
  if (RULES.oneDrib && (s.drb >> i) & 1) return; // one dribble per player per round
  const R = RULES.drib[t] || 2, opp = 1 - SIDE(i), f0 = s.pf[i], r0 = s.pr[i];
  for (const [dx, dy] of K8) {
    let beaten = -1;
    for (let k = 1; k <= R; k++) {
      const f = f0 + dx * k, r = r0 + dy * k; if (!inB(f, r) || s.grid[f + r * W] >= 0) break;
      out.push({ k: "D", i, f, r });
      if (!Z[f + r * W]) continue;
      if (t !== "WG") break;
      const own = zoneOwners(s, opp, f, r);
      if (beaten < 0 && own.length === 1) { beaten = own[0]; continue; }
      if (own.length && own.every((q) => q === beaten)) continue;
      break;
    }
  }
}
const setKind = (t: SetPieceKind): PassKind => (t === "free" ? null : t);
export function genMoves(s: MatchState): Move[] {
  const sd = s.turn, out: Move[] = [], lo = sd * TS;
  if (s.rs && SIDE(s.rs.i) === sd) {
    const i = s.rs.i, t = s.rs.t;
    if (t === "pen") genShots(s, i, out, true);
    else { genPasses(s, i, out, setKind(t)); if (t === "free") genShots(s, i, out, false); }
    if (out.length) return out;
  }
  // the keeper on the ball must release it
  if (s.bh === GKI[sd] && al(s, s.bh)) { genPasses(s, s.bh, out, null); if (out.length) return out; }
  const Z = zoneMap(s, 1 - sd);
  for (let i = lo; i < lo + TS; i++) {
    if (!al(s, i) || dn(s, i)) continue;
    if (i === s.bh) {
      genShots(s, i, out, false); genPasses(s, i, out, null);
      genDribbles(s, i, out, Z);
      if (ownHalf(sd, s.pr[i])) out.push({ k: "CL", i });
    } else { genTackles(s, i, out); genRuns(s, i, out, Z); }
  }
  return out;
}
function nearestEmpty(s: MatchState, f: number, r: number): [number, number] | null {
  for (let d = 1; d < 6; d++) for (let b = r - d; b <= r + d; b++) for (let a = f - d; a <= f + d; a++) { if (cheb(a, b, f, r) !== d || !inB(a, b)) continue; if (s.grid[a + b * W] < 0) return [a, b]; }
  return null;
}
// the playmaker takes corners and free kicks in the rival half; otherwise the fouled or nearest player
function setPiece(n: MatchState, sd: number, f: number, r: number, t: SetPieceKind, ev: MatchEvent[], taker?: number) {
  const occ = n.grid[f + r * W];
  if (t === "corner" || (t === "free" && oppHalf(sd, r))) { let bd = 99; for (let i = sd * TS + 1; i < sd * TS + TS; i++) { if (!al(n, i) || typeOf(n, i) !== "PM") continue; const d = cheb(n.pf[i], n.pr[i], f, r); if (d < bd) { bd = d; taker = i; } } }
  if (taker == null) {
    if (occ >= 0 && SIDE(occ) === sd && typeOf(n, occ) !== "GK") taker = occ;
    else { let bd = 99; for (let i = sd * TS + 1; i < sd * TS + TS; i++) { if (!al(n, i)) continue; const d = cheb(n.pf[i], n.pr[i], f, r); if (d < bd) { bd = d; taker = i; } } }
  }
  if (taker == null) taker = GKI[sd];
  if (occ >= 0 && occ !== taker) { n.grid[f + r * W] = -1; const e = nearestEmpty(n, f, r); if (e) put(n, occ, e[0], e[1]); else put(n, occ, f, r); }
  if (n.pf[taker] !== f || n.pr[taker] !== r) mv(n, taker, f, r);
  n.bh = taker; n.bf = f; n.br = r; n.rs = { t, i: taker }; n.down = 0;
  ev.push({ t, side: sd, i: taker });
}
const goalKick = (n: MatchState, sd: number, ev: MatchEvent[]) => { const gk = GKI[sd]; n.bh = gk; n.bf = n.pf[gk]; n.br = n.pr[gk]; n.rs = { t: "gk", i: gk }; ev.push({ t: "gkick", side: sd, i: gk }); };
// a clear shot goes in when the shooter's side answered fast enough for its level
function resolveShot(n: MatchState, sd: number, sh: number, sf: number, sr: number, gf: number, x: number, pen: number, ev: MatchEvent[], lv: number, tA: number[] | null) {
  n.rs = null; const gk = GKI[1 - sd];
  if (x < 0) {
    const t = (tA || [0, 0])[sd];
    if (t <= shotTime(lv, pen)) { n.sc[sd]++; n.goal = sd; n.bh = -1; n.bf = gf; n.br = sd === 0 ? H - 1 : 0; ev.push({ t: "goal", side: sd, i: sh, lv, long: oppBox(sd, sf, sr) ? 0 : 1 }); }
    else { ev.push({ t: "wide", side: sd, i: sh, lv, need: shotTime(lv, pen) }); goalKick(n, 1 - sd, ev); }
  } else if (x === gk) {
    if (pen || oppBox(sd, sf, sr)) { ev.push({ t: "parry", i: gk }); setPiece(n, sd, gf < C ? 0 : gf > C ? W - 1 : sf <= C ? 0 : W - 1, sd === 0 ? H - 1 : 0, "corner", ev); }
    else { ev.push({ t: "save", i: gk }); goalKick(n, 1 - sd, ev); }
  } else if (RULES.blockCorner && oppBox(sd, sf, sr)) { ev.push({ t: "block", i: x }); setPiece(n, sd, sf <= C ? 0 : W - 1, sd === 0 ? H - 1 : 0, "corner", ev); }
  else { n.bh = x; n.bf = n.pf[x]; n.br = n.pr[x]; ev.push({ t: "block", i: x }); }
}
function foul(n: MatchState, fo: number, vi: number, ev: MatchEvent[]) {
  const fs = SIDE(fo);
  ev.push({ t: "foul", i: fo, j: vi });
  if ((n.yel >> fo) & 1) { n.alive &= ~(1 << fo); n.grid[n.pf[fo] + n.pr[fo] * W] = -1; ev.push({ t: "red", i: fo }); }
  else { n.yel |= 1 << fo; ev.push({ t: "yellow", i: fo }); }
  const vf = n.pf[vi], vr = n.pr[vi];
  if (boxOf(fs, vf, vr)) setPiece(n, 1 - fs, C, fs === 0 ? 2 : H - 3, "pen", ev, vi);
  else setPiece(n, 1 - fs, vf, vr, "free", ev, vi);
}
export function applyRaw(s: MatchState, m: Move): { n: MatchState; ev: MatchEvent[] } {
  const n = clone(s), sd = s.turn, ev: MatchEvent[] = [];
  if (RULES.autoRelease && s.rs && SIDE(s.rs.i) === sd) n.rs = null; // any move by the side on a dead ball ends it (normally the kick itself)
  switch (m.k) {
    case "M": mv(n, m.i, m.f, m.r); if (m.grab) { n.bh = m.i; ev.push({ t: "grab", i: m.i }); } break;
    case "D": mv(n, m.i, m.f, m.r); n.bf = m.f; n.br = m.r; n.drb |= 1 << m.i; break;
    case "P":
      n.rs = null;
      if (m.x >= 0) {
        ev.push({ t: "int", i: m.x, j: m.i });
        // a defender who wins a lofted ball in his own box heads it out for a corner
        // (from a corner delivery he just wins it, so corners can't loop)
        const fromCorner = RULES.cornerWon && s.rs && s.rs.t === "corner" && s.rs.i === m.i;
        if (RULES.headCorner && m.lf && typeOf(s, m.x) === "DF" && oppBox(sd, m.f, m.r) && !fromCorner) { ev.push({ t: "header", i: m.x }); setPiece(n, sd, m.f <= C ? 0 : W - 1, sd === 0 ? H - 1 : 0, "corner", ev); }
        else { n.bh = m.x; n.bf = n.pf[m.x]; n.br = n.pr[m.x]; }
      } else if (m.j >= 0) { n.bh = m.j; n.bf = m.f; n.br = m.r; if (m.v) { ev.push({ t: "volley", i: m.j }); resolveShot(n, sd, m.j, m.f, m.r, m.v.gf, -1, 0, ev, m.v.lv, s.tA); } }
      else { n.bh = -1; n.bf = m.f; n.br = m.r; }
      break;
    case "S": resolveShot(n, sd, m.i, s.pf[m.i], s.pr[m.i], m.gf, m.x, m.pen, ev, m.lv, s.tA); break;
    case "K": n.bh = m.i; n.bf = n.pf[m.i]; n.br = n.pr[m.i]; n.down |= 1 << m.j; ev.push({ t: "tackle", i: m.i, j: m.j }); break;
    case "F": foul(n, m.i, m.j, ev); break;
    case "CL": { const e = s.pf[m.i] <= C ? 0 : W - 1; ev.push({ t: "clear", i: m.i }); n.bh = -1; setPiece(n, 1 - sd, e, s.pr[m.i], "throw", ev); break; }
  }
  return { n, ev };
}
export const wonBall = (ev: MatchEvent[]) => ev.some((e) => e.t === "tackle" || e.t === "int" || e.t === "block" || e.t === "grab");
function apply(s: MatchState, m: Move) {
  const r = applyRaw(s, m), n = r.n, sd = s.turn;
  n.down &= ~SMASK[sd];
  n.prot = wonBall(r.ev) ? n.bh : -1;
  n.turn = 1 - sd; n.ply++;
  return r;
}

/* ---------- evaluation + search ---------- */
interface Search { nodes: number; deadline: number; aborted: boolean; evw: number; now: Clock }
const tFor = (s: MatchState, sd: number) => (s.tA ? s.tA[sd] : 4.5);
const makeable = (s: MatchState, sd: number, lv: number, pen: number) => shotTime(lv, pen) >= tFor(s, sd);
const pMake = (s: MatchState, sd: number, lv: number, pen: number) => Math.max(0, Math.min(1, (shotTime(lv, pen) - tFor(s, sd) + 2.2) / 4.4));
// a move that scores outright with this side's expected answer speed
function isGoalMove(s: MatchState, m: Move) {
  const sd = s.turn;
  if (m.k === "S") return m.x < 0 && makeable(s, sd, m.lv, m.pen);
  if (m.k === "P") return m.x < 0 && !!m.v && makeable(s, sd, m.v.lv, 0);
  return false;
}
// clear, makeable shots the man on the ball has on his next move
function attackLines(s: MatchState, c: number) {
  if (c < 0) return 0;
  if (s.rs && s.rs.i === c && s.rs.t === "pen") return 1;
  if (s.rs && s.rs.i === c && s.rs.t !== "free") return 0;
  if (!canShootFrom(s, c, s.pf[c], s.pr[c])) return 0;
  const sd = SIDE(c); let k = 0;
  for (let gf = GL; gf <= GR; gf++) { const S = shotInfo(s, c, s.pf[c], s.pr[c], gf, false); if (S && S.x < 0) k = Math.max(k, pMake(s, sd, S.lv, 0)); }
  return k;
}
function canScore(s: MatchState) {
  const c = s.bh; if (c < 0 || SIDE(c) !== s.turn || dn(s, c)) return false;
  if (s.rs && s.rs.i === c && s.rs.t === "pen") return true;
  return attackLines(s, c) >= 0.5;
}
function evalHome(s: MatchState, evw: number) {
  let v = 0; const bh = s.bh, L = H - 1;
  v += (bits(s.alive & SMASK[0]) - bits(s.alive & SMASK[1])) * 200;
  v -= (bits(s.yel & SMASK[0]) - bits(s.yel & SMASK[1])) * 12;
  const att = bh >= 0 ? SIDE(bh) : -1;
  if (bh >= 0) {
    const hs = att, prog = hs === 0 ? s.br : L - s.br, sg = hs === 0 ? 1 : -1;
    let pv = 110 + prog * prog * 3;
    if (oppHalf(hs, s.br)) pv += 30;
    if (oppBox(hs, s.bf, s.br)) pv += 40;
    const set = s.rs && s.rs.i === bh;
    if (set && s.rs!.t === "corner") pv += 60;
    if (!set && typeOf(s, bh) !== "GK") { let press = 0; for (let q = (1 - hs) * TS; q < (1 - hs) * TS + TS; q++) { if (al(s, q) && !dn(s, q) && cheb(s.pf[q], s.pr[q], s.bf, s.br) === 1) press++; } pv -= press * 16; }
    v += sg * pv;
    const opp = 1 - s.turn;
    if (hs === opp) { const tc = attackLines(s, bh); if (tc) v += sg * tc * 650 * evw; }
  } else {
    v += (s.br - MID) * 5;
    let d0 = 99, d1 = 99;
    for (let q = 0; q < 2 * TS; q++) { if (!al(s, q) || dn(s, q)) continue; const d = cheb(s.pf[q], s.pr[q], s.bf, s.br); if (q < TS) { if (d < d0) d0 = d; } else if (d < d1) d1 = d; }
    if (s.turn === 0) d0 -= 0.5; else d1 -= 0.5;
    v += Math.max(-3, Math.min(3, d1 - d0)) * 30;
  }
  // space: the side on the ball wants free men ahead of the ball; the other side wants bodies between the ball and its goal
  const Z0 = att >= 0 ? zoneMap(s, 1 - att) : null;
  for (let q = 0; q < 2 * TS; q++) {
    if (!al(s, q)) continue;
    const sd = SIDE(q), sg = sd === 0 ? 1 : -1, adv = sd === 0 ? s.pr[q] : L - s.pr[q], t = typeOf(s, q);
    if (t === "GK") { v -= sg * (Math.abs(s.pf[q] - C) * 8 + adv * 5); continue; }
    if (sd === att) {
      if (q !== bh) { v += sg * adv * 2; if (Z0 && !Z0[s.pf[q] + s.pr[q] * W] && oppHalf(sd, s.pr[q])) v += sg * RULES.space * (t === "ST" ? RULES.stSpace : 1); }
    } else if (sd === 0 ? s.pr[q] < s.br : s.pr[q] > s.br) v += sg * (t === "DF" ? 13 : 9);
  }
  return s.turn === 0 ? v : -v;
}
function orderScore(s: MatchState, m: Move) {
  if (isGoalMove(s, m)) return 1e6;
  if (m.k === "K") return 5e5;
  if (m.k === "M" && m.grab) return 4e5;
  const fd = fwdDir(s.turn);
  if (m.k === "S") return m.x < 0 ? -5e3 : -8e3;
  if (m.k === "P") return (m.x >= 0 ? -1e4 : 1e4) + (m.r - s.br) * fd * 100 + (m.j >= 0 ? 500 : 0) + (m.v ? 2e4 : 0);
  if (m.k === "D") return 5e3 + (m.r - s.br) * fd * 100;
  if (m.k === "F") return -2e3;
  if (m.k === "CL") return -3e3;
  return (cheb(s.pf[m.i], s.pr[m.i], s.bf, s.br) - cheb(m.f, m.r, s.bf, s.br)) * 50;
}
function quiesce(S: Search, s: MatchState, alpha: number, beta: number, qd: number, ply: number): number {
  if (canScore(s)) return WIN - ply - 1;
  const stand = evalHome(s, S.evw);
  if (qd <= 0 || stand >= beta) return stand;
  if (stand > alpha) alpha = stand;
  const c = s.bh; if (c < 0 || SIDE(c) === s.turn) return stand;
  let best = stand;
  for (let i = s.turn * TS; i < s.turn * TS + TS; i++) {
    if (!al(s, i) || dn(s, i)) continue;
    const m = tackleMove(s, i, c); if (!m || m.k !== "K") continue;
    const v = -quiesce(S, apply(s, m).n, -beta, -alpha, qd - 1, ply + 1);
    if (v > best) best = v; if (v > alpha) alpha = v; if (alpha >= beta) break;
  }
  return best;
}
function negamax(S: Search, s: MatchState, depth: number, alpha: number, beta: number, ply: number): number {
  if ((++S.nodes & 511) === 0 && S.now() > S.deadline) S.aborted = true;
  if (S.aborted) return 0;
  if (depth <= 0) return quiesce(S, s, alpha, beta, 2, ply);
  const ms = genMoves(s);
  if (!ms.length) return evalHome(s, S.evw);
  for (const m of ms) m.o = orderScore(s, m);
  ms.sort((a, b) => b.o! - a.o!);
  let best = -Infinity;
  for (const m of ms) {
    let v: number;
    if (isGoalMove(s, m)) v = WIN - ply;
    else { const n = apply(s, m).n; v = n.ply >= FULL ? -evalHome(n, S.evw) : -negamax(S, n, depth - 1, -beta, -alpha, ply + 1); }
    if (S.aborted) return 0;
    if (v > best) best = v; if (v > alpha) alpha = v; if (alpha >= beta) break;
  }
  return best;
}
// Rookie misses half its chances and sometimes just does something; Legend sees everything
type Level = "easy" | "normal" | "hard";
const LEVELS: Record<Level, { d: number; t: number; noise: number; miss: number; lazy: number }> = {
  easy: { d: 1, t: 150, noise: 260, miss: 0.5, lazy: 0.3 },
  normal: { d: 2, t: 350, noise: 40, miss: 0.12, lazy: 0.04 },
  hard: { d: 3, t: 700, noise: 0, miss: 0, lazy: 0 },
};
const goalLv = (m: Move) => (m.k === "S" ? m.lv : m.k === "P" ? (m.v?.lv ?? 0) : 0);
export function think(s: MatchState, level: Level, rng: Rng = Math.random, now: Clock = Date.now): Move | null {
  let ms = genMoves(s); if (!ms.length) return null;
  const L = LEVELS[level] || LEVELS.normal;
  const S: Search = { nodes: 0, deadline: Infinity, aborted: false, evw: RULES.threatW[level] ?? 1, now };
  const goals = ms.filter((m) => isGoalMove(s, m));
  if (goals.length) {
    if (rng() >= L.miss) { goals.sort((a, b) => goalLv(b) - goalLv(a)); return goals[0]; }
    ms = ms.filter((m) => !goals.includes(m)); if (!ms.length) return goals[0];
  }
  for (const m of ms) m.o = orderScore(s, m);
  ms.sort((a, b) => b.o! - a.o!);
  if (L.lazy && rng() < L.lazy) return ms[Math.floor(rng() * Math.min(ms.length, Math.max(3, ms.length >> 1)))];
  S.deadline = now() + L.t; S.aborted = false; S.nodes = 0;
  let best = ms[0];
  for (let d = 1; d <= L.d; d++) {
    let alpha = -Infinity, cur: Move | null = null, curV = -Infinity;
    for (const m of ms) {
      let v = -negamax(S, apply(s, m).n, d - 1, -Infinity, -alpha, 1);
      if (S.aborted) break;
      if (L.noise) v += (rng() - 0.5) * L.noise;
      m.sv = v; if (v > curV) { curV = v; cur = m; } if (v > alpha) alpha = v;
    }
    if (S.aborted) break;
    best = cur!;
    ms.sort((a, b) => (b.sv ?? -Infinity) - (a.sv ?? -Infinity));
    if (curV > WIN / 2) break;
  }
  return best;
}

/* ---------- quiz rounds: both sides plan up to 3 moves, both answer, right answers move ---------- */
export const sig = (m: Move | null | undefined) => {
  if (!m) return "";
  const o = m as Partial<Record<"j" | "f" | "r" | "gf", number>>;
  return [m.k, m.i, o.j ?? -1, o.f ?? -1, o.r ?? -1, o.gf ?? -1].join(",");
};
export function legalFor(s: MatchState, side: number) { const t = clone(s); t.turn = side; return genMoves(t); }
// the legal moves of one player, exactly as genMoves would list them for his side
export function movesOf(s: MatchState, i: number): Move[] {
  const sd = SIDE(i), out: Move[] = [];
  if (!al(s, i) || dn(s, i)) return out;
  if (s.rs && SIDE(s.rs.i) === sd) {
    const tk = s.rs.i, t = s.rs.t, tmp: Move[] = [];
    if (t === "pen") genShots(s, tk, tmp, true);
    else { genPasses(s, tk, tmp, setKind(t)); if (t === "free") genShots(s, tk, tmp, false); }
    if (tmp.length) return i === tk ? tmp : out;
  }
  const g = GKI[sd];
  if (s.bh === g && al(s, g)) { const tmp: Move[] = []; genPasses(s, g, tmp, null); if (tmp.length) return i === g ? tmp : out; }
  const Z = zoneMap(s, 1 - sd);
  if (i === s.bh) { genShots(s, i, out, false); genPasses(s, i, out, null); genDribbles(s, i, out, Z); if (ownHalf(sd, s.pr[i])) out.push({ k: "CL", i }); }
  else { genTackles(s, i, out); genRuns(s, i, out, Z); }
  return out;
}
// your own planned moves, played on the board as it stands (the rival's plan is hidden); shots are shown as if you answer fast
export function planAhead(s: MatchState, side: number, moves: Move[]) {
  let cur = clone(s); cur.turn = side; cur.tA = [0, 0]; cur.drb = 0;
  for (const m of moves) { const r = applyRaw(cur, m); cur = r.n; cur.turn = side; cur.prot = -1; if (cur.goal >= 0) break; }
  return cur;
}
// plans[sd]={moves:[...]}; res[sd]={ok,t}
// moves play out in beats: in each beat the faster right answer moves first.
// both right: the faster side gets all 3 moves, the slower side only its first 2.
export function resolveRound(s: MatchState, plans: [Plan, Plan] | Plan[], res: [Answer, Answer] | Answer[]): { steps: RoundStep[]; state: MatchState } {
  const steps: RoundStep[] = []; let cur = clone(s); cur.goal = -1; cur.drb = 0;
  const srv = s.down, tA = [res[0].t, res[1].t];
  const ok = [!!res[0].ok, !!res[1].ok];
  const both = ok[0] && ok[1];
  const order = [0, 1].filter((sd) => ok[sd]).sort((a, b) => res[a].t - res[b].t);
  const allow = [0, 0];
  for (const sd of order) allow[sd] = both && sd === order[1] ? MOVES - 1 : MOVES;
  for (let b = 0; b < MOVES; b++) {
    for (const sd of order) {
      const m0 = (plans[sd].moves || [])[b];
      if (!m0) continue;
      if (b >= allow[sd]) { steps.push({ side: sd, beat: b, kind: "cut3", move: m0 }); continue; }
      if (cur.goal >= 0) { steps.push({ side: sd, beat: b, kind: "cut", move: m0 }); continue; }
      const k0 = sig(m0), m = movesOf(cur, m0.i).find((x) => sig(x) === k0);
      if (!m) { steps.push({ side: sd, beat: b, kind: "fizzle", move: m0 }); continue; }
      const t = clone(cur); t.turn = sd; t.tA = tA;
      const r = applyRaw(t, m);
      cur = r.n;
      // the ball winner can't be tackled straight back this round
      if (wonBall(r.ev)) cur.prot = cur.bh; else if (cur.prot >= 0 && cur.bh !== cur.prot) cur.prot = -1;
      steps.push({ side: sd, beat: b, kind: "move", move: m, ev: r.ev, state: cur });
    }
  }
  // time's up on a dead ball: a set piece or keeper ball the side had all round to play goes short to the nearest teammate; a penalty not taken is missed
  if (RULES.autoRelease && cur.goal < 0) for (let sd = 0; sd < 2; sd++) {
    if (steps.some((x) => x.kind === "move" && x.side === sd)) continue;
    const rs0 = s.rs && SIDE(s.rs.i) === sd ? s.rs : null; let tk = -1;
    if (rs0) { if (cur.rs && cur.rs.t === rs0.t && cur.rs.i === rs0.i && cur.bh === rs0.i) tk = rs0.i; }
    else if (s.bh === GKI[sd] && cur.bh === GKI[sd] && !cur.rs && al(cur, GKI[sd])) tk = GKI[sd];
    if (tk < 0) continue;
    let r: { n: MatchState; ev: MatchEvent[] }, m: PassMove | null = null;
    if (rs0 && rs0.t === "pen") { const n = clone(cur), ev: MatchEvent[] = [{ t: "penmiss", side: sd, i: tk }]; n.rs = null; goalKick(n, 1 - sd, ev); r = { n, ev }; }
    else {
      const t = clone(cur); t.turn = sd; t.tA = [99, 99];
      m = autoPass(t, tk, rs0 ? rs0.t : null);
      if (m) { r = applyRaw(t, m); r.ev.unshift({ t: "auto", side: sd, i: tk, j: m.j, set: rs0 ? rs0.t : "keeper" }); }
      else if (rs0) { const n = clone(cur); n.rs = null; r = { n, ev: [{ t: "auto", side: sd, i: tk, j: -1, set: rs0.t }] }; } // nobody to pass to: he plays on and can be tackled
      else continue;
    }
    cur = r.n; cur.prot = -1;
    steps.push({ side: sd, beat: MOVES, kind: "auto", move: m, ev: r.ev, state: cur });
  }
  // the end-of-round state is a fresh copy, so the replay states stay as they were
  const fin = clone(cur); fin.goal = cur.goal; fin.tA = s.tA; fin.drb = 0;
  if (fin.goal < 0) {
    const stopped = steps.some((x) => x.ev && x.ev.some((e) => e.t === "free" || e.t === "pen" || e.t === "corner" || e.t === "throw"));
    if (!stopped) fin.down &= ~srv;
  }
  fin.prot = -1;
  fin.ply++;
  return { steps, state: fin };
}

// time's up: the nearest outfield teammate he can find cleanly (otherwise simply the nearest); never a first-time shot
function autoPass(s: MatchState, i: number, rsT: SetPieceKind | null): PassMove | null {
  const out: Move[] = []; genPasses(s, i, out, rsT === "free" || rsT === "gk" ? null : rsT);
  let best: PassMove | null = null, bk = Infinity; const opp = 1 - SIDE(i);
  for (const m of out) {
    if (m.k !== "P" || m.j < 0 || typeOf(s, m.j) === "GK" || dn(s, m.j)) continue;
    let near = 0; for (let q = opp * TS; q < opp * TS + TS; q++) if (al(s, q) && !dn(s, q) && cheb(s.pf[q], s.pr[q], m.f, m.r) === 1) near++;
    const k = cheb(s.pf[i], s.pr[i], m.f, m.r) + (m.x >= 0 ? 20 : 0) + near * 0.1;
    if (k < bk) { bk = k; best = m; }
  }
  if (best) delete best.v;
  return best;
}

/* ---------- computer opponent: three-move plan and answer model ---------- */
const CPU_T: Record<Level, number> = { easy: 7, normal: 5.2, hard: 3.8 };
// tSelf: how fast this side expects to answer (decides which shots it goes for); tOpp: the same guess for the rival
export function cpuPlan(s: MatchState, side: number, level: Level, tSelf: number | undefined, tOpp: number | undefined, rng: Rng = Math.random, now: Clock = Date.now): Plan {
  const moves: Move[] = []; let cur = clone(s); cur.turn = side; cur.drb = 0;
  // a side shoots when it has a fair chance, so it plans as if it answers a little faster than it usually does
  const ts = (tSelf ?? CPU_T[level] ?? 5.2) - RULES.aiOpt, to = (tOpp ?? 4.5) - RULES.aiOpt;
  cur.tA = side === 0 ? [ts, to] : [to, ts];
  for (let k = 0; k < MOVES; k++) {
    const m = think(cur, level, rng, now); if (!m) break;
    moves.push(m);
    const r = applyRaw(cur, m); cur = r.n; cur.turn = side; cur.prot = -1;
    if (cur.goal >= 0 || r.ev.some((e) => e.t === "wide" || e.t === "save" || e.t === "parry" || e.t === "block")) break;
  }
  return { moves };
}

/* ---------- tactics levels: Smart and Master plan whole rounds ----------
   Both sides' likely three-move plans are played against each other under every answer outcome
   (who is right, who is faster), and each plan is scored by what it leads to on average and at worst. */
const GOALV = 2600;
export const pShot = (lv: number, pen: number, t: number) => (pen || lv >= 3 ? 1 : Math.max(0, Math.min(1, (RULES.shotT[Math.max(0, lv)] - t + 2.2) / 4.4)));
interface Model { t: number[]; acc: number[] }
// the pass from i to teammate j as genPasses would build it, or null when he is out of range
function passTo(s: MatchState, i: number, j: number, rsT: PassKind): PassMove | null {
  const f0 = s.pf[i], r0 = s.pr[i], f = s.pf[j], r = s.pr[j], sd = SIDE(i);
  if (cheb(f0, r0, f, r) > passRange(s, i, rsT)) return null;
  const lf = lofted(s, i, f, r, rsT), gx = groundCut(s, sd, f0, r0, f, r), air = lf && gx >= 0;
  const x = air ? loftCut(s, sd, f, r) : gx;
  const m: PassMove = { k: "P", i, j, f, r, x, lf: air ? 1 : 0 }; if (x < 0) { const v = volleyFor(s, j, f, r, i); if (v) m.v = v; }
  return m;
}
// the best clear shot the man on the ball has right now, as a chance of scoring
function bestShotP(s: MatchState, c: number, t: number) {
  if (c < 0 || dn(s, c)) return 0;
  if (s.rs && s.rs.i === c) { if (s.rs.t === "pen") return 1; if (s.rs.t !== "free") return 0; }
  if (!canShootFrom(s, c, s.pf[c], s.pr[c])) return 0;
  let b = 0; for (let gf = GL; gf <= GR; gf++) { const S = shotInfo(s, c, s.pf[c], s.pr[c], gf, false); if (S && S.x < 0) b = Math.max(b, pShot(S.lv, 0, t)); }
  return b;
}
// the best chance one pass away: a teammate he can find safely who then has a clear shot (or shoots first time)
function passThreat(s: MatchState, c: number, t: number) {
  if (c < 0 || dn(s, c)) return 0;
  const rsT: PassKind = s.rs && s.rs.i === c ? (s.rs.t === "free" ? null : s.rs.t) : null;
  if (s.rs && s.rs.i === c && s.rs.t === "pen") return 0;
  let b = 0; const sd = SIDE(c);
  for (let j = sd * TS + 1; j < sd * TS + TS; j++) {
    if (j === c || !al(s, j) || dn(s, j)) continue;
    const m = passTo(s, c, j, rsT); if (!m || m.x >= 0) continue;
    if (m.v) { b = Math.max(b, pShot(m.v.lv, 0, t)); continue; }
    if (!canShootFrom(s, j, m.f, m.r)) continue;
    for (let gf = GL; gf <= GR; gf++) { const S = shotInfo(s, j, m.f, m.r, gf, false); if (S && S.x < 0) b = Math.max(b, 0.85 * pShot(S.lv, 0, t)); }
  }
  return b;
}
function tacklersCount(s: MatchState, c: number) { let k = 0; if (c < 0 || typeOf(s, c) === "GK") return 0; const o = 1 - SIDE(c); for (let t = o * TS; t < o * TS + TS; t++) { if (!al(s, t) || dn(s, t)) continue; const m = tackleMove(s, t, c); if (m && m.k === "K") k++; } return k; }
// the planners' view of a position, from the home side's point of view; M.t and M.acc: each side's expected answer speed and accuracy
function evalSym(s: MatchState, M: Model) {
  let v = 0; const bh = s.bh, L = H - 1;
  v += (bits(s.alive & SMASK[0]) - bits(s.alive & SMASK[1])) * 320;
  v -= (bits(s.yel & SMASK[0]) - bits(s.yel & SMASK[1])) * 15;
  const att = bh >= 0 ? SIDE(bh) : -1;
  if (bh >= 0) {
    const sg = att === 0 ? 1 : -1, prog = att === 0 ? s.br : L - s.br;
    let pv = 120 + prog * prog * 4;
    if (oppHalf(att, s.br)) pv += 40;
    if (oppBox(att, s.bf, s.br)) pv += 60;
    const set = s.rs && s.rs.i === bh;
    if (set && s.rs!.t === "corner") pv += 80;
    if (!set && typeOf(s, bh) !== "GK" && s.prot !== bh) pv -= tacklersCount(s, bh) * 95;
    const t = M.t[att], a = M.acc[att];
    pv += a * bestShotP(s, bh, t) * GOALV * 0.5;
    pv += a * passThreat(s, bh, t) * GOALV * 0.18;
    v += sg * pv;
  } else {
    let d0 = 99, d1 = 99;
    for (let q = 0; q < 2 * TS; q++) { if (!al(s, q) || dn(s, q)) continue; const d = cheb(s.pf[q], s.pr[q], s.bf, s.br); if (q < TS) { if (d < d0) d0 = d; } else if (d < d1) d1 = d; }
    v += Math.max(-3, Math.min(3, d1 - d0)) * 45;
  }
  // pressing: the side without the ball wants men close to it, the more so when it is behind and time is running out
  if (att >= 0 && RULES.press && (RULES.press.behind || RULES.press.level)) {
    const df = 1 - att, diff = s.sc[att as 0 | 1] - s.sc[df], late = Math.min(1, (s.ply || 0) / MATCH_R);
    const need = diff > 0 ? RULES.press.behind * (1 + 0.5 * Math.min(diff - 1, 2)) * (0.35 + 0.65 * late) : diff === 0 ? RULES.press.level : 0;
    if (need > 0) {
      const ds: number[] = []; for (let q = df * TS + 1; q < df * TS + TS; q++) if (al(s, q) && !dn(s, q)) ds.push(cheb(s.pf[q], s.pr[q], s.bf, s.br));
      ds.sort((a, b) => a - b); let pr = 0; for (let k = 0; k < Math.min(3, ds.length); k++) pr += Math.max(0, 6 - ds[k]);
      v += (df === 0 ? 1 : -1) * pr * need;
    }
  }
  const Z0 = att >= 0 ? zoneMap(s, 1 - att) : null;
  for (let q = 0; q < 2 * TS; q++) {
    if (!al(s, q)) continue;
    const sd = SIDE(q), sg = sd === 0 ? 1 : -1, adv = sd === 0 ? s.pr[q] : L - s.pr[q], t = typeOf(s, q);
    if (t === "GK") { v -= sg * (Math.abs(s.pf[q] - C) * 10 + adv * 6); continue; }
    if (dn(s, q)) v -= sg * 25;
    if (sd === att) { if (q !== bh) { v += sg * adv * 2; if (Z0 && !Z0[s.pf[q] + s.pr[q] * W] && oppHalf(sd, s.pr[q])) v += sg * RULES.space * (t === "ST" ? RULES.stSpace : 1); } }
    else if (att >= 0 && (sd === 0 ? s.pr[q] < s.br : s.pr[q] > s.br)) v += sg * (t === "DF" ? 14 : 9);
    // forwards left unmarked near the rival goal are a standing threat
    if ((t === "ST" || t === "WG") && !dn(s, q)) {
      const dG = sd === 0 ? L - s.pr[q] : s.pr[q];
      if (dG <= 4) { let marked = false; for (let o = (1 - sd) * TS; o < (1 - sd) * TS + TS; o++) { if (al(s, o) && !dn(s, o) && cheb(s.pf[o], s.pr[o], s.pf[q], s.pr[q]) === 1) { marked = true; break; } } if (!marked) v += (sg * (t === "ST" ? 55 : 30) * (5 - dG)) / 5; }
    }
  }
  return v;
}
const evalFor = (s: MatchState, X: number, M: Model) => (X === 0 ? evalSym(s, M) : -evalSym(s, M));
interface ScoredPlan { moves: Move[]; sc: number }
// side X's most promising plans of up to three moves, played on an empty clock (the rival standing still); shots count by their chance
function genPlans(s: MatchState, X: number, M: Model, B: number, per: number): ScoredPlan[] {
  const root = clone(s); root.turn = X; root.tA = [0, 0]; root.drb = 0;
  const out: ScoredPlan[] = [{ moves: [], sc: evalFor(root, X, M) }];
  let frontier: Array<{ st: MatchState; moves: Move[]; sc?: number; end?: boolean }> = [{ st: root, moves: [] }];
  for (let d = 0; d < MOVES && frontier.length; d++) {
    const kids: Array<{ st: MatchState; moves: Move[]; sc: number; end: boolean }> = [];
    for (const node of frontier) {
      const local: Array<{ st: MatchState; moves: Move[]; sc: number; end: boolean }> = [];
      for (const m of genMoves(node.st)) {
        if (m.k === "CL" && d > 0) continue;
        const r = applyRaw(node.st, m), n = r.n; n.turn = X;
        const g = r.ev.find((e) => e.t === "goal");
        if (g) { const p = pShot(g.lv!, 0, M.t[X]); local.push({ st: n, moves: node.moves.concat([m]), sc: M.acc[X] * p * GOALV - (1 - p) * 160, end: true }); continue; }
        local.push({ st: n, moves: node.moves.concat([m]), sc: evalFor(n, X, M), end: r.ev.some((e) => e.t === "save" || e.t === "parry" || e.t === "wide") });
      }
      local.sort((a, b) => b.sc - a.sc);
      for (let k = 0; k < Math.min(per, local.length); k++) kids.push(local[k]);
    }
    kids.sort((a, b) => b.sc - a.sc);
    const keep = kids.slice(0, B);
    for (const k of keep) out.push({ moves: k.moves, sc: k.sc });
    frontier = keep.filter((k) => !k.end);
  }
  out.sort((a, b) => b.sc - a.sc);
  const seen = new Set<string>(), res: ScoredPlan[] = [];
  for (const p of out) { const key = p.moves.map(sig).join("|"); if (seen.has(key)) continue; seen.add(key); res.push(p); if (res.length >= B) break; }
  if (!res.some((p) => !p.moves.length)) res.push({ moves: [], sc: out.find((p) => !p.moves.length)!.sc });
  return res;
}
// one answer outcome: play both plans out and score what happens for side X (goals count by their chance of beating the clock)
function scenario(s: MatchState, X: number, Pm: Move[], Qm: Move[], okX: boolean, okY: boolean, xFirst: boolean, M: Model) {
  const Y = 1 - X, res: Answer[] = [], plans: Plan[] = [];
  res[X] = { ok: okX, t: xFirst ? 1 : 2 }; res[Y] = { ok: okY, t: xFirst ? 2 : 1 };
  plans[X] = { moves: Pm }; plans[Y] = { moves: Qm };
  const r = resolveRound(s, plans, res);
  let g = 0;
  for (const st of r.steps) if (st.kind === "move") for (const e of st.ev!) if (e.t === "goal") { const p = pShot(e.lv!, 0, M.t[e.side!]); g += (e.side === X ? 1 : -1) * (p * GOALV - (1 - p) * 160); }
  return g + (r.state.goal >= 0 ? 0 : evalFor(r.state, X, M));
}
// Master weights the rival's plans by how much they would hurt (tau) and also settles now and then for a plan that is nearly as good, so it is harder to read
const TACT: Record<"smart" | "master", { B: number; per: number; K: number; lam: number; tau?: number; pick: number; abs?: number }> = {
  smart: { B: 12, per: 6, K: 5, lam: 0.3, pick: 0.04 },
  master: { B: 22, per: 9, K: 9, lam: 0.25, tau: 100, pick: 0.03, abs: 30 },
};
export function planRound(s: MatchState, X: number, o: BotOptions, rng: Rng = Math.random): Plan {
  const cfg = TACT[o.tact as "smart" | "master"] || TACT.master, Y = 1 - X;
  const M: Model = { t: [0, 0], acc: [0, 0] };
  M.t[X] = o.t; M.acc[X] = o.acc; M.t[Y] = o.oppT ?? 4.8; M.acc[Y] = o.oppAcc ?? 0.65;
  const pf = 1 / (1 + Math.exp(-1.1 * (M.t[Y] - M.t[X]))); // chance of being the faster one when both are right
  const P = genPlans(s, X, M, cfg.B, cfg.per), Q = genPlans(s, Y, M, cfg.K, Math.ceil(cfg.K / 2));
  const aX = M.acc[X], aY = M.acc[Y];
  const v0 = evalFor(s, X, M);
  const vOnly = P.map((p) => scenario(s, X, p.moves, [], true, false, true, M));
  const vOpp = Q.map((q) => scenario(s, X, [], q.moves, false, true, false, M));
  // E[a][b]: what plan a is worth to X against the rival's plan b, over all answer outcomes
  const E = P.map((p, a) => Q.map((q, b) => {
    const both = pf * scenario(s, X, p.moves, q.moves, true, true, true, M) + (1 - pf) * scenario(s, X, p.moves, q.moves, true, true, false, M);
    return aX * aY * both + aX * (1 - aY) * vOnly[a] + (1 - aX) * aY * vOpp[b] + (1 - aX) * (1 - aY) * v0;
  }));
  // the rival's likely choice: uniform (Smart), or weighted towards the plans that hurt X most on average (Master)
  let w = Q.map(() => 1);
  if (cfg.tau) { const col = Q.map((q, b) => E.reduce((t, row) => t + row[b], 0) / P.length), mn = Math.min(...col); w = col.map((c) => Math.exp(-(c - mn) / cfg.tau!)); }
  const ws = w.reduce((a, b) => a + b, 0);
  const scored = P.map((p, a) => { let mn = Infinity, ev = 0; E[a].forEach((e, b) => { if (e < mn) mn = e; ev += w[b] * e; }); return { moves: p.moves, sc: cfg.lam * mn + ((1 - cfg.lam) * ev) / ws }; });
  scored.sort((a, b) => b.sc - a.sc);
  // settle now and then for a plan that is nearly as good, so the computer is harder to read
  let pick = scored[0];
  if ((cfg.pick || cfg.abs) && scored.length > 1) { const near = scored.filter((x) => x.sc >= scored[0].sc - Math.abs(scored[0].sc) * (cfg.pick || 0) - (cfg.abs ?? 25)); pick = near[Math.floor(rng() * near.length)]; }
  return { moves: pick.moves };
}
// knowledge: how often and how fast the computer answers; tactics: how it plans
export const KNOW: Record<"rookie" | "pro" | "legend", { acc: number; t: number }> = { rookie: { acc: 0.42, t: 7 }, pro: { acc: 0.62, t: 5.2 }, legend: { acc: 0.82, t: 3.8 } };
export function botAnswer(acc: number, t: number, rng: Rng = Math.random): Answer {
  let x = t + (rng() + rng() + rng() - 1.5) * 2.2;
  x = Math.max(1.4, Math.min(11.5, x));
  return { ok: rng() < acc && x < 12, t: x };
}
export function botPlan(s: MatchState, side: number, o: BotOptions, rng: Rng = Math.random, now: Clock = Date.now): Plan {
  if (o.tact === "basic") return cpuPlan(s, side, "easy", o.t, o.oppT, rng, now);
  if (o.tact === "solid") return cpuPlan(s, side, "normal", o.t, o.oppT, rng, now);
  return planRound(s, side, o, rng);
}

/* ---------- kick-off: one pass back into your own half, with no question, before the round starts ---------- */
export function koPasses(s: MatchState): PassMove[] { if (!s.rs || s.rs.t !== "ko") return []; const t = clone(s); t.turn = SIDE(s.rs.i); return genMoves(t).filter((m): m is PassMove => m.k === "P"); }
export function applyKickoff(s: MatchState, m: Move) { const t = clone(s); t.turn = SIDE(m.i); t.tA = [0, 0]; const r = applyRaw(t, m), n = r.n; n.rs = null; n.prot = -1; n.goal = -1; n.tA = s.tA; n.turn = s.turn; return { n, ev: r.ev }; }
// the computer's kick-off: Basic picks any pass back, the others the one that leaves the best position
export function botKickoff(s: MatchState, side: number, o: { tact: string } | null, rng: Rng = Math.random): PassMove | null {
  const ms = koPasses(s); if (!ms.length) return null;
  if (o && o.tact === "basic") return ms[Math.floor(rng() * ms.length)];
  const M: Model = { t: [4.8, 4.8], acc: [0.65, 0.65] }; let best: PassMove | null = null, bv = -Infinity;
  for (const m of ms) { const v = evalFor(applyKickoff(s, m).n, side, M) + rng() * 25; if (v > bv) { bv = v; best = m; } }
  return best;
}

export type { ClearMove, DribbleMove, ShotMove };
