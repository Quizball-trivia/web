/** The Dark Arts of Tic Tac Toe: a square taken. */

import { crouchPose, idlePose, mixPose, type ArmPose } from '../zoneMatch.fullBody';
import { seg } from '../zoneMatch3d.script';
import { handOf, handTo, over, shudder, track, type Act, type DarkArt } from './kit';
import { HIPS, OUT_WIDE, PLEAD, R, SIDES, SLUMP, armsAt, both, going, shot } from './poses';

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

export const GRID_ARTS: DarkArt[] = [stamp, underNose];
