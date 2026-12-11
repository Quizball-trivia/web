import { FORMATIONS, KNOW, SIDE, applyKickoff, botAnswer, botKickoff, botPlan, kickoff, mkMatch, resolveRound } from "../engine";
import type { Knowledge, Tactics } from "../types";

/** A seeded random number generator (mulberry32). */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One computer-vs-computer match, run the way the game runs it (kick-offs, half time, 20 rounds). */
export function simulate(seed: number, tact: [Tactics, Tactics], know: [Exclude<Knowledge, "mirror">, Exclude<Knowledge, "mirror">]) {
  const rng = seeded(seed), never = () => 0;
  const fa = Math.floor(rng() * FORMATIONS.length), fb = Math.floor(rng() * FORMATIONS.length);
  let s = mkMatch(FORMATIONS[fa], FORMATIONS[fb], seed % 2);
  const opts = (sd: 0 | 1) => ({ tact: tact[sd], acc: KNOW[know[sd]].acc, t: KNOW[know[sd]].t, oppAcc: KNOW[know[1 - sd]].acc, oppT: KNOW[know[1 - sd]].t });
  const log: string[] = [];
  while (s.ply < 20) {
    if (s.rs?.t === "ko") {
      const ks = SIDE(s.rs.i);
      const m = botKickoff(s, ks, { tact: tact[ks] }, rng);
      if (m) s = applyKickoff(s, m).n; else s.rs = null;
    }
    const plans = [botPlan(s, 0, opts(0), rng, never), botPlan(s, 1, opts(1), rng, never)];
    const res = [botAnswer(opts(0).acc, opts(0).t, rng), botAnswer(opts(1).acc, opts(1).t, rng)];
    const r = resolveRound(s, plans, res);
    log.push(r.steps.map((x) => `${x.kind}${x.side}${x.beat}`).join(","));
    s = r.state;
    if (s.goal >= 0) { if (s.ply < 20) kickoff(s, 1 - s.goal); s.goal = -1; }
    if (s.ply === 10 && s.half === 1) { s.half = 2; kickoff(s, 1 - s.kick); }
  }
  return { sc: s.sc, log, ply: s.ply };
}
