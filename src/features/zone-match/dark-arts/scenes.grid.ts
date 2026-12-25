/** The Dark Arts of Tic Tac Toe: a square taken, a miss of his, the board won. */

import { crouchPose, idlePose, mixArms, mixPose, reachArm, type ArmPose } from '../zoneMatch.fullBody';
import { lerp, seg, smooth } from '../zoneMatch3d.script';
import { handOf, handTo, over, shudder, track, type Act, type DarkArt } from './kit';
import { HIPS, OUT_WIDE, PLEAD, R, SIDES, SLUMP, TA_DA, armsAt, both, going, held, kneeling, shot } from './poses';

/* ── The Stamp ───────────────────────────────────────────────────────── */

const STAMP = { up: 0.36, slam: 0.52, lift: 0.7 };
const stampScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -2.2], [STAMP.up, -0.7], [STAMP.lift, -0.62], [STAMP.lift + 0.25, -1.0]], t);
  const a: Act = { at: along(u), y: 0.22 * Math.sin(Math.PI * seg(u, STAMP.up - 0.08, STAMP.slam)), z: 0.3, face: 1, body: { ...going(u, now, along), lean: track([[STAMP.up, -8], [STAMP.slam, 15], [STAMP.lift, 15], [STAMP.lift + 0.2, 0]], u) }, arms: SIDES };
  const high: ArmPose = { L: HIPS.L, R: { upper: 150, fore: 176, hand: 182, shape: 'fist' } };
  const down = R(HIPS, handTo(a, 'R', 0.2, 3.32, 92, 'fist'));
  const show = R(HIPS, { upper: 40, fore: 142, hand: 150, shape: 'fist' });
  a.arms = armsAt(u, [[0.06, R(SIDES, { upper: 30, fore: 96, hand: 100, shape: 'fist' })], [STAMP.up, high], [STAMP.slam, down], [STAMP.lift - 0.04, down], [STAMP.lift + 0.2, show]]);
  return a;
};
const stamp: DarkArt = {
  id: 'stamp',
  party: undefined,
  hits: [{ u: STAMP.slam, at: 0.55, y: 3.25 }],
  sprites: { stamp: 'stamp' },
  cam: () => shot(0, 4.4, 3.2, 2.1),
  scorer: (u, { now }) => stampScorer(u, now),
  victim(u, { now }) {
    const hit = shudder(u, STAMP.slam, 22, 8);
    return {
      at: 0.95, face: -1, squash: 1 - 0.12 * Math.max(0, hit),
      body: { ...mixPose(idlePose(now), SLUMP, 0.45), lean: 5 - 13 * hit + 5 * Math.sin(u * 9) * over(u, STAMP.lift, STAMP.lift + 0.2) },
      arms: armsAt(u, [[0.2, SIDES], [STAMP.up, PLEAD], [STAMP.slam, OUT_WIDE], [STAMP.lift, OUT_WIDE], [STAMP.lift + 0.25, both(20, 14, 10, 'relaxed')]]),
      wear: { lmark: u > STAMP.lift - 0.12 ? 1 : 0 },
    };
  },
  place(u) {
    const s = stampScorer(u, 0);
    const [hx, hy] = handOf(s, 'R', 0.6);
    // Rubber first: straight up in the air, then flat on his forehead.
    const rot = track([[STAMP.up, 0], [STAMP.slam, -1.5], [STAMP.lift, -1.5], [STAMP.lift + 0.2, -0.3]], u);
    return { stamp: { at: hx - 0.32 * Math.sin(rot), y: hy - 0.32 * Math.cos(rot), z: 0.6, w: 0.86, rot } };
  },
};

/* ── Under Your Nose ─────────────────────────────────────────────────── */

const NOSE = { up: 0.34, at: 0.72, jab: 0.17 };
const noseScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -2.2], [0.28, -0.98], [NOSE.at - 0.16, -0.98], [NOSE.at, -0.72]], t);
  const jab = u > NOSE.at ? Math.max(0, Math.sin(((u - NOSE.at) / NOSE.jab) * Math.PI)) : 0;
  const a: Act = { at: along(u), z: 0.3, face: 1, body: { ...going(u, now, along), lean: -6 * over(u, 0.2, NOSE.up) + 15 * over(u, NOSE.at - 0.14, NOSE.at) + 2 * jab }, arms: SIDES };
  const there: ArmPose = { L: HIPS.L, R: { upper: 138, fore: 176 + 5 * Math.sin(u * 30), hand: 190, shape: 'fist' } };
  const you: ArmPose = { L: HIPS.L, R: handTo(a, 'R', -0.22 + 0.16 * jab, 2.72, 92, 'fist') };
  a.arms = armsAt(u, [[0.12, SIDES], [NOSE.up, there], [NOSE.at - 0.16, there], [NOSE.at, you]]);
  return a;
};
const underNose: DarkArt = {
  id: 'undernose',
  party: undefined,
  hits: [{ u: NOSE.at + NOSE.jab * 0.5, at: 0.5, y: 2.86 }],
  sprites: { finger: 'foamone' },
  cam: () => shot(-0.02, 4.4, 3.1, 2),
  scorer: (u, { now }) => noseScorer(u, now),
  victim(u, { now }) {
    const jab = u > NOSE.at ? Math.max(0, Math.sin(((u - NOSE.at) / NOSE.jab) * Math.PI)) : 0;
    const back = over(u, NOSE.at - 0.06, NOSE.at + 0.5);
    return {
      at: 0.95 + 0.25 * back, face: -1,
      body: { ...mixPose(idlePose(now), crouchPose(0.3), back), lean: 3 - 11 * back - 6 * jab },
      arms: armsAt(u, [[0.3, SIDES], [NOSE.at - 0.1, both(20, 30, 30, 'relaxed')], [NOSE.at + 0.16, PLEAD]]),
    };
  },
  place(u) {
    // Up at the square he has just lost; then in his face.
    const [hx, hy] = handOf(noseScorer(u, 0), 'R', 0.6);
    const rot = track([[0, 0.3], [NOSE.up, -0.42], [NOSE.at - 0.16, -0.42], [NOSE.at, 1.5]], u) + 0.08 * Math.sin(u * 30) * (u < NOSE.at - 0.16 ? 1 : 0);
    return { finger: { at: hx + 0.42 * Math.sin(rot), y: hy + 0.42 * Math.cos(rot), z: 0.62, w: 0.82, rot } };
  },
};

/* ── Slow Clap ───────────────────────────────────────────────────────── */

const CLAPS = [0.32, 0.62, 0.92];
const clapScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -2.0], [0.26, -0.95]], t);
  // (Together on the beat, apart in between.)
  const near = Math.max(...CLAPS.map((c) => 1 - Math.min(1, Math.abs(u - c) / 0.13)));
  const a: Act = { at: along(u), z: 0.3, face: 1, body: { ...going(u, now, along), lean: -5 + 4 * near }, arms: SIDES };
  const wide: ArmPose = { L: reachArm('L', 176, 330, 70, 'open'), R: reachArm('R', 410, 330, 150, 'open') };
  const shut: ArmPose = { L: reachArm('L', 284, 318, 122, 'flat'), R: reachArm('R', 306, 318, 172, 'flat') };
  a.arms = armsAt(u, [[0.08, SIDES], [0.2, mixArms(wide, shut, smooth(near))]]);
  return a;
};
const slowClap: DarkArt = {
  id: 'slowclap',
  party: undefined,
  sprites: { c0: 'clap', c1: 'clap', c2: 'clap' },
  cam: () => shot(0, 4.4, 3.1, 2),
  scorer: (u, { now }) => clapScorer(u, now),
  victim(u, { now }) {
    // Every clap puts him a little lower.
    const low = CLAPS.reduce((sum, c) => sum + over(u, c, c + 0.12), 0) / 3;
    return { at: 0.95, face: -1, body: { ...mixPose(idlePose(now), crouchPose(0.55), low), lean: 5 + 16 * low }, arms: armsAt(u, [[0.2, SIDES], [0.5, both(14, 9, 6, 'relaxed')]]) };
  },
  place(u) {
    const [x, y] = handOf(clapScorer(u, 0), 'R', 0.6);
    return Object.fromEntries(CLAPS.map((c, i) => {
      const t = u - c;
      return [`c${i}`, t > 0 && t < 0.24 ? { at: x + 0.05, y: y + 0.3, z: 0.6, w: 1.1 + 3 * t, o: 1 - t / 0.24 } : null];
    }));
  },
};

/* ── The Dunce Cap ───────────────────────────────────────────────────── */

const DUNCE = { land: 0.36 };
const dunceScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[0, -2.0], [0.24, -1.05]], t);
  const laugh = over(u, DUNCE.land + 0.08, DUNCE.land + 0.2);
  const a: Act = { at: along(u), z: 0.3, face: 1, body: { ...going(u, now, along), lean: -4 + (8 + 6 * Math.sin(u * 25)) * laugh }, arms: SIDES };
  const ha: ArmPose = { L: reachArm('L', 236, 420, 70, 'flat'), R: { upper: 84, fore: 94 + 3 * Math.sin(u * 25), hand: 95, shape: 'point' } };
  a.arms = armsAt(u, [[0.1, SIDES], [DUNCE.land, { L: HIPS.L, R: { upper: 60, fore: 150, hand: 156, shape: 'point' } }], [DUNCE.land + 0.2, ha]]);
  return a;
};
const dunceCap: DarkArt = {
  id: 'duncecap',
  party: undefined,
  hits: [{ u: DUNCE.land, at: 0.95, y: 3.45 }],
  sprites: { cap: 'dunce' },
  cam: () => shot(0, 4.4, 3.6, 2.5),
  scorer: (u, { now }) => dunceScorer(u, now),
  victim(u, { now }) {
    const bonk = Math.max(0, shudder(u, DUNCE.land, 22, 8));
    return {
      at: 1.0, face: -1, squash: 1 - 0.14 * bonk,
      body: { ...mixPose(idlePose(now), SLUMP, 0.5 * over(u, 0.4, 0.8)), lean: 5 },
      arms: armsAt(u, [[DUNCE.land, SIDES], [DUNCE.land + 0.08, OUT_WIDE], [DUNCE.land + 0.36, HIPS]]),
      plate: u > DUNCE.land - 0.12 ? [1.0, 4.75, 0] : undefined,
      wear: { dunce: u >= DUNCE.land ? 1 + 0.12 * shudder(u, DUNCE.land, 28, 7) : 0 },
    };
  },
  place(u) {
    const k = seg(u, 0.02, DUNCE.land);
    return { cap: u < DUNCE.land ? { at: 1.05, y: lerp(7.4, 3.95, k * k), z: 0.3, w: 1.28, rot: -0.1 } : null };
  },
};

/* ── Caught ──────────────────────────────────────────────────────────── */

const NET = { pull: 0.4, drop: 0.52, land: 0.78, trip: 1.62, down: 1.95, foot: 2.3 };
const catchScorer = (u: number, now: number): Act => {
  const along = (t: number) => track([[NET.land + 0.3, -1.4], [NET.foot - 0.1, -0.35]], t);
  const laugh = over(u, NET.land + 0.05, NET.land + 0.2) * (1 - over(u, NET.trip, NET.down));
  const proud = over(u, NET.foot - 0.12, NET.foot);
  const a: Act = { at: along(u), z: 0.45, face: 1, body: { ...going(u, now, along), lean: 5 * Math.sin(u * 23) * laugh - 5 * proud }, arms: SIDES };
  // One boot up on the catch.
  a.body = { ...a.body, hipR: lerp(a.body.hipR, 62, proud), kneeR: lerp(a.body.kneeR, 74, proud), ankleR: lerp(a.body.ankleR, 0, proud) };
  const tug = track([[0.16, 0], [NET.pull, 1]], u);
  const rope: ArmPose = { L: HIPS.L, R: handTo(a, 'R', -0.86, 4.0 - 0.85 * tug, 178, 'fist') };
  const ha: ArmPose = { L: reachArm('L', 236, 420, 70, 'flat'), R: { upper: 84, fore: 94, hand: 95, shape: 'point' } };
  const flex: ArmPose = { L: HIPS.L, R: { upper: 112, fore: 178, hand: 176, shape: 'fist' } };
  a.arms = armsAt(u, [[0.1, rope], [NET.pull + 0.06, rope], [NET.land + 0.1, ha], [NET.trip, ha], [NET.foot - 0.1, SIDES], [NET.foot + 0.12, flex]]);
  return a;
};
const caught: DarkArt = {
  id: 'caught',
  party: NET.foot,
  hits: [{ u: NET.land, at: 1.05, y: 0.4 }, { u: NET.down, at: 1.2, y: 0.4 }],
  sprites: { rope: 'rope', net: 'net' },
  cam: (u) => { const k = over(u, NET.trip, NET.down + 0.1); return shot(lerp(0.12, 0.75, k), lerp(4.7, 5.8, k), 3.35, 2.2); },
  scorer: (u, { now }) => catchScorer(u, now),
  victim(u, { now }) {
    const inNet = u >= NET.land;
    const fight = Math.sin(u * 26) * over(u, NET.land, NET.land + 0.1) * (1 - over(u, NET.down, NET.down + 0.5));
    const seen = over(u, 0.2, 0.38);
    const k = smooth(seg(u, NET.trip, NET.down));
    const push: ArmPose = { L: { upper: -70 - 20 * fight, fore: -130 + 26 * fight, hand: -140, shape: 'open' }, R: { upper: 66 - 20 * fight, fore: 126 + 26 * fight, hand: 136, shape: 'open' } };
    const down = u > NET.trip;
    return {
      // Bundled up on the ground, feet towards the one who caught him.
      at: lerp(1.05, 0.35, k), y: 0.7 * k + (down ? 0 : 0.1 * Math.abs(fight)) + 0.1 * Math.max(0, shudder(u, NET.down, 20, 7)), z: 0.05, turn: 1.5 * k + 0.07 * fight * (1 - k), face: -1,
      body: { ...mixPose(idlePose(now), crouchPose(0.35), inNet ? 1 - k : 0), lean: -7 * seen * (1 - over(u, NET.land - 0.05, NET.land)) + 7 * fight },
      arms: armsAt(u, [[0.2, SIDES], [0.36, both(40, 110, 110, 'open')], [NET.land - 0.04, { L: { upper: -140, fore: 176, hand: 170, shape: 'open' }, R: { upper: 140, fore: 184, hand: 190, shape: 'open' } }], [NET.land + 0.06, push]]),
      wear: { net: inNet ? 1 + 0.06 * shudder(u, NET.land, 26, 6) : 0 },
      plate: k > 0.6 ? [2.2, 2.2, 0.4] : undefined,
    };
  },
  place(u) {
    const f = seg(u, NET.drop - 0.1, NET.land);
    const tug = track([[0.16, 0], [NET.pull, 1], [NET.land, 1], [NET.land + 0.3, -3]], u);
    return {
      rope: u < NET.land + 0.35 ? { at: -0.86, y: 6.35 - 0.85 * tug, z: 0.5, w: 0.2 } : null,
      net: u < NET.land ? { at: 1.05, y: lerp(6.2, 2.0, f * f), z: 0.3, w: lerp(2.0, 2.9, f), sy: lerp(0.35, 1, f), rot: 0.05 * Math.sin(u * 14) } : null,
    };
  },
};

/* ── Spray Paint ─────────────────────────────────────────────────────── */

const PAINT = { shake: 0.4, from: 0.55, to: 1.35, face: 1.62, done: 1.9 };
const sprayAlong = (u: number) => track([[0, -1.9], [0.25, -1.75], [PAINT.from, -1.75], [PAINT.to, 0.95], [PAINT.to + 0.2, 0.95], [PAINT.done, -0.9], [PAINT.done + 0.3, -2.05]], u);
/** The line as it runs across him, left to right. */
const lineAt = (u: number): [number, number] => { const k = over(u, PAINT.from, PAINT.to); return [lerp(-1.35, 2.35, k), lerp(3.25, 1.75, k)]; };
const sprayScorer = (u: number, now: number): Act => {
  const a: Act = { at: sprayAlong(u), z: 1.35, face: u > PAINT.to + 0.1 && u < PAINT.done + 0.05 ? -1 : 1, body: { ...going(u, now, sprayAlong), lean: 4 * over(u, PAINT.from - 0.1, PAINT.from) }, arms: SIDES };
  const [lx, ly] = lineAt(u);
  const shake: ArmPose = { L: HIPS.L, R: { upper: 60, fore: 140 + 24 * Math.sin(u * 44), hand: 150, shape: 'fist' } };
  const spray = R(SIDES, handTo(a, 'R', lx - 0.24, ly, 120, 'fist'));
  const face = R(HIPS, handTo(a, 'R', 0.9, 2.95, 95, 'fist'));
  a.arms = armsAt(u, [[0.1, SIDES], [PAINT.shake, shake], [PAINT.from, spray], [PAINT.to, spray], [PAINT.face - 0.1, face], [PAINT.face + 0.12, face], [PAINT.done + 0.3, TA_DA]]);
  return a;
};
const sprayPaint: DarkArt = {
  id: 'spraypaint',
  party: PAINT.done,
  hits: [{ u: PAINT.face, at: 0.62, y: 2.85 }],
  sprites: { line: 'paint', can: 'spray', mist: 'mist', cloud: 'mist' },
  cam: () => shot(0.2, 5.4, 3.2, 2.05),
  scorer: (u, { now }) => sprayScorer(u, now),
  victim(u, { now }) {
    const hit = shudder(u, PAINT.face, 22, 7);
    const down = over(u, PAINT.done + 0.25, PAINT.done + 0.55);
    // Hands up, up against the wall, until it is over.
    return {
      at: 0.95, z: 0, face: -1,
      body: { ...mixPose(idlePose(now), kneeling(1), down), lean: lerp(-2 - 12 * hit + 1.5 * Math.sin(u * 30), 12, down) },
      arms: armsAt(u, [[0.15, SIDES], [0.36, both(112, 176, 178, 'open')], [PAINT.face, both(112, 176, 178, 'open')], [PAINT.done, { L: reachArm('L', 220, 128, 150, 'flat'), R: reachArm('R', 304, 120, -150, 'flat') }]]),
      wear: { paint: u > PAINT.face ? 1 : 0 },
    };
  },
  place(u) {
    const s = sprayScorer(u, 0);
    const k = over(u, PAINT.from, PAINT.to);
    const [lx, ly] = lineAt(u);
    const on = u > PAINT.from && u < PAINT.to;
    const puff = u - PAINT.face;
    return {
      line: u > PAINT.from ? { at: 0.5, y: 2.5, z: 0.3, w: 4.3, rot: 0.385, k } : null,
      can: u < PAINT.done + 0.25 ? held(s, 'R', 0.4, { rot: u < PAINT.from - 0.1 ? 0.2 * Math.sin(u * 44) : 0.1 }, 0.9) : null,
      mist: on ? { at: lx + 0.05, y: ly, z: 0.85, w: 0.7 + 0.12 * Math.sin(u * 50), o: 0.75 } : null,
      cloud: puff > 0 && puff < 0.5 ? { at: 0.66, y: 2.88, z: 0.9, w: 0.7 + 2.2 * puff, o: 0.9 * (1 - puff / 0.5) } : null,
    };
  },
};

export const GRID_ARTS: DarkArt[] = [stamp, underNose, slowClap, dunceCap, caught, sprayPaint];
