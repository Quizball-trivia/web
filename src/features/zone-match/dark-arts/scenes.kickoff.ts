/** The Dark Arts of Kickoff after the goals: a penalty saved (the keeper's own), and the match won. */

import { STAND, idlePose, mixArms, mixPose, reachArm, runPose, type ArmPose } from '../zoneMatch.fullBody';
import { lerp, seg, smooth } from '../zoneMatch3d.script';
import { handOf, handTo, over, pop, shudder, track, type Act, type DarkArt, type Place } from './kit';
import { FLAIL, HIPS, ON_HEAD, OUT_WIDE, PLEAD, R, SIDES, SLUMP, TA_DA, armsAt, both, going, held, shot, thrown, wave } from './poses';
import { PRAM } from './scenes';

/* ── Not Today ───────────────────────────────────────────────────────── */

const NOT = { there: 0.3, wag: 0.38, flick: 1.42, down: 1.78 };
const notScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -2.3], [NOT.there, -0.72], [NOT.flick + 0.06, -0.72], [NOT.down, -0.98]], t);
  const wagging = over(u, NOT.there, NOT.wag + 0.06) * (1 - over(u, NOT.flick - 0.24, NOT.flick - 0.14));
  // One, two, three. No.
  const side = Math.sin((u - NOT.wag) * 15.5);
  const a: Act = { at: along(u), z: 0.3, face: 1, body: { ...going(u, now, along), lean: 11 * wagging }, arms: SIDES };
  const wag = R(HIPS, { upper: 88, fore: 158 + 15 * side, hand: 168 + 34 * side, shape: 'point' });
  const cock = R(HIPS, handTo(a, 'R', 0.18, 3.0, 110, 'curl'));
  const flick = R(HIPS, handTo(a, 'R', 0.5, 3.05, 95, 'point'));
  a.arms = armsAt(u, [[0.08, SIDES], [NOT.wag, wag], [NOT.flick - 0.24, wag], [NOT.flick - 0.08, cock], [NOT.flick, flick], [NOT.flick + 0.12, flick], [NOT.down, { L: HIPS.L, R: wave(u) }]]);
  return a;
};
const notToday: DarkArt = {
  id: 'nottoday',
  party: NOT.flick,
  hits: [{ u: NOT.flick, at: 0.62, y: 3.0 }],
  sprites: { foam: 'foam', s1: 'dizzy', s2: 'dizzy' },
  cam: (u) => { const k = over(u, NOT.flick + 0.05, NOT.down + 0.1); return shot(lerp(0.1, 1.25, k), lerp(4.6, 6.6, k), 3.3, 2.1); },
  scorer: (u, { now }) => notScorer(u, now),
  victim(u, { now }) {
    // Head in his hands; made to look; and one finger is enough to put him on his back.
    const look = over(u, 0.34, 0.5);
    const k = seg(u, NOT.flick, NOT.down);
    const fall = k * k;
    return {
      at: 0.92 + 0.5 * fall, y: 0.52 * fall + 0.1 * Math.max(0, shudder(u, NOT.down, 20, 8)), z: 0, turn: 1.5 * fall, face: -1,
      body: { ...mixPose(mixPose(idlePose(now), SLUMP, 1 - 0.6 * look), { ...STAND, hipL: 24, kneeL: 30, hipR: 6, kneeR: 12, lean: 0 }, over(u, NOT.flick, NOT.down)), lean: lerp(10, 0, Math.max(look, fall)) - 4 * look * (1 - fall) },
      arms: armsAt(u, [[0.3, ON_HEAD], [0.48, both(26, 60, 56, 'open')], [NOT.flick, both(26, 60, 56, 'open')], [NOT.flick + 0.12, FLAIL], [NOT.down + 0.2, both(112, 104, 100, 'open')]]),
      plate: fall > 0.6 ? [2.6, 1.75, 0.3] : undefined,
    };
  },
  place(u) {
    const star = (i: number): Place | null => (u < NOT.down ? null : { at: 4.1 - 0.35 + 0.42 * Math.cos(u * 6 + i * Math.PI), y: 1.35 + 0.12 * Math.sin(u * 6 + i * Math.PI), z: 0.5, w: 0.32, rot: u * 4 });
    // A foam finger, so that nobody misses it; the flick is a clout with it.
    const s = notScorer(u, 0);
    const [hx, hy] = handOf(s, 'R', 0.5);
    const side = Math.sin((u - NOT.wag) * 15.5);
    const rot = track([[NOT.there, 0], [NOT.wag, 1], [NOT.flick - 0.24, 1], [NOT.flick - 0.14, 0]], u) * 0.42 * side + track([[NOT.flick - 0.2, 0], [NOT.flick - 0.08, -0.7], [NOT.flick, 1.15], [NOT.flick + 0.14, 1.15], [NOT.down, 0.1 + 0.22 * Math.sin(u * 12)]], u);
    const on = pop(u, 0.14, 0.16);
    return { foam: on > 0 ? { at: hx + 0.42 * Math.sin(rot), y: hy + 0.42 * Math.cos(rot), z: 0.62, w: 0.78 * on, rot } : null, s1: star(0), s2: star(1) };
  },
};

/* ── The Autograph ───────────────────────────────────────────────────── */

const SIGN = { start: 0.22, done: 0.86, give: 1.08, pat: 1.3 };
const signScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -1.7], [0.2, -1.12], [SIGN.done, -1.12], [SIGN.give, -0.62], [SIGN.pat + 0.2, -0.62]], t);
  const a: Act = { at: along(u), z: 0.3, face: 1, body: { ...going(u, now, along), lean: 9 * (1 - over(u, SIGN.done, SIGN.give)) }, arms: SIDES };
  const ball = reachArm('L', 262, 372, 96, 'flat');
  const write = reachArm('R', 312 + 22 * Math.sin(u * 27), 318 + 12 * Math.sin(u * 39), -118, 'fist');
  const hand: ArmPose = { L: handTo(a, 'L', 0.42, 1.98, 88, 'flat'), R: reachArm('R', 352, 330, -40, 'fist') };
  const pat: ArmPose = { L: HIPS.L, R: handTo(a, 'R', 0.75, 3.55 + 0.14 * Math.sin((u - SIGN.pat) * 20), 82, 'flat') };
  a.arms = armsAt(u, [[0.02, { L: ball, R: SIDES.R }], [SIGN.start, { L: ball, R: write }], [SIGN.done, { L: ball, R: write }], [SIGN.give, hand], [SIGN.give + 0.06, hand], [SIGN.pat, pat]]);
  return a;
};
const autograph: DarkArt = {
  id: 'autograph',
  party: undefined,
  hits: [{ u: SIGN.give, at: 0.6, y: 1.95 }],
  sprites: { ball: 'signball', pen: 'pen' },
  cam: () => shot(0.02, 4.4, 3.1, 2),
  scorer: (u, { now }) => signScorer(u, now),
  victim(u, { now }) {
    const has = u >= SIGN.give;
    const jolt = shudder(u, SIGN.give, 24, 8);
    const hold: ArmPose = { L: reachArm('L', 206, 404, 70, 'flat'), R: reachArm('R', 290, 404, -70, 'flat') };
    return {
      at: 0.98, y: -0.05 * Math.abs(Math.sin((u - SIGN.pat) * 10)) * over(u, SIGN.pat, SIGN.pat + 0.1), face: -1,
      body: { ...mixPose(idlePose(now), SLUMP, 0.8), lean: 9 - 7 * jolt },
      arms: armsAt(u, [[SIGN.done, ON_HEAD], [SIGN.give - 0.04, OUT_WIDE], [SIGN.give + 0.08, hold]]),
      wear: { tears: has ? over(u, SIGN.give + 0.2, SIGN.give + 0.3) : 0 },
    };
  },
  place(u) {
    const s = signScorer(u, 0);
    const v = this.victim(u, { now: 0, gloved: false });
    const [ax, ay] = handOf(s, 'L', 0.55);
    const [lx, ly] = handOf(v, 'L', 0.5);
    const [rx, ry] = handOf(v, 'R', 0.5);
    const k = over(u, SIGN.give - 0.02, SIGN.give + 0.08);
    return {
      ball: { at: lerp(ax + 0.12, (lx + rx) / 2, k), y: lerp(ay + 0.34, (ly + ry) / 2 + 0.2, k), z: 0.55, w: 0.86, k: over(u, SIGN.start + 0.04, SIGN.done), rot: 0.12 * Math.sin(u * 14) * (1 - k) },
      pen: u < SIGN.done + 0.12 ? held(s, 'R', 0.3, { rot: 0.5 }, 0.85) : null,
    };
  },
};

/* ── The Pram Exit ───────────────────────────────────────────────────── */

const EXIT = { scoop: 0.5, sat: 0.84, bonnet: 0.95, dummy: 1.2, go: 1.65 };
export function pramExitAt(u: number): { at: number; tilt: number; roll: number } {
  const gone = Math.max(0, u - EXIT.go);
  const at = track([[0, -3.6], [EXIT.scoop, 0.12], [EXIT.sat + 0.1, 0.45]], u) + 1.7 * (gone - 0.5 * (1 - Math.exp(-gone / 0.5)));
  return { at, tilt: -0.1 * Math.sin(Math.PI * seg(u, EXIT.scoop - 0.1, EXIT.sat)) + 0.07 * shudder(u, EXIT.sat, 18, 6) + 0.012 * Math.sin(u * 26) * over(u, EXIT.go, EXIT.go + 0.3), roll: at / PRAM.wheel };
}
const exitScorer = (u: number, now: number): Act => {
  const p = pramExitAt(u);
  const along = (t: number) => pramExitAt(t).at + PRAM.handle[0] - 0.62 + 0.78 * over(t, EXIT.sat, EXIT.bonnet) * (1 - over(t, EXIT.dummy + 0.08, EXIT.go - 0.12));
  const a: Act = { at: along(u), z: 0.55, face: 1, body: { ...going(u, now, along), lean: 8 * (1 - over(u, EXIT.scoop, EXIT.sat)) + 4 }, arms: SIDES };
  const grip = (dx: number, side: 'L' | 'R') => handTo(a, side, p.at + PRAM.handle[0] + dx, PRAM.handle[1], 92, 'fist');
  const push: ArmPose = { L: grip(-0.06, 'L'), R: grip(0.04, 'R') };
  const tie: ArmPose = { L: handTo(a, 'L', p.at - 0.5, 2.6, 92, 'curl'), R: handTo(a, 'R', p.at - 0.25, 2.5, 92, 'curl') };
  const plug = R(push, handTo(a, 'R', p.at - 0.42, 2.55, 92, 'fist'));
  const bye: ArmPose = { L: { upper: -132, fore: -168 + 24 * Math.sin(u * 12), hand: -176 + 34 * Math.sin(u * 12), shape: 'open' }, R: push.R };
  a.arms = armsAt(u, [[EXIT.sat, push], [EXIT.bonnet, tie], [EXIT.bonnet + 0.06, tie], [EXIT.dummy, plug], [EXIT.dummy + 0.08, plug], [EXIT.go - 0.1, push], [EXIT.go + 0.15, push], [EXIT.go + 0.4, bye]]);
  return a;
};
const pramExit: DarkArt = {
  id: 'pramexit',
  party: EXIT.go,
  hits: [{ u: EXIT.sat, at: 0.45, y: 1.5 }, { u: EXIT.dummy, at: 0.1, y: 2.5 }],
  sprites: { dummy: 'dummy' },
  cam: (u) => shot(-0.25 + 0.62 * (pramExitAt(Math.max(u, EXIT.go)).at - pramExitAt(EXIT.go).at), 4.9, 3.3, 2.1),
  scorer: (u, { now }) => exitScorer(u, now),
  victim(u, { now }) {
    const p = pramExitAt(u);
    const { w, d, rim } = PRAM;
    const plugged = u >= EXIT.dummy;
    const plate: [number, number, number] | undefined = u > EXIT.scoop ? [p.at + 0.1, 0.92, d + 0.1] : undefined;
    if (u < EXIT.scoop - 0.06) return { at: 0.95, face: -1, body: { ...mixPose(idlePose(now), SLUMP, 0.9), lean: 11 + 2 * Math.sin(u * 20) }, arms: ON_HEAD, wear: { tears: 1 } };
    // Taken off his feet, and down into it.
    const k = seg(u, EXIT.scoop - 0.06, EXIT.sat);
    const fists: ArmPose = { L: { upper: -96, fore: -160 + 34 * Math.sin(u * 24), hand: -165, shape: 'fist' }, R: { upper: 96, fore: 160 + 34 * Math.sin(u * 24 + 1.5), hand: 165, shape: 'fist' } };
    const rimHold: ArmPose = { L: reachArm('L', 100, 350, -40, 'open'), R: reachArm('R', 396, 350, 40, 'open') };
    const seat = rim - 2.02 - 0.12 * Math.max(0, shudder(u, EXIT.sat, 22, 7));
    if (k < 1) return { at: lerp(0.95, p.at + 0.12, k), y: 4 * 1.35 * k * (1 - k) + seat * smooth(seg(k, 0.55, 1)), turn: 0.5 * Math.sin(Math.PI * k), face: -1, body: { ...runPose(u * 3, 1), lean: -6 }, arms: FLAIL, wear: { tears: 1 }, inside: k > 0.6 ? mouth(p, w, d, rim) : undefined, plate };
    return {
      at: p.at + 0.12, y: seat + 0.05 * Math.abs(Math.sin(u * 13)) * (plugged ? 0 : 1), z: 0, turn: p.tilt, face: -1,
      body: { ...STAND, lean: plugged ? 3 * Math.sin(u * 4) : 4 * Math.sin(u * 20) },
      arms: mixArms(fists, rimHold, over(u, EXIT.dummy, EXIT.dummy + 0.2)),
      wear: { bonnet: pop(u, EXIT.bonnet, 0.18), tears: plugged ? 0 : 1, dummy: plugged ? pop(u, EXIT.dummy, 0.14) : 0 },
      inside: mouth(p, w, d, rim),
      plate,
    };
  },
  place(u) {
    return { dummy: u > EXIT.bonnet + 0.04 && u < EXIT.dummy ? held(exitScorer(u, 0), 'R', 0.34 * pop(u, EXIT.bonnet + 0.04, 0.12), {}, 1.15) : null };
  },
};
/** The pram's mouth, which hides what is under it. */
function mouth(p: { at: number; tilt: number }, w: number, d: number, rim: number): [number, number, number][] {
  return ([[-w, d], [w, d], [w, -d], [-w, -d]] as const).map(([x, z]): [number, number, number] => [p.at + x * Math.cos(p.tilt) + rim * Math.sin(p.tilt), rim * Math.cos(p.tilt) - x * Math.sin(p.tilt), z]);
}

/* ── The Doormat ─────────────────────────────────────────────────────── */

const MAT = { fall: 0.3, mat: 0.52, up: 0.78, wipe: 0.9, done: 2.3 };
const matScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -2.5], [0.55, -1.5], [MAT.up, 0.3]], t);
  const hop = seg(u, 0.56, MAT.up);
  const wiping = over(u, MAT.wipe, MAT.wipe + 0.08) * (1 - over(u, MAT.done, MAT.done + 0.15));
  // Left boot, right boot, and again: it's been a muddy one.
  const p = (u - MAT.wipe) * 11.5;
  const boot = Math.floor((u - MAT.wipe) / 0.36) % 2 === 0;
  const scrape = 24 * Math.sin(p * 1.5) * wiping;
  const y = u < 0.56 ? 0 : 0.98 * smooth(hop) + 0.75 * 4 * hop * (1 - hop) * 0.6;
  const base = going(u, now, along);
  const a: Act = {
    at: along(u) + 0.03 * Math.sin(p) * wiping, y: y + 0.05 * Math.abs(Math.sin(p * 0.75)) * wiping, z: 0.2, face: 1,
    body: { ...base, hipL: base.hipL + (boot ? scrape : 0), kneeL: base.kneeL + (boot ? 12 * wiping : 0), hipR: base.hipR + (boot ? 0 : scrape), kneeR: base.kneeR + (boot ? 0 : 12 * wiping), lean: 7 * wiping + 2 * Math.sin(p) * wiping },
    arms: SIDES,
  };
  const wide: ArmPose = { L: { upper: -72, fore: -78 + 14 * Math.sin(p), hand: -80, shape: 'open' }, R: { upper: 72, fore: 78 + 14 * Math.sin(p), hand: 80, shape: 'open' } };
  a.arms = armsAt(u, [[0.5, SIDES], [0.66, FLAIL], [MAT.up + 0.08, HIPS], [MAT.wipe + 0.06, wide], [MAT.wipe + 0.6, HIPS], [MAT.done - 0.1, HIPS], [MAT.done + 0.2, TA_DA]]);
  return a;
};
const doormat: DarkArt = {
  id: 'doormat',
  party: MAT.done,
  hits: [{ u: MAT.fall + 0.02, at: 0.3, y: 0.3 }, { u: MAT.up, at: 0.3, y: 1.0 }],
  sprites: { mat: 'mat', d1: 'dirt', d2: 'dirt', d3: 'dirt', d4: 'dirt' },
  cam: () => shot(0.1, 4.9, 3.35, 2.3),
  scorer: (u, { now }) => matScorer(u, now),
  victim(u) {
    const k = smooth(seg(u, 0.02, MAT.fall));
    const step = Math.max(0, shudder(u, MAT.up, 20, 7)) + 0.16 * Math.abs(Math.sin((u - MAT.wipe) * 11.5)) * over(u, MAT.wipe, MAT.wipe + 0.1) * (1 - over(u, MAT.done, MAT.done + 0.1));
    const kick = 20 * step;
    // Face down, and used to it.
    return {
      at: lerp(1.2, 1.78, k), y: 0.62 * k - 0.1 * step, z: -0.05, turn: -1.52 * k, face: -1,
      body: { ...STAND, hipL: -8 - kick, kneeL: 14 + kick, hipR: 10 + kick, kneeR: 20 + kick, lean: 0 },
      arms: mixArms(PLEAD, both(150, 166, 170, 'open'), k),
      plate: u > MAT.fall ? [-1.9, 1.35, 0.5] : undefined,
    };
  },
  place(u) {
    const fall = seg(u, MAT.mat - 0.2, MAT.mat);
    const flake = (i: number): Place | null => {
      const t = (u - MAT.wipe - i * 0.17) % 0.68;
      if (u < MAT.wipe + i * 0.17 || u > MAT.done + 0.3) return null;
      const way = i % 2 ? 1 : -1;
      const [at, y] = thrown(t / 0.68, [0.3 + 0.25 * way, 1.1], [0.3 + 1.7 * way, 0.2], 0.5 + 0.12 * i);
      return { at, y, z: 0.8, w: 0.5 + 0.6 * t, rot: t * 6 * way, o: 1 - seg(t, 0.45, 0.68) };
    };
    return { mat: u > MAT.mat - 0.2 ? { at: 0.3, y: lerp(4.2, 1.0, fall * fall) + 0.03 * Math.sin(u * 40) * over(u, MAT.wipe, MAT.wipe + 0.1) * (1 - over(u, MAT.done, MAT.done + 0.1)), z: 0.12, w: 1.95, rot: 0.3 * (1 - fall) } : null, d1: flake(0), d2: flake(1), d3: flake(2), d4: flake(3) };
  },
};
export const KICKOFF_ARTS: DarkArt[] = [notToday, autograph, pramExit, doormat];
